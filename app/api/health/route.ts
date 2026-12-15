import { handle } from "@/lib/http";
import { configStatus } from "@/lib/env";

/** Which integrations are configured (booleans only, never values). */
export async function GET() {
  return handle(async () => configStatus());
}
