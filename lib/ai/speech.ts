import "server-only";
import { z } from "zod";
import { requireProfile } from "../auth/session";
import { AppError, toErrorResponse } from "../errors";
import { parseOrThrow } from "../validation/schemas";
import { openai, transcribeModel, ttsModel, ttsVoice } from "./openai";

const ttsBody = z.object({ text: z.string().trim().min(1).max(1200) });

/** POST /api/ai/tts → audio/mpeg of Doccy's voice. The client falls back to the browser voice on failure. */
export async function synthesizeSpeech(request: Request): Promise<Response> {
  try {
    await requireProfile();
    const { text } = parseOrThrow(ttsBody, await request.json().catch(() => null));
    const speech = await openai().audio.speech.create({
      model: ttsModel(),
      voice: ttsVoice(),
      input: text,
      response_format: "mp3",
      instructions:
        "You are Doccy, a cheerful, warm clinic receptionist robot. Speak clearly at a friendly, slightly upbeat pace with a gentle South Asian English accent.",
    });
    return new Response(speech.body, {
      headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
    });
  } catch (error) {
    return toErrorResponse(error instanceof AppError ? error : new AppError("UNAVAILABLE", "Voice is unavailable.", 503));
  }
}

/** POST /api/ai/transcribe (multipart "audio") → { text }. Used when the browser has no speech recognition. */
export async function transcribeAudio(request: Request): Promise<Response> {
  try {
    await requireProfile();
    const form = await request.formData();
    const audio = form.get("audio");
    if (!(audio instanceof File) || audio.size === 0) {
      throw new AppError("VALIDATION_ERROR", "No audio received.", 400);
    }
    if (audio.size > 8 * 1024 * 1024) {
      throw new AppError("VALIDATION_ERROR", "That recording is too long.", 400);
    }
    const result = await openai().audio.transcriptions.create({
      model: transcribeModel(),
      file: audio,
      prompt: "Clinic booking in English or Roman Urdu. Names: Doccy, Dr. Nadia Rehman, Dr. Kashif Mir, Dr. Amna Farooq. Words: kal, parson, juma.",
    });
    return Response.json({ ok: true, data: { text: result.text } });
  } catch (error) {
    return toErrorResponse(error instanceof AppError ? error : new AppError("UNAVAILABLE", "Could not transcribe audio.", 503));
  }
}
