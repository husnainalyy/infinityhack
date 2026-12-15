import { assertVapiWebhookReady } from "@/lib/vapi/webhook";
import { handle } from "@/lib/http";

export async function POST() {
  return handle(async () => {
    assertVapiWebhookReady();
  });
}
