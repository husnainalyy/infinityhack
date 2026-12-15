import "server-only";
import { z } from "zod";
import { requirePatient } from "../auth/session";
import { toErrorResponse } from "../errors";
import { parseOrThrow, uuidSchema } from "../validation/schemas";
import { listDoctorSummaries, proposalStatuses } from "../appointments/engine";
import { runAgentTurn } from "./agent";
import {
  closeConversations,
  getOrCreateConversation,
  latestConversation,
  loadConversation,
  proposalIds,
  saveLlmHistory,
  saveMessage,
} from "./conversations";
import { EMERGENCY_GUIDANCE, detectEmergency } from "./emergency";
import { buildSystemPrompt } from "./prompt";
import type { ChatMessage, ChatStreamEvent } from "../../types/doccy";

const chatBody = z.object({
  message: z.string().trim().min(1).max(2000),
  conversationId: uuidSchema.nullish(),
  channel: z.enum(["chat", "voice"]).default("chat"),
});

/**
 * POST /api/ai/chat — streams newline-delimited JSON events so the UI can show
 * "Checking Dr. Nadia Rehman's availability on Friday 18 December…" while tools run.
 */
export async function streamChatResponse(request: Request): Promise<Response> {
  let body: z.infer<typeof chatBody>;
  let patient: Awaited<ReturnType<typeof requirePatient>>;
  try {
    body = parseOrThrow(chatBody, await request.json().catch(() => null));
    patient = await requirePatient();
  } catch (error) {
    return toErrorResponse(error);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: ChatStreamEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      let conversationId: string | null = null;
      try {
        const conversation = await getOrCreateConversation(patient.id, body.conversationId, body.channel);
        conversationId = conversation.id;
        send({ type: "conversation", id: conversation.id });

        const userMessage = await saveMessage(conversation.id, {
          role: "patient",
          content: body.message,
          channel: body.channel,
        });
        send({ type: "user", message: userMessage });

        if (detectEmergency(body.message)) {
          const reply = await saveMessage(conversation.id, {
            role: "assistant",
            content: EMERGENCY_GUIDANCE,
            cards: [{ kind: "emergency" }],
            mood: "emergency",
            channel: body.channel,
          });
          await saveLlmHistory(conversation.id, [
            ...conversation.llm,
            { role: "user", content: body.message },
            { role: "assistant", content: EMERGENCY_GUIDANCE },
          ]);
          send({ type: "message", message: reply });
          return;
        }

        send({ type: "status", text: "Doccy is reading your message…", mood: "thinking" });
        const doctors = await listDoctorSummaries();
        const turn = await runAgentTurn({
          system: buildSystemPrompt({
            mode: body.channel,
            patientFirstName: patient.fullName.split(" ")[0] ?? null,
            doctors,
            verified: true,
          }),
          history: conversation.llm,
          userText: body.message,
          tools: {
            actor: { userId: patient.id, role: "patient", channel: body.channel, conversationId: conversation.id },
            confirmCreatedBefore: new Date(userMessage.createdAt),
            doctors,
          },
          onStatus: (text, mood) => send({ type: "status", text, mood }),
        });

        await saveLlmHistory(conversation.id, turn.history);
        const reply = await saveMessage(conversation.id, {
          role: "assistant",
          content: turn.reply,
          cards: turn.cards,
          steps: turn.steps,
          mood: turn.mood,
          channel: body.channel,
        });
        send({ type: "message", message: reply, appointmentsChanged: turn.appointmentsChanged });

        const { messages } = await loadConversation(patient.id, conversation.id);
        const statuses = await proposalStatuses(patient.id, proposalIds(messages));
        send({ type: "statuses", statuses: Object.fromEntries(statuses) });
      } catch (error) {
        console.error("Chat turn failed", error);
        const message =
          "Doccy couldn't reach the AI service just now. Nothing was booked or changed. Please try again in a moment.";
        if (conversationId) {
          await saveMessage(conversationId, { role: "assistant", content: message, mood: "error", failed: true }).catch(() => null);
        }
        send({ type: "error", message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}

export async function getLatestConversation(): Promise<{ id: string; messages: ChatMessage[] } | null> {
  const patient = await requirePatient();
  return latestConversation(patient.id);
}

export async function getConversation(conversationId: string) {
  parseOrThrow(uuidSchema, conversationId);
  const patient = await requirePatient();
  return loadConversation(patient.id, conversationId);
}

export async function startNewConversation() {
  const patient = await requirePatient();
  await closeConversations(patient.id);
  return { closed: true };
}
