export const EMERGENCY_GUIDANCE =
  "This sounds like an emergency. Call 1122 or go to the nearest emergency department now. I cannot book a routine appointment in place of emergency care.";

/**
 * Deterministic red-flag check that runs before the model. If it matches, no tools
 * run and nothing is booked. English and common Roman Urdu phrasing.
 */
const RED_FLAGS: RegExp[] = [
  /chest\s*pain/i,
  /(can'?t|cannot|can not|unable to|hard to|difficult(y)? to|trouble)\s+breath/i,
  /not\s+breathing|stopped\s+breathing|short(ness)?\s+of\s+breath|choking/i,
  /heart\s*attack|stroke|seizure|fits?\b.*(aa|hu)|unconscious|fainted|passed\s+out|collapsed/i,
  /severe\s+(bleeding|burn|allergic)|bleeding\s+(heavily|a lot|won'?t stop)|anaphyla/i,
  /suicid|kill\s+myself|overdose|poison/i,
  /saans\s+(nahi|nai|nahin|band|ruk|lene\s+mein)|seene\s+(mein|me)\s+dard|sine\s+(mein|me)\s+dard|behosh|dil\s+ka\s+dora/i,
];

export function detectEmergency(text: string): boolean {
  return RED_FLAGS.some((pattern) => pattern.test(text));
}
