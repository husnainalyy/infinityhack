import assert from "node:assert/strict";
import test from "node:test";
import { isClinicClosed } from "../clinic/calendar.ts";
import { DEMO_APPOINTMENTS, DOCTORS } from "./dataset.ts";
import { doctorWorksOn, isSlotInsideSchedule } from "./schedule.ts";

test("seed appointments match each doctor's working day and hours", () => {
  assert.equal(DEMO_APPOINTMENTS.length, 3);

  for (const appointment of DEMO_APPOINTMENTS) {
    const doctor = DOCTORS.find((item) => item.id === appointment.doctorId);
    assert.ok(doctor);
    const date = appointment.start.slice(0, 10);
    assert.equal(isClinicClosed(date), false);
    assert.equal(doctorWorksOn(doctor, date), true);
    assert.equal(isSlotInsideSchedule(doctor, appointment.start, appointment.end), true);
  }
});

test("dentist does not work Tuesday and paediatrician does not work Friday", () => {
  const kashif = DOCTORS.find((doctor) => doctor.fullName === "Dr. Kashif Mir");
  const amna = DOCTORS.find((doctor) => doctor.fullName === "Dr. Amna Farooq");
  assert.ok(kashif);
  assert.ok(amna);
  assert.equal(doctorWorksOn(kashif, "2026-12-15"), false);
  assert.equal(doctorWorksOn(kashif, "2026-12-16"), true);
  assert.equal(doctorWorksOn(amna, "2026-12-17"), true);
  assert.equal(doctorWorksOn(amna, "2026-12-18"), false);
});
