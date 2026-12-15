import { addDays, isClinicClosed, weekdayIndex } from "../clinic/calendar";
import { addMinutes, dayName, longDate, minutesOf } from "../clinic/time";

/**
 * Pure scheduling rules. No database, no AI. The service layer loads doctors and
 * booked slots from PostgreSQL and asks these functions what is allowed.
 */

export type ScheduleDay = { start: string; end: string; slotMinutes: number };

export type ClinicDoctor = {
  id: string;
  fullName: string;
  specialty: string;
  email: string | null;
  description: string | null;
  isActive: boolean;
  /** 0 = Sunday … 6 = Saturday */
  days: Record<number, ScheduleDay>;
};

export type SlotRuleCode =
  | "INVALID_DATE"
  | "INVALID_TIME"
  | "DOCTOR_INACTIVE"
  | "CLINIC_CLOSED"
  | "DOCTOR_NOT_WORKING"
  | "OUTSIDE_HOURS"
  | "NOT_ON_SLOT"
  | "IN_PAST";

export type SlotCheck = { ok: true } | { ok: false; code: SlotRuleCode; message: string };

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function workingDaysLabel(doctor: ClinicDoctor): string {
  const days = Object.keys(doctor.days)
    .map(Number)
    .sort((a, b) => a - b);
  if (days.join() === "1,2,3,4,5") return "Mon–Fri";
  return days.map((d) => DAY_LABELS[d]).join(", ");
}

export function hoursLabel(doctor: ClinicDoctor): string {
  const first = Object.values(doctor.days)[0];
  return first ? `${first.start}–${first.end}` : "—";
}

export function doctorWorksOn(doctor: ClinicDoctor, isoDate: string): boolean {
  return Boolean(doctor.days[weekdayIndex(isoDate)]);
}

/** Every bookable start time for that doctor on that date. Last slot ends at closing. */
export function slotsForDay(doctor: ClinicDoctor, isoDate: string): string[] {
  if (isClinicClosed(isoDate)) return [];
  const day = doctor.days[weekdayIndex(isoDate)];
  if (!day) return [];
  const slots: string[] = [];
  for (let t = day.start; minutesOf(t) + day.slotMinutes <= minutesOf(day.end); t = addMinutes(t, day.slotMinutes)) {
    slots.push(t);
  }
  return slots;
}

export function isPast(isoDate: string, time: string, now: { date: string; time: string }): boolean {
  if (isoDate < now.date) return true;
  if (isoDate > now.date) return false;
  return minutesOf(time) <= minutesOf(now.time);
}

export function checkSlot(
  doctor: ClinicDoctor,
  isoDate: string,
  time: string,
  now: { date: string; time: string },
): SlotCheck {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate) || Number.isNaN(Date.parse(isoDate))) {
    return { ok: false, code: "INVALID_DATE", message: "That date is not valid." };
  }
  if (!/^\d{2}:\d{2}$/.test(time)) {
    return { ok: false, code: "INVALID_TIME", message: "That time is not valid." };
  }
  if (!doctor.isActive) {
    return { ok: false, code: "DOCTOR_INACTIVE", message: `${doctor.fullName} is not taking appointments.` };
  }
  if (isoDate < now.date) {
    return { ok: false, code: "IN_PAST", message: `${longDate(isoDate)} has already passed.` };
  }
  if (isClinicClosed(isoDate)) {
    return {
      ok: false,
      code: "CLINIC_CLOSED",
      message: `The clinic is closed on ${dayName(isoDate)}s (${longDate(isoDate)}). It is closed every Saturday and Sunday.`,
    };
  }
  if (!doctorWorksOn(doctor, isoDate)) {
    return {
      ok: false,
      code: "DOCTOR_NOT_WORKING",
      message: `${doctor.fullName} does not work on ${dayName(isoDate)}s. ${doctor.fullName} works ${workingDaysLabel(doctor)}, ${hoursLabel(doctor)}.`,
    };
  }
  const day = doctor.days[weekdayIndex(isoDate)];
  const lastStart = addMinutes(day.end, -day.slotMinutes);
  if (minutesOf(time) < minutesOf(day.start) || minutesOf(time) > minutesOf(lastStart)) {
    return {
      ok: false,
      code: "OUTSIDE_HOURS",
      message: `${time} is outside ${doctor.fullName}'s hours. Bookable times are ${day.start} to ${lastStart}.`,
    };
  }
  if ((minutesOf(time) - minutesOf(day.start)) % day.slotMinutes !== 0) {
    return {
      ok: false,
      code: "NOT_ON_SLOT",
      message: `Appointments start every ${day.slotMinutes} minutes (e.g. ${day.start}, ${addMinutes(day.start, day.slotMinutes)}). ${time} is not a slot start.`,
    };
  }
  if (isPast(isoDate, time, now)) {
    return { ok: false, code: "IN_PAST", message: `${time} on ${longDate(isoDate)} has already passed.` };
  }
  return { ok: true };
}

export type FreeSlot = { doctorId: string; date: string; time: string };

/** Free slots for a day, after removing booked and past times. */
export function freeSlotsForDay(
  doctor: ClinicDoctor,
  isoDate: string,
  booked: Set<string>,
  now: { date: string; time: string },
): string[] {
  return slotsForDay(doctor, isoDate).filter(
    (time) => !booked.has(`${isoDate} ${time}`) && !isPast(isoDate, time, now),
  );
}

/** Next dates (from `from`, inclusive) on which the doctor works. */
export function nextWorkingDates(doctor: ClinicDoctor, from: string, count: number, horizonDays = 28): string[] {
  const dates: string[] = [];
  for (let i = 0; i < horizonDays && dates.length < count; i += 1) {
    const date = addDays(from, i);
    if (!isClinicClosed(date) && doctorWorksOn(doctor, date)) dates.push(date);
  }
  return dates;
}

/**
 * Nearest real free slots to a wanted date/time for one doctor.
 * Same day first, ordered by distance from the wanted time; then following working days.
 */
export function nearestFreeSlots(
  doctor: ClinicDoctor,
  wantedDate: string,
  wantedTime: string | null,
  booked: Set<string>,
  now: { date: string; time: string },
  limit = 4,
): FreeSlot[] {
  const results: FreeSlot[] = [];
  const startFrom = wantedDate < now.date ? now.date : wantedDate;
  const dates = nextWorkingDates(doctor, startFrom, 6);
  for (const date of dates) {
    let free = freeSlotsForDay(doctor, date, booked, now);
    if (date === wantedDate && wantedTime) {
      const target = minutesOf(wantedTime);
      free = [...free].sort(
        (a, b) => Math.abs(minutesOf(a) - target) - Math.abs(minutesOf(b) - target) || minutesOf(a) - minutesOf(b),
      );
    } else if (wantedTime) {
      const target = minutesOf(wantedTime);
      free = [...free].sort((a, b) => Math.abs(minutesOf(a) - target) - Math.abs(minutesOf(b) - target));
    }
    // At most two from any one day so the patient sees more than one option day.
    for (const time of free.slice(0, date === wantedDate ? 3 : 2)) {
      results.push({ doctorId: doctor.id, date, time });
      if (results.length >= limit) return sortSlots(results);
    }
  }
  return sortSlots(results);
}

function sortSlots(slots: FreeSlot[]): FreeSlot[] {
  return [...slots].sort((a, b) => (a.date === b.date ? minutesOf(a.time) - minutesOf(b.time) : a.date < b.date ? -1 : 1));
}

/** Match "dentist", "Dr. Nadia", "kashif", "bachon ka doctor", a uuid, … to a doctor. */
export function matchDoctor(doctors: ClinicDoctor[], query: string | null | undefined): ClinicDoctor | null {
  if (!query) return null;
  const q = query.trim().toLowerCase();
  const byId = doctors.find((d) => d.id === q);
  if (byId) return byId;
  const byName = doctors.find((d) =>
    d.fullName
      .toLowerCase()
      .replace(/^dr\.?\s*/, "")
      .split(/\s+/)
      .some((part) => part.length > 2 && q.includes(part)),
  );
  if (byName) return byName;
  const specialtyWords: Array<[RegExp, RegExp]> = [
    [/dent|teeth|tooth|daant|dant/, /dentist/i],
    [/child|kid|paed|pedia|baby|bach|bacc|\bson\b|daughter|beti|beta/, /paediatric/i],
    [/general|physician|gp|fever|cough|flu|family|bukhar/, /general/i],
  ];
  for (const [words, specialty] of specialtyWords) {
    if (words.test(q)) {
      const match = doctors.find((d) => specialty.test(d.specialty));
      if (match) return match;
    }
  }
  return null;
}
