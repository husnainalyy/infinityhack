import { getConversation } from "@/lib/ai/chat";
import { handle } from "@/lib/http";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return handle(() => getConversation(id));
}
