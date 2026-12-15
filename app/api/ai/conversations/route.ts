import { listConversations } from "@/lib/ai/chat";
import { handle } from "@/lib/http";

export async function GET() {
  return handle(() => listConversations());
}
