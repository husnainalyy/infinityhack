import { handle } from "@/lib/http";
import { vapiStatus } from "@/lib/vapi/calls";

export async function GET() {
  return handle(async () => vapiStatus());
}
