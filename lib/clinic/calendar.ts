import { getClinicTimezone, getClinicToday } from "../env";

/** Fixed demo clock from the clinic scenario. Not the server's wall clock. */
export const CLINIC_TIME = "09:00";

export const SLOT_DURATION_MINUTES = 30;

/** Pending proposals expire after this many minutes. */
export const PROPOSAL_TTL_MINUTES = 15;

export const CLINIC = {
  name: "ShifaCare Family Clinic",
  productName: "ShifaCare AI",
  location: "Islamabad, Pakistan",
} as const;

const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

export function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

export function weekdayIndex(isoDate: string): number {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function isClinicClosed(isoDate: string): boolean {
  const day = weekdayIndex(isoDate);
  return day === 0 || day === 6;
}

export function formatClinicDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const utcNoon = new Date(Date.UTC(year, month - 1, day, 12));
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(utcNoon);
}

export function clinicDateLabel(isoDate = getClinicToday()): string {
  return `${formatClinicDate(isoDate)} · ${CLINIC_TIME} ${getClinicTimezone()}`;
}

/**
 * Resolve a relative date against the configured clinic day.
 * Returns YYYY-MM-DD, or null when the phrase is not a known date expression.
 */
export function resolveClinicDate(expression: string, today = getClinicToday()): string | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(expression.trim())) return expression.trim();
  const normalized = expression
    .trim()
    .toLowerCase()
    .replace(/[.,!?]/g, "")
    .replace(/\s+(ko|ka|ki|wala|wali)$/, "")
    .replace(/^(this|is|on)\s+/, "")
    .replace(/\s+/g, " ");
  const offsets: Record<string, number> = {
    today: 0,
    aaj: 0,
    aj: 0,
    tomorrow: 1,
    kal: 1,
    "day after tomorrow": 2,
    parson: 2,
    parso: 2,
    parsun: 2,
  };
  const urduWeekdays: Record<string, string> = {
    itwar: "sunday",
    itwaar: "sunday",
    somwar: "monday",
    peer: "monday",
    pir: "monday",
    mangal: "tuesday",
    budh: "wednesday",
    jumerat: "thursday",
    jumeraat: "thursday",
    juma: "friday",
    jumma: "friday",
    hafta: "saturday",
    hafte: "saturday",
  };

  if (normalized in offsets) {
    return addDays(today, offsets[normalized]);
  }

  const english = normalized.replace(
    /\b(itwaa?r|somwar|peer|pir|mangal|budh|jumeraa?t|jumm?a|hafte|hafta)\b/,
    (word) => urduWeekdays[word] ?? word,
  ).replace(/^agl[ae] /, "next ");
  const nextWeekday = english.match(/^next\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)$/);
  const weekday = english.match(/^(sunday|monday|tuesday|wednesday|thursday|friday|saturday)$/);
  if (nextWeekday) {
    return upcomingWeekday(today, nextWeekday[1], true);
  }
  if (weekday) {
    return upcomingWeekday(today, weekday[1], false);
  }
  return null;
}

function upcomingWeekday(today: string, weekday: string, forceNotToday: boolean): string {
  const target = WEEKDAYS.indexOf(weekday as (typeof WEEKDAYS)[number]);
  const current = weekdayIndex(today);
  let delta = (target - current + 7) % 7;
  if (forceNotToday && delta === 0) {
    delta = 7;
  }
  return addDays(today, delta);
}
