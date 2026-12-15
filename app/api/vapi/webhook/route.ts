import { handleVapiWebhook } from "@/lib/vapi/webhook";

export async function POST(request: Request) {
  return handleVapiWebhook(request);
}
