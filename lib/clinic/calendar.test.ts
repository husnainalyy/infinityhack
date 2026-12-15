import assert from "node:assert/strict";
import test from "node:test";
import {
  formatClinicDate,
  isClinicClosed,
  resolveClinicDate,
} from "./calendar.ts";

const TODAY = "2026-12-15";

test("relative dates follow the fixed clinic calendar", () => {
  const cases: Array<[string, string]> = [
    ["today", "2026-12-15"],
    ["tomorrow", "2026-12-16"],
    ["kal", "2026-12-16"],
    ["day after tomorrow", "2026-12-17"],
    ["parson", "2026-12-17"],
    ["Friday", "2026-12-18"],
    ["Saturday", "2026-12-19"],
    ["next Monday", "2026-12-21"],
    ["next Tuesday", "2026-12-22"],
  ];

  for (const [expression, expected] of cases) {
    assert.equal(resolveClinicDate(expression, TODAY), expected);
  }
});

test("Saturday and Sunday are closed", () => {
  assert.equal(isClinicClosed("2026-12-19"), true);
  assert.equal(isClinicClosed("2026-12-20"), true);
  assert.equal(isClinicClosed("2026-12-15"), false);
  assert.equal(isClinicClosed("2026-12-18"), false);
});

test("clinic date formatting uses the calendar day, not UTC midnight", () => {
  assert.equal(formatClinicDate("2026-12-15"), "Tuesday, 15 December 2026");
  assert.equal(formatClinicDate("2026-12-17"), "Thursday, 17 December 2026");
});
