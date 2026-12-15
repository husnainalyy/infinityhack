import "server-only";
import { z } from "zod";
import { requirePatient } from "../auth/session";
import { AppError } from "../errors";
import { createAdminClient } from "../supabase/admin";
import { parseOrThrow } from "../validation/schemas";
import { buildVapiAssistant, isPublicUrlReachable, publicAppUrl } from "./assistant";

export function vapiStatus() {
  return {
    webCall: Boolean(process.env.VAPI_PUBLIC_KEY && process.env.VAPI_WEBHOOK_SECRET),
    outbound: Boolean(process.env.VAPI_API_KEY && process.env.VAPI_PHONE_NUMBER_ID && process.env.VAPI_WEBHOOK_SECRET),
    clinicNumber: process.env.NEXT_PUBLIC_CLINIC_PHONE_NUMBER || null,
    publicUrl: publicAppUrl(),
    reachable: isPublicUrlReachable(),
  };
}

function requireWebhookSecret() {
  if (!process.env.VAPI_WEBHOOK_SECRET) {
    throw new AppError("UNAVAILABLE", "Calling is not configured (VAPI_WEBHOOK_SECRET is missing).", 503);
  }
}

/** Config for an in-browser Vapi call, bound to the signed-in patient. */
export async function createWebCallSession() {
  const patient = await requirePatient();
  requireWebhookSecret();
  if (!process.env.VAPI_PUBLIC_KEY) {
    throw new AppError("UNAVAILABLE", "Calling is not configured (VAPI_PUBLIC_KEY is missing).", 503);
  }
  const assistant = await buildVapiAssistant({
    token: { pid: patient.id, ch: "web" },
    firstName: patient.fullName.split(" ")[0] ?? null,
  });
  return { publicKey: process.env.VAPI_PUBLIC_KEY, assistant, reachable: isPublicUrlReachable() };
}

const outboundBody = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^\+[1-9]\d{7,14}$/, "Use international format, e.g. +923001234567"),
});

/** "Call my phone": Doccy rings the patient. The patient's phone is saved so inbound calls from it are verified. */
export async function startOutboundCall(input: unknown) {
  const patient = await requirePatient();
  requireWebhookSecret();
  const { phone } = parseOrThrow(outboundBody, input);
  if (!process.env.VAPI_API_KEY || !process.env.VAPI_PHONE_NUMBER_ID) {
    throw new AppError("UNAVAILABLE", "Phone calling is not configured (VAPI_API_KEY / VAPI_PHONE_NUMBER_ID).", 503);
  }

  await createAdminClient().from("profiles").update({ phone }).eq("id", patient.id);

  const assistant = await buildVapiAssistant({
    token: { pid: patient.id, ch: "outbound", phone },
    firstName: patient.fullName.split(" ")[0] ?? null,
  });
  const response = await fetch("https://api.vapi.ai/call", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.VAPI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      phoneNumberId: process.env.VAPI_PHONE_NUMBER_ID,
      customer: { number: phone, name: patient.fullName },
      assistant,
    }),
  });
  const result = (await response.json().catch(() => ({}))) as { id?: string; message?: string | string[] };
  if (!response.ok) {
    const detail = Array.isArray(result.message) ? result.message.join("; ") : result.message;
    throw new AppError("UNAVAILABLE", `Vapi could not start the call${detail ? `: ${detail}` : "."}`, 502);
  }
  return { callId: result.id ?? null, phone };
}

const phoneBody = z.object({
  phone: z.union([z.literal(""), z.string().trim().regex(/^\+[1-9]\d{7,14}$/, "Use international format, e.g. +923001234567")]),
});

export async function updateMyPhone(input: unknown) {
  const patient = await requirePatient();
  const { phone } = parseOrThrow(phoneBody, input);
  await createAdminClient().from("profiles").update({ phone: phone || null }).eq("id", patient.id);
  return { phone: phone || null };
}
