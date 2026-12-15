import "server-only";
import { AppError } from "../errors";
import { createAdminClient } from "../supabase/admin";
import { proposalStatuses } from "../appointments/engine";
import type { ChatCard, ChatMessage, DoccyMood } from "../../types/doccy";

/**
 * Conversations persist two things:
 * - `messages` rows: what the patient sees (text + cards + progress steps).
 * - `conversations.context.llm`: the model's own message history incl. tool calls,
 *   so follow-ups like "yes" or "11:30 is fine" keep their meaning.
 */

export type LlmMessage = Record<string, unknown> & { role: string };

type Db = ReturnType<typeof createAdminClient>;

const MAX_LLM_MESSAGES = 40;

export async function getOrCreateConversation(
  patientId: string,
  conversationId: string | null | undefined,
  channel: "chat" | "voice",
): Promise<{ id: string; llm: LlmMessage[] }> {
  const client = createAdminClient();
  if (conversationId) {
    const { data, error } = await client
      .from("conversations")
      .select("id, patient_id, context")
      .eq("id", conversationId)
      .maybeSingle();
    if (error) throw new AppError("UNAVAILABLE", "Could not load the conversation.", 503);
    if (data && data.patient_id === patientId) {
      return { id: data.id, llm: ((data.context as { llm?: LlmMessage[] })?.llm ?? []) as LlmMessage[] };
    }
  }
  const { data, error } = await client
    .from("conversations")
    .insert({ patient_id: patientId, channel, context: { llm: [] } })
    .select("id")
    .single();
  if (error || !data) throw new AppError("UNAVAILABLE", "Could not start a conversation.", 503);
  return { id: data.id, llm: [] };
}

/** Keep the tail of the history, cutting only at a user message so tool-call pairs stay intact. */
export function trimHistory(llm: LlmMessage[]): LlmMessage[] {
  if (llm.length <= MAX_LLM_MESSAGES) return llm;
  let start = llm.length - MAX_LLM_MESSAGES;
  while (start < llm.length && llm[start].role !== "user") start += 1;
  return llm.slice(start);
}

export async function saveLlmHistory(conversationId: string, llm: LlmMessage[]) {
  await createAdminClient()
    .from("conversations")
    .update({ context: { llm: trimHistory(llm) } })
    .eq("id", conversationId);
}

export async function saveMessage(
  conversationId: string,
  message: {
    role: "patient" | "assistant" | "system";
    content: string;
    cards?: ChatCard[];
    steps?: string[];
    mood?: DoccyMood;
    channel?: "chat" | "voice";
    failed?: boolean;
  },
  client: Db = createAdminClient(),
): Promise<ChatMessage> {
  const { data, error } = await client
    .from("messages")
    .insert({
      conversation_id: conversationId,
      sender: message.role,
      content: message.content,
      metadata: {
        cards: message.cards ?? [],
        steps: message.steps ?? [],
        mood: message.mood ?? null,
        channel: message.channel ?? "chat",
        failed: message.failed ?? false,
      },
    })
    .select("id, created_at")
    .single();
  if (error || !data) throw new AppError("UNAVAILABLE", "Could not save the message.", 503);
  await client.from("conversations").update({ status: "active" }).eq("id", conversationId);
  return {
    id: data.id,
    role: message.role,
    content: message.content,
    createdAt: data.created_at,
    cards: message.cards,
    steps: message.steps,
    mood: message.mood,
    channel: message.channel,
    failed: message.failed,
  };
}

type MessageRow = {
  id: string;
  sender: "patient" | "assistant" | "system";
  content: string;
  metadata: { cards?: ChatCard[]; steps?: string[]; mood?: DoccyMood; channel?: "chat" | "voice"; failed?: boolean } | null;
  created_at: string;
};

export async function loadConversation(patientId: string, conversationId: string) {
  const client = createAdminClient();
  const { data: conversation } = await client
    .from("conversations")
    .select("id, patient_id, created_at, updated_at")
    .eq("id", conversationId)
    .maybeSingle();
  if (!conversation || conversation.patient_id !== patientId) {
    throw new AppError("NOT_FOUND", "Conversation not found.", 404);
  }
  const { data, error } = await client
    .from("messages")
    .select("id, sender, content, metadata, created_at")
    .eq("conversation_id", conversationId)
    .order("created_at");
  if (error) throw new AppError("UNAVAILABLE", "Could not load messages.", 503);
  const messages = ((data ?? []) as MessageRow[]).map<ChatMessage>((row) => ({
    id: row.id,
    role: row.sender,
    content: row.content,
    createdAt: row.created_at,
    cards: row.metadata?.cards ?? [],
    steps: row.metadata?.steps ?? [],
    mood: row.metadata?.mood ?? undefined,
    channel: row.metadata?.channel,
    failed: row.metadata?.failed,
  }));
  return { id: conversationId, messages: await withFreshProposalStatus(patientId, messages) };
}

export function proposalIds(messages: ChatMessage[]): string[] {
  return messages.flatMap((m) => (m.cards ?? []).flatMap((c) => (c.kind === "proposal" ? [c.proposalId] : [])));
}

/** Cards are stored as created; refresh their status so old Confirm buttons don't come back after reload. */
export async function withFreshProposalStatus(patientId: string, messages: ChatMessage[]): Promise<ChatMessage[]> {
  const statuses = await proposalStatuses(patientId, proposalIds(messages));
  if (statuses.size === 0) return messages;
  return messages.map((m) => ({
    ...m,
    cards: m.cards?.map((c) => (c.kind === "proposal" && statuses.has(c.proposalId) ? { ...c, status: statuses.get(c.proposalId)! } : c)),
  }));
}

export async function latestConversation(patientId: string) {
  const { data } = await createAdminClient()
    .from("conversations")
    .select("id")
    .eq("patient_id", patientId)
    .eq("status", "active")
    .order("updated_at", { ascending: false })
    .limit(1);
  const id = (data ?? [])[0]?.id as string | undefined;
  return id ? loadConversation(patientId, id) : null;
}

export async function closeConversations(patientId: string) {
  await createAdminClient()
    .from("conversations")
    .update({ status: "closed" })
    .eq("patient_id", patientId)
    .eq("status", "active");
}

/**
 * After the patient presses Confirm/Cancel on a card, record the outcome in the
 * conversation so the transcript and the model both know what happened.
 */
export async function appendSystemNote(
  patientId: string,
  conversationId: string,
  kind: "confirmed" | "failed" | "rejected",
  proposalId: string,
  outcome: { ok: boolean; message: string },
) {
  try {
    const client = createAdminClient();
    const { data } = await client
      .from("conversations")
      .select("id, patient_id, context")
      .eq("id", conversationId)
      .maybeSingle();
    if (!data || data.patient_id !== patientId) return;
    const llm = ((data.context as { llm?: LlmMessage[] })?.llm ?? []) as LlmMessage[];
    const note =
      kind === "rejected"
        ? `The patient pressed Cancel on proposal ${proposalId}. ${outcome.message}`
        : `The patient pressed Confirm on proposal ${proposalId}. Result: ${outcome.message}`;
    await saveLlmHistory(conversationId, [
      ...llm,
      { role: "user", content: kind === "rejected" ? "No, leave it." : "Yes, confirm." },
      { role: "assistant", content: note },
    ]);
    await saveMessage(
      conversationId,
      {
        role: "assistant",
        content: outcome.message,
        mood: kind === "confirmed" ? "celebrating" : kind === "rejected" ? "idle" : "error",
        cards:
          kind === "confirmed"
            ? [{ kind: "result", ok: true, title: "Saved", detail: outcome.message }]
            : kind === "failed"
              ? [{ kind: "result", ok: false, title: "Not changed", detail: outcome.message }]
              : [],
      },
      client,
    );
  } catch (error) {
    console.error("Could not append confirmation note", error);
  }
}
