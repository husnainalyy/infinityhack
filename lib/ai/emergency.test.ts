import assert from "node:assert/strict";
import test from "node:test";
import { EMERGENCY_GUIDANCE } from "./emergency";

test("emergency guidance directs the patient to 1122 and does not offer a booking", () => {
  assert.match(EMERGENCY_GUIDANCE, /1122/);
  assert.match(EMERGENCY_GUIDANCE, /emergency department/i);
  assert.doesNotMatch(EMERGENCY_GUIDANCE, /booked|confirmed|mg|tablet/i);
});

test("red-flag phrases are detected in English and Roman Urdu", async () => {
  const { detectEmergency } = await import("./emergency");
  assert.equal(detectEmergency("I have severe chest pain and can't breathe properly"), true);
  assert.equal(detectEmergency("mujhe saans nahi aa rahi"), true);
  assert.equal(detectEmergency("Book me with the dentist on Wednesday at 4"), false);
  assert.equal(detectEmergency("parson busy hoon, Friday kar do"), false);
});
