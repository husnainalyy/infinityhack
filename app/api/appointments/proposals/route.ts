import { createProposal } from "@/lib/appointments/service";
import { handle } from "@/lib/http";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  return handle(() => createProposal(body));
}
