import { NotImplementedError } from "../errors";
import { requireUserId } from "../auth/session";
import { chatMessageSchema, parseOrThrow, uuidSchema } from "../validation/schemas";

export async function sendChatMessage(input: unknown) {
  parseOrThrow(chatMessageSchema, input);
  await requireUserId();
  throw new NotImplementedError("sendChatMessage");
}

export async function listConversations() {
  await requireUserId();
  throw new NotImplementedError("listConversations");
}

export async function getConversation(conversationId: string) {
  parseOrThrow(uuidSchema, conversationId);
  await requireUserId();
  throw new NotImplementedError("getConversation");
}
