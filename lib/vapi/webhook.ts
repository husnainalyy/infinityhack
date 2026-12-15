import "server-only";
import { runTool } from "../ai/tools";
import { chatModel, isOpenAIConfigured, openai } from "../ai/openai";
import { createAdminClient } from "../supabase/admin";
import { buildVapiAssistant } from "./assistant";
import { isSharedSecret, verifyCallToken, type CallToken } from "./token";
import type { UserRole } from "../../types/domain";

/**
 * POST /api/vapi/webhook
 *
 * Trust model:
 * - Tool calls and reports for calls we started carry `?t=<signed token>` with the verified patient id.
 * - Phone-number level events (assistant-request for inbound calls) must carry the shared secret,
 *   either as the `X-Vapi-Secret` header or `?key=` in the phone number's Server URL.
 * - Anything else is rejected. An unverified caller gets a token with no patient id: public tools only.
 */

type VapiMessage = {
  type: string;
  call?: { id?: string; type?: string; customer?: { number?: string } };
  customer?: { number?: string };
  toolCallList?: Array<{ id: string; function?: { name?: string; arguments?: unknown }; name?: string; arguments?: unknown }>;
  status?: string;
  endedReason?: string;
  startedAt?: string;
  endedAt?: string;
  artifact?: { transcript?: string };
  transcript?: string;
  analysis?: { summary?: string };
  summary?: string;
};

function digits(phone: string | null | undefined) {
  return (phone ?? "").replace(/\D/g, "").slice(-10);
}

async function profileByPhone(phone: string | undefined) {
  const tail = digits(phone);
  if (tail.length < 7) return null;
  const { data } = await createAdminClient()
    .from("profiles")
    .select("id, full_name, phone, role")
    .eq("role", "patient")
    .not("phone", "is", null);
  return (data ?? []).find((p) => digits(p.phone) === tail) ?? null;
}

async function upsertCallLog(callId: string | undefined, token: CallToken | null, fields: Record<string, unknown>) {
  if (!callId) return;
  const client = createAdminClient();
  const { data: existing } = await client.from("call_logs").select("id, appointment_outcome").eq("vapi_call_id", callId).maybeSingle();
  const base = {
    vapi_call_id: callId,
    patient_id: token?.pid ?? null,
    call_type: token?.ch ?? null,
    caller_phone: token?.phone ?? null,
    verification_status: token?.pid ? "verified" : "unverified",
  };
  if (existing) {
    await client.from("call_logs").update(fields).eq("id", existing.id);
  } else {
    await client.from("call_logs").insert({ ...base, status: "in-progress", ...fields });
  }
}

async function appendOutcome(callId: string | undefined, token: CallToken | null, outcome: string) {
  if (!callId) return;
  const client = createAdminClient();
  const { data } = await client.from("call_logs").select("appointment_outcome").eq("vapi_call_id", callId).maybeSingle();
  const previous = (data?.appointment_outcome as string | null) ?? "";
  await upsertCallLog(callId, token, { appointment_outcome: previous ? `${previous}\n${outcome}` : outcome });
}

async function summarize(transcript: string): Promise<string | null> {
  if (!isOpenAIConfigured() || transcript.trim().length < 20) return null;
  try {
    const result = await openai().chat.completions.create({
      model: chatModel(),
      temperature: 0,
      messages: [
        {
          role: "system",
          content:
            "Summarise this clinic phone call for the reception desk in 1-2 sentences: what the caller wanted and what was booked, moved, cancelled or refused. No medical advice.",
        },
        { role: "user", content: transcript.slice(0, 12000) },
      ],
    });
    return result.choices[0]?.message?.content?.trim() ?? null;
  } catch {
    return null;
  }
}

export async function handleVapiWebhook(request: Request): Promise<Response> {
  if (!process.env.VAPI_WEBHOOK_SECRET) {
    return Response.json({ error: "Vapi webhook is not configured." }, { status: 503 });
  }
  const url = new URL(request.url);
  const token = verifyCallToken(url.searchParams.get("t"));
  const trustedVapi = isSharedSecret(request.headers.get("x-vapi-secret")) || isSharedSecret(url.searchParams.get("key"));
  if (!token && !trustedVapi) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { message?: VapiMessage } | null;
  const message = body?.message;
  if (!message?.type) return Response.json({ ok: true });
  const callId = message.call?.id;

  try {
    switch (message.type) {
      case "assistant-request": {
        // Inbound phone call. Identify the caller by the phone number saved on their profile.
        const callerNumber = message.call?.customer?.number ?? message.customer?.number;
        const profile = await profileByPhone(callerNumber);
        const assistant = await buildVapiAssistant({
          token: { pid: profile?.id ?? null, ch: "phone", phone: callerNumber ?? null },
          firstName: profile?.full_name?.split(" ")[0] ?? null,
        });
        return Response.json({ assistant });
      }

      case "tool-calls": {
        const actor = token?.pid
          ? { userId: token.pid, role: "patient" as UserRole, channel: "call" as const, conversationId: null }
          : null;
        const results = [];
        for (const call of message.toolCallList ?? []) {
          const name = call.function?.name ?? call.name ?? "";
          let args = call.function?.arguments ?? call.arguments ?? {};
          if (typeof args === "string") {
            try {
              args = JSON.parse(args);
            } catch {
              args = {};
            }
          }
          try {
            // A spoken proposal must exist for a few seconds (asked + answered) before it can be confirmed.
            const run = await runTool(name, args, { actor, confirmCreatedBefore: new Date(Date.now() - 4000) });
            if (run.outcome) await appendOutcome(callId, token, run.outcome);
            results.push({ name, toolCallId: call.id, result: JSON.stringify(run.result) });
          } catch (error) {
            console.error("Vapi tool failed", name, error);
            results.push({
              name,
              toolCallId: call.id,
              error: "The clinic system did not respond. Nothing was changed. Please tell the caller to try again or use the ShifaCare app.",
            });
          }
        }
        return Response.json({ results });
      }

      case "status-update": {
        await upsertCallLog(callId, token, {
          status: message.status ?? "unknown",
          ...(message.status === "in-progress" ? { started_at: new Date().toISOString() } : {}),
        });
        return Response.json({ ok: true });
      }

      case "end-of-call-report": {
        const transcript = message.artifact?.transcript ?? message.transcript ?? "";
        const summary = message.analysis?.summary || message.summary || (await summarize(transcript));
        await upsertCallLog(callId, token, {
          status: "ended",
          started_at: message.startedAt ?? null,
          ended_at: message.endedAt ?? new Date().toISOString(),
          transcript: transcript.slice(0, 20000),
          summary,
          ended_reason: message.endedReason ?? null,
        });
        return Response.json({ ok: true });
      }

      default:
        return Response.json({ ok: true });
    }
  } catch (error) {
    console.error("Vapi webhook failed", message.type, error);
    if (message.type === "tool-calls") {
      return Response.json({
        results: (message.toolCallList ?? []).map((c) => ({
          toolCallId: c.id,
          error: "The clinic system is unavailable. Nothing was changed.",
        })),
      });
    }
    return Response.json({ error: "Webhook error" }, { status: 200 });
  }
}
