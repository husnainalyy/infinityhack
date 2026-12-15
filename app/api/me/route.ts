import { requireProfile } from "@/lib/auth/session";
import { handle } from "@/lib/http";
import { updateMyPhone } from "@/lib/vapi/calls";

export async function GET() {
  return handle(() => requireProfile());
}

/** Patients may set their own phone number (used to verify inbound calls). */
export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  return handle(() => updateMyPhone(body));
}
