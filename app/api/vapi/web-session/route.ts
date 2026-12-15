import { handle } from "@/lib/http";
import { createWebCallSession } from "@/lib/vapi/calls";

export async function POST() {
  return handle(() => createWebCallSession());
}
