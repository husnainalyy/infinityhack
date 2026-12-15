import assert from "node:assert/strict";
import test from "node:test";
import { resolveClinicDate } from "../clinic/calendar";
import { longSlot, normalizeTime, toClinicInstant, toClinicParts } from "../clinic/time";
import { DOCTORS } from "../demo/dataset";
import { checkSlot, matchDoctor, nearestFreeSlots, slotsForDay, type ClinicDoctor } from "./rules";

const NOW = { date: "2026-12-15", time: "09:00" };

const doctors: ClinicDoctor[] = DOCTORS.map((d) => ({
  id: d.id,
  fullName: d.fullName,
  specialty: d.specialty,
  email: d.email,
  description: d.description,
  isActive: true,
  days: Object.fromEntries(
    d.workingDays.map((day) => [day, { start: d.startTime, end: d.endTime, slotMinutes: d.slotDurationMinutes }]),
  ),
}));
const [nadia, kashif, amna] = doctors;

test("Dr. Nadia's last slot is 12:30 and there are six slots", () => {
  assert.deepEqual(slotsForDay(nadia, "2026-12-18"), ["10:00", "10:30", "11:00", "11:30", "12:00", "12:30"]);
  assert.equal(checkSlot(nadia, "2026-12-18", "12:30", NOW).ok, true);
  const late = checkSlot(nadia, "2026-12-18", "13:00", NOW);
  assert.equal(late.ok, false);
  assert.equal(!late.ok && late.code, "OUTSIDE_HOURS");
});

test("Saturday is closed and dentist does not work Tuesday", () => {
  const sat = checkSlot(nadia, "2026-12-19", "11:00", NOW);
  assert.equal(!sat.ok && sat.code, "CLINIC_CLOSED");
  const tue = checkSlot(kashif, "2026-12-15", "16:00", NOW);
  assert.equal(!tue.ok && tue.code, "DOCTOR_NOT_WORKING");
  assert.match(!tue.ok ? tue.message : "", /Mon, Wed, Fri/);
});

test("past dates and off-slot times are rejected", () => {
  const past = checkSlot(nadia, "2026-12-14", "11:00", NOW);
  assert.equal(!past.ok && past.code, "IN_PAST");
  const odd = checkSlot(nadia, "2026-12-16", "10:15", NOW);
  assert.equal(!odd.ok && odd.code, "NOT_ON_SLOT");
});

test("a taken slot yields nearby real alternatives, never the taken one", () => {
  const booked = new Set(["2026-12-17 11:00"]);
  const options = nearestFreeSlots(amna, "2026-12-17", "11:00", booked, NOW);
  assert.ok(options.length >= 2);
  assert.ok(options.every((o) => !(o.date === "2026-12-17" && o.time === "11:00")));
  assert.equal(options[0].date, "2026-12-17");
});

test("doctor matching by name, specialty and Roman Urdu words", () => {
  assert.equal(matchDoctor(doctors, "Dr. Nadia")?.id, nadia.id);
  assert.equal(matchDoctor(doctors, "dentist")?.id, kashif.id);
  assert.equal(matchDoctor(doctors, "daant ka doctor")?.id, kashif.id);
  assert.equal(matchDoctor(doctors, "my child")?.id, amna.id);
  assert.equal(matchDoctor(doctors, "someone"), null);
});

test("time normalisation and clinic instants", () => {
  assert.equal(normalizeTime("4"), "16:00");
  assert.equal(normalizeTime("4pm"), "16:00");
  assert.equal(normalizeTime("11:30"), "11:30");
  assert.equal(normalizeTime("11"), "11:00");
  assert.equal(toClinicInstant("2026-12-18", "11:00"), "2026-12-18T11:00:00+05:00");
  assert.deepEqual(toClinicParts("2026-12-18T06:00:00.000Z"), { date: "2026-12-18", time: "11:00" });
  assert.equal(longSlot("2026-12-18", "11:00"), "Friday 18 December 2026 at 11:00");
});

test("Roman Urdu dates", () => {
  assert.equal(resolveClinicDate("parson", NOW.date), "2026-12-17");
  assert.equal(resolveClinicDate("Friday ko", NOW.date), "2026-12-18");
  assert.equal(resolveClinicDate("juma", NOW.date), "2026-12-18");
  assert.equal(resolveClinicDate("agle somwar", NOW.date), "2026-12-21");
});
