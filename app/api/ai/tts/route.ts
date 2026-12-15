import { synthesizeSpeech } from "@/lib/ai/speech";

export async function POST(request: Request) {
  return synthesizeSpeech(request);
}
