import { getDoctorAvailability } from "@/lib/appointments/service";
import { handle } from "@/lib/http";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const date = new URL(request.url).searchParams.get("date") ?? "";
  return handle(() => getDoctorAvailability(id, date));
}
