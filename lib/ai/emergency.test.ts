import assert from "node:assert/strict";
import test from "node:test";
import { EMERGENCY_GUIDANCE } from "./emergency.ts";

test("emergency guidance directs the patient to 1122 and does not offer a booking", () => {
  assert.match(EMERGENCY_GUIDANCE, /1122/);
  assert.match(EMERGENCY_GUIDANCE, /emergency department/i);
  assert.doesNotMatch(EMERGENCY_GUIDANCE, /booked|confirmed|mg|tablet/i);
});
