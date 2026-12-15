import { getLatestConversation, startNewConversation } from "@/lib/ai/chat";
import { handle } from "@/lib/http";

/** The patient's active conversation (or null), so the chat survives a refresh. */
export async function GET() {
  return handle(() => getLatestConversation());
}

/** Start a new conversation: closes the active one. */
export async function POST() {
  return handle(() => startNewConversation());
}
