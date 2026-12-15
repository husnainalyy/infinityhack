import { sendChatMessage } from "@/lib/ai/chat";
import { handle } from "@/lib/http";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  return handle(() => sendChatMessage(body));
}
