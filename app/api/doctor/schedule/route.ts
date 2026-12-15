import { getDoctorSchedule } from "@/lib/appointments/service";
import { handle } from "@/lib/http";

export async function GET() {
  return handle(() => getDoctorSchedule());
}
