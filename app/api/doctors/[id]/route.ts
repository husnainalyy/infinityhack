import { listDoctors } from "@/lib/appointments/service";
import { AppError } from "@/lib/errors";
import { handle } from "@/lib/http";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return handle(async () => {
    const doctor = (await listDoctors()).find((d) => d.id === id);
    if (!doctor) throw new AppError("NOT_FOUND", "Doctor not found.", 404);
    return doctor;
  });
}
