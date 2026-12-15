import { resetDemoData } from "@/lib/demo/actions";
import { handle } from "@/lib/http";

export async function POST() {
  return handle(() => resetDemoData());
}
