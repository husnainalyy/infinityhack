import type { DemoDoctor } from "./dataset";
import { weekdayIndex } from "../clinic/calendar";

export function doctorWorksOn(doctor: DemoDoctor, isoDate: string): boolean {
  return doctor.workingDays.includes(weekdayIndex(isoDate));
}

export function isSlotInsideSchedule(doctor: DemoDoctor, startIso: string, endIso: string): boolean {
  const date = startIso.slice(0, 10);
  const start = startIso.slice(11, 16);
  const end = endIso.slice(11, 16);
  if (!doctorWorksOn(doctor, date)) return false;
  return start >= doctor.startTime && end <= doctor.endTime && end > start;
}
