import { cancelFromReception } from "@/lib/appointments/service";
import { handle } from "@/lib/http";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handle(() => cancelFromReception(id));
}
