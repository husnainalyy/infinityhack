import { streamChatResponse } from "@/lib/ai/chat";

export async function POST(request: Request) {
  return streamChatResponse(request);
}
