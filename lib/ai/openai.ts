import "server-only";
import OpenAI from "openai";
import { AppError } from "../errors";

let cached: OpenAI | null = null;

export function isOpenAIConfigured() {
  return Boolean(process.env.OPENAI_API_KEY);
}

export function openai(): OpenAI {
  if (!process.env.OPENAI_API_KEY) {
    throw new AppError("UNAVAILABLE", "The AI service is not configured (OPENAI_API_KEY is missing).", 503);
  }
  cached ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 45_000, maxRetries: 1 });
  return cached;
}

export const chatModel = () => process.env.OPENAI_MODEL || "gpt-4.1-mini";
export const ttsModel = () => process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts";
export const ttsVoice = () => process.env.OPENAI_TTS_VOICE || "coral";
export const transcribeModel = () => process.env.OPENAI_TRANSCRIBE_MODEL || "gpt-4o-mini-transcribe";
