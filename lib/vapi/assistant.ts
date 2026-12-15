import "server-only";
import { buildSystemPrompt } from "../ai/prompt";
import { TOOL_DEFINITIONS } from "../ai/tools";
import { listDoctorSummaries } from "../appointments/engine";
import { signCallToken, type CallToken } from "./token";

/** Public base URL Vapi can reach. Localhost will not work for phone or web calls. */
export function publicAppUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured && !/localhost|127\.0\.0\.1/.test(configured)) return configured.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return (configured ?? "http://localhost:3000").replace(/\/$/, "");
}

export function isPublicUrlReachable(): boolean {
  return !/localhost|127\.0\.0\.1/.test(publicAppUrl());
}

const FILLERS: Record<string, string> = {
  list_doctors: "Let me pull up our doctors.",
  get_available_slots: "One moment, I'm checking the schedule.",
  get_my_appointments: "Let me look up your appointments.",
  propose_booking: "Let me check that slot for you.",
  propose_reschedule: "Let me check if that time is free.",
  propose_cancellation: "Let me find that appointment.",
  confirm_pending_proposal: "Saving that now.",
  reject_pending_proposal: "",
};

/** Transient Vapi assistant: same prompt, same tools, same engine as the chat. */
export async function buildVapiAssistant(options: {
  token: Omit<CallToken, "exp">;
  firstName: string | null;
}) {
  const doctors = await listDoctorSummaries();
  const verified = Boolean(options.token.pid);
  const webhookUrl = `${publicAppUrl()}/api/vapi/webhook?t=${encodeURIComponent(signCallToken(options.token))}`;

  return {
    name: "Doccy ShifaCare",
    firstMessage: verified
      ? `Hi${options.firstName ? ` ${options.firstName}` : ""}! This is Doccy from ShifaCare Family Clinic. How can I help with your appointment today?`
      : "Assalam-o-alaikum! This is Doccy, the AI receptionist at ShifaCare Family Clinic. How can I help you today?",
    model: {
      provider: "openai",
      model: process.env.VAPI_MODEL || "gpt-4o-mini",
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content: buildSystemPrompt({ mode: "call", patientFirstName: options.firstName, doctors, verified }),
        },
      ],
      tools: TOOL_DEFINITIONS.map((tool) => ({
        type: "function",
        function: { name: tool.name, description: tool.description, parameters: tool.parameters },
        server: { url: webhookUrl, timeoutSeconds: 20 },
        messages: [{ type: "request-start", content: FILLERS[tool.name] ?? "" }],
      })),
    },
    voice: { provider: "vapi", voiceId: process.env.VAPI_VOICE_ID || "Elliot" },
    transcriber: {
      provider: "deepgram",
      model: "nova-3",
      language: process.env.VAPI_TRANSCRIBER_LANGUAGE || "en",
    },
    server: { url: webhookUrl, timeoutSeconds: 20 },
    serverMessages: ["tool-calls", "status-update", "end-of-call-report"],
    endCallMessage: "Thank you for calling ShifaCare. Take care, Allah Hafiz!",
    maxDurationSeconds: 600,
    metadata: { patientId: options.token.pid, channel: options.token.ch },
  };
}
