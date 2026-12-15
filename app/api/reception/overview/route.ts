import { getReceptionOverview } from "@/lib/appointments/service";
import { handle } from "@/lib/http";

/** Everything the reception desk shows, in one poll. */
export async function GET() {
  return handle(() => getReceptionOverview());
}
