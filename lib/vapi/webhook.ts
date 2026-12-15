import { AppError, NotImplementedError } from "../errors";

/**
 * Refuses the webhook until the real Vapi signature check is implemented.
 * A missing secret is a configuration error, not an open endpoint.
 */
export function assertVapiWebhookReady() {
  if (!process.env.VAPI_WEBHOOK_SECRET) {
    throw new AppError("UNAVAILABLE", "Vapi webhook secret is not configured.", 503);
  }
  throw new NotImplementedError("vapiWebhook");
}
