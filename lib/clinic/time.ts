import { getClinicTimezone, getClinicToday } from "../env";
import { CLINIC_TIME, weekdayIndex } from "./calendar";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "+05:00" for Asia/Karachi on the given day. */
export function clinicOffset(isoDate: string, timeZone = getClinicTimezone()): string {
  const probe = new Date(`${isoDate}T12:00:00Z`);
  const part = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
    .formatToParts(probe)
    .find((p) => p.type === "timeZoneName")?.value;
  const match = part?.match(/GMT([+-]\d{2}):?(\d{2})?/);
  if (!match) return "+00:00";
  return `${match[1]}:${match[2] ?? "00"}`;
}

/** Local clinic date + HH:MM → ISO instant with the clinic offset. */
export function toClinicInstant(isoDate: string, time: string): string {
  return `${isoDate}T${time}:00${clinicOffset(isoDate)}`;
}

/** Any instant → clinic-local date (YYYY-MM-DD) and time (HH:MM). */
export function toClinicParts(instant: string | Date): { date: string; time: string } {
  const value = typeof instant === "string" ? new Date(instant) : instant;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: getClinicTimezone(),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(value);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

export function addMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + minutes;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function minutesOf(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** "Friday 18 December 2026" */
export function longDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return `${DAY_NAMES[weekdayIndex(isoDate)]} ${d} ${MONTHS[m - 1]} ${y}`;
}

/** "Fri 18 Dec" */
export function shortDate(isoDate: string): string {
  const [, m, d] = isoDate.split("-").map(Number);
  return `${SHORT_DAYS[weekdayIndex(isoDate)]} ${d} ${MONTHS[m - 1].slice(0, 3)}`;
}

export function dayName(isoDate: string): string {
  return DAY_NAMES[weekdayIndex(isoDate)];
}

/** "Friday 18 December 2026 at 11:00" */
export function longSlot(isoDate: string, time: string): string {
  return `${longDate(isoDate)} at ${time}`;
}

/** "Fri 18 Dec 11:00" */
export function shortSlot(isoDate: string, time: string): string {
  return `${shortDate(isoDate)} ${time}`;
}

export function longInstant(instant: string): string {
  const { date, time } = toClinicParts(instant);
  return longSlot(date, time);
}

export function shortInstant(instant: string): string {
  const { date, time } = toClinicParts(instant);
  return shortSlot(date, time);
}

/** The fixed demo clock: CLINIC_TODAY at 09:00 clinic time. */
export function clinicNow(): { date: string; time: string; instant: string } {
  const date = getClinicToday();
  return { date, time: CLINIC_TIME, instant: toClinicInstant(date, CLINIC_TIME) };
}

/**
 * Normalise what a person or model said into HH:MM (24h).
 * "4" / "4pm" / "4:30 PM" / "16:00" / "11.30". Bare hours 1–7 are read as afternoon,
 * since the clinic has no early-morning slots.
 */
export function normalizeTime(input: string): string | null {
  const text = input.trim().toLowerCase().replace(/\s+/g, "");
  const match = text.match(/^(\d{1,2})(?:[:.](\d{2}))?(am|pm|baje)?$/);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2] ?? "0");
  const suffix = match[3];
  if (minute > 59 || hour > 23) return null;
  if (suffix === "pm" && hour < 12) hour += 12;
  if (suffix === "am" && hour === 12) hour = 0;
  if ((!suffix || suffix === "baje") && hour >= 1 && hour <= 7) hour += 12;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}
