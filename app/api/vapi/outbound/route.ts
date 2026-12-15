import { handle } from "@/lib/http";
import { startOutboundCall } from "@/lib/vapi/calls";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  return handle(() => startOutboundCall(body));
}
