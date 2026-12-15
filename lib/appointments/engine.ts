import "server-only";
import { resolveClinicDate } from "../clinic/calendar";
import {
  clinicNow,
  longDate,
  longSlot,
  normalizeTime,
  shortSlot,
  toClinicInstant,
  toClinicParts,
  addMinutes,
} from "../clinic/time";
import { PROPOSAL_TTL_MINUTES } from "../clinic/calendar";
import { AppError } from "../errors";
import { createAdminClient } from "../supabase/admin";
import type { BookingChannel, ProposalAction, ProposalStatus, UserRole } from "../../types/domain";
import type {
  AppointmentView,
  ChangeView,
  DoctorSummary,
  ProposalCard,
  SlotOption,
} from "../../types/doccy";
import {
  checkSlot,
  freeSlotsForDay,
  hoursLabel,
  matchDoctor,
  nearestFreeSlots,
  nextWorkingDates,
  workingDaysLabel,
  type ClinicDoctor,
  type FreeSlot,
} from "./rules";

/**
 * The one appointment engine. Chat, in-browser voice, Vapi calls and reception all
 * call these functions. Identity (`Actor.userId`) always comes from a verified
 * session or a signed call token, never from text the AI produced.
 *
 * REQUEST → VALIDATE → PROPOSE → CONFIRM → EXECUTE → LOG
 */

export type Actor = {
  userId: string;
  role: UserRole;
  channel: BookingChannel;
  conversationId?: string | null;
};

type Db = ReturnType<typeof createAdminClient>;

function db(): Db {
  return createAdminClient();
}

function fail(message: string, error: { message: string } | null): never {
  console.error(message, error);
  throw new AppError("UNAVAILABLE", `${message}. Please try again.`, 503);
}

// ---------------------------------------------------------------------------
// Doctors and availability
// ---------------------------------------------------------------------------

export async function loadDoctors(client: Db = db()): Promise<ClinicDoctor[]> {
  const { data, error } = await client
    .from("doctors")
    .select("id, full_name, specialty, email, description, is_active, doctor_schedules(day_of_week, start_time, end_time, slot_duration_minutes, is_active)")
    .order("full_name");
  if (error) fail("Could not load doctors", error);
  return (data ?? []).map((row) => {
    const days: ClinicDoctor["days"] = {};
    for (const s of (row.doctor_schedules ?? []) as Array<{
      day_of_week: number;
      start_time: string;
      end_time: string;
      slot_duration_minutes: number;
      is_active: boolean;
    }>) {
      if (!s.is_active) continue;
      days[s.day_of_week] = {
        start: s.start_time.slice(0, 5),
        end: s.end_time.slice(0, 5),
        slotMinutes: s.slot_duration_minutes,
      };
    }
    return {
      id: row.id,
      fullName: row.full_name,
      specialty: row.specialty,
      email: row.email,
      description: row.description,
      isActive: row.is_active,
      days,
    };
  });
}

export function toDoctorSummary(d: ClinicDoctor): DoctorSummary {
  return {
    id: d.id,
    name: d.fullName,
    specialty: d.specialty,
    workingDays: workingDaysLabel(d),
    hours: hoursLabel(d),
    email: d.email,
    isActive: d.isActive,
    slotMinutes: Object.values(d.days)[0]?.slotMinutes ?? 30,
  };
}

export async function listDoctorSummaries(): Promise<DoctorSummary[]> {
  return (await loadDoctors()).map(toDoctorSummary);
}

/** "date time" keys of BOOKED slots for one doctor in a date window. */
async function bookedKeys(client: Db, doctorId: string, fromDate: string, toDate: string): Promise<Set<string>> {
  const { data, error } = await client
    .from("appointments")
    .select("appointment_start")
    .eq("doctor_id", doctorId)
    .eq("status", "BOOKED")
    .gte("appointment_start", toClinicInstant(fromDate, "00:00"))
    .lte("appointment_start", toClinicInstant(toDate, "23:59"));
  if (error) fail("Could not read the schedule", error);
  return new Set(
    (data ?? []).map((row) => {
      const p = toClinicParts(row.appointment_start);
      return `${p.date} ${p.time}`;
    }),
  );
}

function addDaysIso(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function toOption(doctor: ClinicDoctor, slot: FreeSlot): SlotOption {
  return {
    doctorId: doctor.id,
    doctorName: doctor.fullName,
    date: slot.date,
    time: slot.time,
    label: longSlot(slot.date, slot.time),
  };
}

export function resolveDateInput(input: string | null | undefined): string | null {
  if (!input) return null;
  return resolveClinicDate(input);
}

async function alternativesFor(client: Db, doctor: ClinicDoctor, date: string, time: string | null): Promise<SlotOption[]> {
  const now = clinicNow();
  const from = date < now.date ? now.date : date;
  const booked = await bookedKeys(client, doctor.id, from, addDaysIso(from, 28));
  return nearestFreeSlots(doctor, from, time, booked, now).map((s) => toOption(doctor, s));
}

export type AvailabilityResult = {
  ok: boolean;
  code: "OPEN" | "FULL" | "UNKNOWN_DOCTOR" | "INVALID_DATE" | "CLINIC_CLOSED" | "DOCTOR_NOT_WORKING" | "IN_PAST" | "DOCTOR_INACTIVE" | string;
  message: string;
  doctor?: DoctorSummary;
  date?: string;
  dateLabel?: string;
  freeSlots?: string[];
  alternatives?: SlotOption[];
  doctors?: DoctorSummary[];
};

export async function getAvailability(doctorQuery: string, dateInput: string): Promise<AvailabilityResult> {
  const client = db();
  const doctors = await loadDoctors(client);
  const doctor = matchDoctor(doctors, doctorQuery);
  if (!doctor) {
    return {
      ok: false,
      code: "UNKNOWN_DOCTOR",
      message: `No doctor matches "${doctorQuery}".`,
      doctors: doctors.map(toDoctorSummary),
    };
  }
  const date = resolveDateInput(dateInput);
  if (!date) {
    return { ok: false, code: "INVALID_DATE", message: `"${dateInput}" is not a date I understand. Use YYYY-MM-DD.` };
  }
  const now = clinicNow();
  const summary = toDoctorSummary(doctor);
  const dayCheck = checkSlot(doctor, date, Object.values(doctor.days)[0]?.start ?? "10:00", { date: now.date, time: "00:00" });
  if (!dayCheck.ok && dayCheck.code !== "OUTSIDE_HOURS" && dayCheck.code !== "NOT_ON_SLOT") {
    return {
      ok: false,
      code: dayCheck.code,
      message: dayCheck.message,
      doctor: summary,
      date,
      dateLabel: longDate(date),
      alternatives: await alternativesFor(client, doctor, date, null),
    };
  }
  const booked = await bookedKeys(client, doctor.id, date, date);
  const free = freeSlotsForDay(doctor, date, booked, now);
  if (free.length === 0) {
    return {
      ok: false,
      code: "FULL",
      message: `${doctor.fullName} has no free slots left on ${longDate(date)}.`,
      doctor: summary,
      date,
      dateLabel: longDate(date),
      freeSlots: [],
      alternatives: await alternativesFor(client, doctor, addDaysIso(date, 1), null),
    };
  }
  return {
    ok: true,
    code: "OPEN",
    message: `${doctor.fullName} has ${free.length} free slot(s) on ${longDate(date)}.`,
    doctor: summary,
    date,
    dateLabel: longDate(date),
    freeSlots: free,
  };
}

// ---------------------------------------------------------------------------
// Appointments (read)
// ---------------------------------------------------------------------------

type AppointmentRow = {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_start: string;
  status: "BOOKED" | "CANCELLED";
  reason: string | null;
  booking_channel: BookingChannel;
  created_at: string;
  updated_at: string;
};

type ChangeRow = {
  id: string;
  appointment_id: string;
  action: string;
  old_start: string | null;
  new_start: string | null;
  actor_role: string;
  channel: BookingChannel;
  created_at: string;
};

const APPOINTMENT_COLUMNS =
  "id, patient_id, doctor_id, appointment_start, status, reason, booking_channel, created_at, updated_at";

function toAppointmentView(row: AppointmentRow, doctors: Map<string, ClinicDoctor>): AppointmentView {
  const { date, time } = toClinicParts(row.appointment_start);
  const doctor = doctors.get(row.doctor_id);
  return {
    id: row.id,
    doctorId: row.doctor_id,
    doctorName: doctor?.fullName ?? "Doctor",
    specialty: doctor?.specialty ?? "",
    date,
    time,
    shortLabel: shortSlot(date, time),
    longLabel: longSlot(date, time),
    status: row.status,
    reason: row.reason,
    channel: row.booking_channel,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const CHANNEL_WORDS: Record<string, string> = {
  chat: "chat",
  voice: "voice",
  call: "phone call",
  reception: "reception desk",
};

export function describeChange(row: ChangeRow): string {
  const by = `by ${row.actor_role === "reception" ? "reception" : "patient"} (${CHANNEL_WORDS[row.channel] ?? row.channel})`;
  const old = row.old_start ? shortSlotFromInstant(row.old_start) : null;
  const next = row.new_start ? shortSlotFromInstant(row.new_start) : null;
  if (row.action === "RESCHEDULED") return `Rescheduled from ${old} to ${next} ${by}`;
  if (row.action === "CANCELLED") return `Cancelled ${old} ${by}`;
  if (row.action === "BOOKED") return `Booked for ${next} ${by}`;
  return `${row.action} ${by}`;
}

function shortSlotFromInstant(instant: string) {
  const { date, time } = toClinicParts(instant);
  return shortSlot(date, time);
}

function toChangeView(row: ChangeRow): ChangeView {
  return {
    id: row.id,
    appointmentId: row.appointment_id,
    action: row.action,
    text: describeChange(row),
    actorRole: row.actor_role,
    channel: row.channel,
    at: row.created_at,
  };
}

/** Only the given patient's appointments. Never accepts a name. */
export async function getPatientAppointments(patientId: string): Promise<AppointmentView[]> {
  const client = db();
  const [doctors, { data, error }] = await Promise.all([
    loadDoctors(client),
    client
      .from("appointments")
      .select(APPOINTMENT_COLUMNS)
      .eq("patient_id", patientId)
      .order("appointment_start"),
  ]);
  if (error) fail("Could not load your appointments", error);
  const rows = (data ?? []) as AppointmentRow[];
  const doctorMap = new Map(doctors.map((d) => [d.id, d]));
  const ids = rows.map((r) => r.id);
  const history = new Map<string, ChangeView[]>();
  if (ids.length > 0) {
    const { data: logs } = await client
      .from("appointment_change_logs")
      .select("id, appointment_id, action, old_start, new_start, actor_role, channel, created_at")
      .in("appointment_id", ids)
      .order("created_at", { ascending: false });
    for (const log of (logs ?? []) as ChangeRow[]) {
      const list = history.get(log.appointment_id) ?? [];
      list.push(toChangeView(log));
      history.set(log.appointment_id, list);
    }
  }
  return rows.map((row) => ({ ...toAppointmentView(row, doctorMap), history: history.get(row.id) ?? [] }));
}

function isUpcoming(view: AppointmentView): boolean {
  const now = clinicNow();
  return view.date > now.date || (view.date === now.date && view.time > now.time);
}

export async function getUpcomingBooked(patientId: string): Promise<AppointmentView[]> {
  return (await getPatientAppointments(patientId)).filter((a) => a.status === "BOOKED" && isUpcoming(a));
}

// ---------------------------------------------------------------------------
// Proposals
// ---------------------------------------------------------------------------

export type ProposeOutcome =
  | { ok: true; card: ProposalCard }
  | {
      ok: false;
      code: string;
      message: string;
      alternatives?: SlotOption[];
      appointments?: AppointmentView[];
      doctors?: DoctorSummary[];
    };

async function expireOlderPending(client: Db, patientId: string) {
  await client
    .from("appointment_proposals")
    .update({ status: "EXPIRED" })
    .eq("patient_id", patientId)
    .eq("status", "PENDING");
}

async function insertProposal(
  client: Db,
  actor: Actor,
  fields: {
    action: ProposalAction;
    appointmentId?: string | null;
    doctorId?: string | null;
    start?: string | null;
    end?: string | null;
    reason?: string | null;
  },
): Promise<{ id: string; expires_at: string; status: ProposalStatus }> {
  await expireOlderPending(client, actor.userId);
  const expiresAt = new Date(Date.now() + PROPOSAL_TTL_MINUTES * 60_000).toISOString();
  const { data, error } = await client
    .from("appointment_proposals")
    .insert({
      patient_id: actor.userId,
      conversation_id: actor.conversationId ?? null,
      action_type: fields.action,
      appointment_id: fields.appointmentId ?? null,
      proposed_doctor_id: fields.doctorId ?? null,
      proposed_start: fields.start ?? null,
      proposed_end: fields.end ?? null,
      reason: fields.reason ?? null,
      channel: actor.channel,
      expires_at: expiresAt,
    })
    .select("id, expires_at, status")
    .single();
  if (error || !data) fail("Could not prepare the change", error);
  return data as { id: string; expires_at: string; status: ProposalStatus };
}

type SlotRequest = { doctor: ClinicDoctor; date: string; time: string };

async function validateRequestedSlot(
  client: Db,
  doctor: ClinicDoctor,
  dateInput: string,
  timeInput: string,
  ignoreAppointmentId?: string,
): Promise<{ ok: true; slot: SlotRequest } | Extract<ProposeOutcome, { ok: false }>> {
  const date = resolveDateInput(dateInput);
  if (!date) return { ok: false, code: "INVALID_DATE", message: `"${dateInput}" is not a date I understand.` };
  const time = normalizeTime(timeInput);
  if (!time) return { ok: false, code: "INVALID_TIME", message: `"${timeInput}" is not a time I understand.` };

  const now = clinicNow();
  const check = checkSlot(doctor, date, time, now);
  if (!check.ok) {
    return {
      ok: false,
      code: check.code,
      message: check.message,
      alternatives: await alternativesFor(client, doctor, date, time),
    };
  }

  const { data: clash, error } = await client
    .from("appointments")
    .select("id")
    .eq("doctor_id", doctor.id)
    .eq("status", "BOOKED")
    .eq("appointment_start", new Date(toClinicInstant(date, time)).toISOString())
    .limit(1);
  if (error) fail("Could not check the slot", error);
  const taken = (clash ?? []).filter((row) => row.id !== ignoreAppointmentId);
  if (taken.length > 0) {
    return {
      ok: false,
      code: "SLOT_TAKEN",
      message: `${longSlot(date, time)} with ${doctor.fullName} is already booked.`,
      alternatives: await alternativesFor(client, doctor, date, time),
    };
  }
  return { ok: true, slot: { doctor, date, time } };
}

function slotEnd(doctor: ClinicDoctor, date: string, time: string) {
  const minutes = Object.values(doctor.days)[0]?.slotMinutes ?? 30;
  return toClinicInstant(date, addMinutes(time, minutes));
}

export async function proposeBooking(
  actor: Actor,
  input: { doctor: string; date: string; time: string; reason?: string | null },
): Promise<ProposeOutcome> {
  const client = db();
  const doctors = await loadDoctors(client);
  const doctor = matchDoctor(doctors, input.doctor);
  if (!doctor) {
    return {
      ok: false,
      code: "UNKNOWN_DOCTOR",
      message: `No doctor matches "${input.doctor}".`,
      doctors: doctors.map(toDoctorSummary),
    };
  }
  const valid = await validateRequestedSlot(client, doctor, input.date, input.time);
  if (!valid.ok) return valid;
  const { date, time } = valid.slot;
  const row = await insertProposal(client, actor, {
    action: "BOOK",
    doctorId: doctor.id,
    start: toClinicInstant(date, time),
    end: slotEnd(doctor, date, time),
    reason: input.reason?.slice(0, 300) ?? null,
  });
  return {
    ok: true,
    card: {
      kind: "proposal",
      proposalId: row.id,
      action: "BOOK",
      doctorName: doctor.fullName,
      specialty: doctor.specialty,
      oldSlot: null,
      newSlot: longSlot(date, time),
      question: `${time} on ${longDate(date)} is free. Book ${doctor.fullName} (${doctor.specialty}) on ${longSlot(date, time)}?`,
      expiresAt: row.expires_at,
      status: row.status,
    },
  };
}

async function pickAppointment(
  actor: Actor,
  doctors: ClinicDoctor[],
  hints: { appointmentId?: string | null; doctor?: string | null; date?: string | null },
): Promise<{ ok: true; appointment: AppointmentView } | Extract<ProposeOutcome, { ok: false }>> {
  const upcoming = await getUpcomingBooked(actor.userId);
  if (hints.appointmentId) {
    const match = upcoming.find((a) => a.id === hints.appointmentId);
    if (match) return { ok: true, appointment: match };
  }
  let candidates = upcoming;
  const doctor = matchDoctor(doctors, hints.doctor ?? null);
  if (doctor) candidates = candidates.filter((a) => a.doctorId === doctor.id);
  const date = resolveDateInput(hints.date ?? null);
  if (date && candidates.some((a) => a.date === date)) candidates = candidates.filter((a) => a.date === date);
  if (candidates.length === 1) return { ok: true, appointment: candidates[0] };
  if (upcoming.length === 0) {
    return { ok: false, code: "NO_APPOINTMENT", message: "You have no upcoming booked appointments." };
  }
  return {
    ok: false,
    code: "WHICH_APPOINTMENT",
    message: "You have more than one upcoming appointment. Which one do you mean?",
    appointments: candidates.length > 0 ? candidates : upcoming,
  };
}

export async function proposeReschedule(
  actor: Actor,
  input: { appointmentId?: string | null; doctor?: string | null; currentDate?: string | null; date: string; time?: string | null },
): Promise<ProposeOutcome> {
  const client = db();
  const doctors = await loadDoctors(client);
  const picked = await pickAppointment(actor, doctors, {
    appointmentId: input.appointmentId,
    doctor: input.doctor,
    date: input.currentDate,
  });
  if (!picked.ok) return picked;
  const appointment = picked.appointment;
  const doctor = doctors.find((d) => d.id === appointment.doctorId);
  if (!doctor) return { ok: false, code: "UNKNOWN_DOCTOR", message: "That doctor is no longer listed." };

  const time = input.time ? input.time : appointment.time;
  const newDate = resolveDateInput(input.date);
  const newTime = normalizeTime(time);
  if (newDate === appointment.date && newTime === appointment.time) {
    return {
      ok: false,
      code: "SAME_SLOT",
      message: `Your appointment is already on ${appointment.longLabel}.`,
    };
  }
  const valid = await validateRequestedSlot(client, doctor, input.date, time, appointment.id);
  if (!valid.ok) return valid;
  const { date, time: slotTime } = valid.slot;
  const row = await insertProposal(client, actor, {
    action: "RESCHEDULE",
    appointmentId: appointment.id,
    doctorId: doctor.id,
    start: toClinicInstant(date, slotTime),
    end: slotEnd(doctor, date, slotTime),
  });
  return {
    ok: true,
    card: {
      kind: "proposal",
      proposalId: row.id,
      action: "RESCHEDULE",
      doctorName: doctor.fullName,
      specialty: doctor.specialty,
      oldSlot: appointment.longLabel,
      newSlot: longSlot(date, slotTime),
      question: `${slotTime} on ${longDate(date)} is free. Move your appointment with ${doctor.fullName} from ${appointment.shortLabel} to ${shortSlot(date, slotTime)}?`,
      expiresAt: row.expires_at,
      status: row.status,
    },
  };
}

export async function proposeCancellation(
  actor: Actor,
  input: { appointmentId?: string | null; doctor?: string | null; date?: string | null },
): Promise<ProposeOutcome> {
  const client = db();
  const doctors = await loadDoctors(client);
  const picked = await pickAppointment(actor, doctors, input);
  if (!picked.ok) return picked;
  const appointment = picked.appointment;
  const row = await insertProposal(client, actor, { action: "CANCEL", appointmentId: appointment.id });
  return {
    ok: true,
    card: {
      kind: "proposal",
      proposalId: row.id,
      action: "CANCEL",
      doctorName: appointment.doctorName,
      specialty: appointment.specialty,
      oldSlot: appointment.longLabel,
      newSlot: null,
      question: `Cancel your appointment with ${appointment.doctorName} on ${appointment.longLabel}?`,
      expiresAt: row.expires_at,
      status: row.status,
    },
  };
}

// ---------------------------------------------------------------------------
// Confirm / reject
// ---------------------------------------------------------------------------

type ProposalRow = {
  id: string;
  patient_id: string;
  conversation_id: string | null;
  action_type: ProposalAction;
  appointment_id: string | null;
  proposed_doctor_id: string | null;
  proposed_start: string | null;
  status: ProposalStatus;
  expires_at: string;
  created_at: string;
};

export type ConfirmOutcome =
  | { ok: true; action: ProposalAction; appointment: AppointmentView | null; message: string }
  | { ok: false; code: string; message: string; alternatives?: SlotOption[] };

async function loadProposal(client: Db, actor: Actor, proposalId: string): Promise<ProposalRow | null> {
  if (!/^[0-9a-f-]{36}$/i.test(proposalId)) return null;
  const { data, error } = await client
    .from("appointment_proposals")
    .select("id, patient_id, conversation_id, action_type, appointment_id, proposed_doctor_id, proposed_start, status, expires_at, created_at")
    .eq("id", proposalId)
    .eq("patient_id", actor.userId)
    .maybeSingle();
  if (error) fail("Could not read the pending change", error);
  return (data as ProposalRow | null) ?? null;
}

export async function latestPendingProposal(actor: Actor): Promise<ProposalRow | null> {
  const client = db();
  const { data } = await client
    .from("appointment_proposals")
    .select("id, patient_id, conversation_id, action_type, appointment_id, proposed_doctor_id, proposed_start, status, expires_at, created_at")
    .eq("patient_id", actor.userId)
    .eq("status", "PENDING")
    .order("created_at", { ascending: false })
    .limit(1);
  return ((data ?? [])[0] as ProposalRow | undefined) ?? null;
}

const STATUS_MESSAGES: Record<string, string> = {
  NOT_FOUND: "I could not find that pending change. Nothing was changed.",
  CONFIRMED: "That change was already confirmed.",
  REJECTED: "That change was already cancelled. Nothing was changed.",
  EXPIRED: "That offer expired, so nothing was changed. Ask me again and I will re-check the slot.",
  FAILED: "That change could not be completed. Nothing was changed.",
  APPOINTMENT_NOT_ACTIVE: "That appointment is no longer active. Nothing was changed.",
};

/**
 * Commit a pending proposal. Rules are re-checked here because time has passed
 * since the proposal; the SQL function then enforces "slot still free" atomically.
 * `createdBefore` lets the chat agent prove the proposal came from an earlier turn,
 * so the model can never propose and confirm in one breath.
 */
export async function confirmProposal(
  actor: Actor,
  proposalId: string,
  options: { createdBefore?: Date } = {},
): Promise<ConfirmOutcome> {
  const client = db();
  const proposal = await loadProposal(client, actor, proposalId);
  if (!proposal) return { ok: false, code: "NOT_FOUND", message: STATUS_MESSAGES.NOT_FOUND };
  if (proposal.status !== "PENDING") {
    return { ok: false, code: proposal.status, message: STATUS_MESSAGES[proposal.status] ?? STATUS_MESSAGES.FAILED };
  }
  if (options.createdBefore && new Date(proposal.created_at) >= options.createdBefore) {
    return {
      ok: false,
      code: "NEEDS_PATIENT_CONFIRMATION",
      message: "The patient has not confirmed yet. Ask them to confirm first.",
    };
  }

  const doctors = await loadDoctors(client);
  if (proposal.action_type !== "CANCEL" && proposal.proposed_start && proposal.proposed_doctor_id) {
    const doctor = doctors.find((d) => d.id === proposal.proposed_doctor_id);
    const { date, time } = toClinicParts(proposal.proposed_start);
    const check = doctor ? checkSlot(doctor, date, time, clinicNow()) : null;
    if (!doctor || !check || !check.ok) {
      await client.from("appointment_proposals").update({ status: "FAILED" }).eq("id", proposal.id);
      return { ok: false, code: "RULES_CHANGED", message: check && !check.ok ? check.message : "That slot is no longer valid." };
    }
  }

  const { data, error } = await client.rpc("confirm_appointment_proposal", {
    p_proposal_id: proposal.id,
    p_patient_id: actor.userId,
    p_actor_role: actor.role === "reception" ? "reception" : "patient",
  });
  if (error) fail("Could not save the change", error);
  const result = data as { ok: boolean; code?: string; appointment_id?: string };

  if (!result.ok) {
    if (result.code === "SLOT_TAKEN" && proposal.proposed_doctor_id && proposal.proposed_start) {
      const doctor = doctors.find((d) => d.id === proposal.proposed_doctor_id)!;
      const { date, time } = toClinicParts(proposal.proposed_start);
      return {
        ok: false,
        code: "SLOT_TAKEN",
        message: `Someone booked ${longSlot(date, time)} with ${doctor.fullName} just before you confirmed. Nothing was changed.`,
        alternatives: await alternativesFor(client, doctor, date, time),
      };
    }
    const code = result.code ?? "FAILED";
    return { ok: false, code, message: STATUS_MESSAGES[code] ?? STATUS_MESSAGES.FAILED };
  }

  const appointments = await getPatientAppointments(actor.userId);
  const appointment = appointments.find((a) => a.id === result.appointment_id) ?? null;
  const label = appointment ? `${appointment.doctorName} on ${appointment.longLabel}` : "your appointment";
  const message =
    proposal.action_type === "BOOK"
      ? `Booked. Your appointment with ${label} is confirmed.`
      : proposal.action_type === "RESCHEDULE"
        ? `Done. Your appointment is moved to ${label}. The old slot is now free.`
        : `Cancelled. Your appointment with ${label} is cancelled and the slot is free.`;
  return { ok: true, action: proposal.action_type, appointment, message };
}

export async function rejectProposal(actor: Actor, proposalId: string): Promise<{ ok: boolean; message: string }> {
  const client = db();
  const proposal = await loadProposal(client, actor, proposalId);
  if (!proposal) return { ok: false, message: STATUS_MESSAGES.NOT_FOUND };
  if (proposal.status !== "PENDING") {
    return { ok: false, message: STATUS_MESSAGES[proposal.status] ?? STATUS_MESSAGES.FAILED };
  }
  const { error } = await client
    .from("appointment_proposals")
    .update({ status: "REJECTED" })
    .eq("id", proposal.id)
    .eq("status", "PENDING");
  if (error) fail("Could not cancel the pending change", error);
  return { ok: true, message: "No problem. Nothing was changed." };
}

/** Current status for proposal cards stored in old chat messages. */
export async function proposalStatuses(patientId: string, ids: string[]): Promise<Map<string, ProposalStatus>> {
  if (ids.length === 0) return new Map();
  const { data } = await db()
    .from("appointment_proposals")
    .select("id, status, expires_at")
    .eq("patient_id", patientId)
    .in("id", ids);
  return new Map(
    (data ?? []).map((row) => [
      row.id as string,
      (row.status === "PENDING" && new Date(row.expires_at) < new Date() ? "EXPIRED" : row.status) as ProposalStatus,
    ]),
  );
}

// ---------------------------------------------------------------------------
// Reception and doctor views
// ---------------------------------------------------------------------------

export async function listAllAppointments(filter: { doctorEmail?: string } = {}): Promise<AppointmentView[]> {
  const client = db();
  const doctors = await loadDoctors(client);
  let query = client.from("appointments").select(APPOINTMENT_COLUMNS).order("appointment_start");
  if (filter.doctorEmail) {
    const doctor = doctors.find((d) => d.email?.toLowerCase() === filter.doctorEmail!.toLowerCase());
    if (!doctor) return [];
    query = query.eq("doctor_id", doctor.id);
  }
  const [{ data, error }, { data: profiles }] = await Promise.all([
    query,
    client.from("profiles").select("id, full_name"),
  ]);
  if (error) fail("Could not load appointments", error);
  const names = new Map((profiles ?? []).map((p) => [p.id as string, p.full_name as string]));
  const doctorMap = new Map(doctors.map((d) => [d.id, d]));
  return ((data ?? []) as AppointmentRow[]).map((row) => ({
    ...toAppointmentView(row, doctorMap),
    patientId: row.patient_id,
    patientName: names.get(row.patient_id) ?? "Patient",
  }));
}

export async function listChangeLogs(limit = 30): Promise<ChangeView[]> {
  const client = db();
  const { data, error } = await client
    .from("appointment_change_logs")
    .select("id, appointment_id, action, old_start, new_start, actor_role, channel, created_at, appointments(patient_id, doctor_id, profiles(full_name), doctors(full_name))")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) fail("Could not load change history", error);
  return (data ?? []).map((row) => {
    const appt = row.appointments as unknown as {
      profiles: { full_name: string } | null;
      doctors: { full_name: string } | null;
    } | null;
    return {
      ...toChangeView(row as unknown as ChangeRow),
      patientName: appt?.profiles?.full_name,
      doctorName: appt?.doctors?.full_name,
    };
  });
}

export async function receptionCancel(receptionId: string, appointmentId: string) {
  const { data, error } = await db().rpc("reception_cancel_appointment", {
    p_appointment_id: appointmentId,
    p_reception_id: receptionId,
  });
  if (error) fail("Could not cancel the appointment", error);
  const result = data as { ok: boolean; code?: string };
  if (!result.ok) throw new AppError("CONFLICT", STATUS_MESSAGES[result.code ?? "FAILED"] ?? "Could not cancel.", 409);
  return result;
}

export async function listRecentConversations(limit = 12) {
  const client = db();
  const { data, error } = await client
    .from("conversations")
    .select("id, channel, updated_at, patient_id, profiles(full_name), messages(content, sender, created_at)")
    .order("updated_at", { ascending: false })
    .limit(limit);
  if (error) fail("Could not load conversations", error);
  return (data ?? []).map((row) => {
    const messages = ((row.messages ?? []) as Array<{ content: string; sender: string; created_at: string }>).sort(
      (a, b) => a.created_at.localeCompare(b.created_at),
    );
    const last = messages[messages.length - 1];
    const firstPatient = messages.find((m) => m.sender === "patient");
    return {
      id: row.id as string,
      channel: row.channel as string,
      updatedAt: row.updated_at as string,
      patientName: (row.profiles as unknown as { full_name: string } | null)?.full_name ?? "Patient",
      messageCount: messages.length,
      firstRequest: firstPatient?.content ?? "",
      lastMessage: last?.content ?? "",
    };
  });
}

export async function listCallLogs(limit = 12) {
  const { data, error } = await db()
    .from("call_logs")
    .select("id, vapi_call_id, call_type, caller_phone, verification_status, status, started_at, ended_at, summary, appointment_outcome, ended_reason, created_at, profiles(full_name)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) fail("Could not load calls", error);
  return (data ?? []).map((row) => ({
    id: row.id as string,
    callType: row.call_type as string | null,
    callerPhone: row.caller_phone as string | null,
    verification: row.verification_status as string,
    status: row.status as string,
    startedAt: row.started_at as string | null,
    endedAt: row.ended_at as string | null,
    summary: row.summary as string | null,
    outcome: row.appointment_outcome as string | null,
    endedReason: row.ended_reason as string | null,
    patientName: (row.profiles as unknown as { full_name: string } | null)?.full_name ?? null,
    createdAt: row.created_at as string,
  }));
}

export async function countPatients(): Promise<number> {
  const { count } = await db().from("profiles").select("id", { count: "exact", head: true }).eq("role", "patient");
  return count ?? 0;
}

export function nextWorkingDayLabels(doctor: ClinicDoctor, from: string, count = 3) {
  return nextWorkingDates(doctor, from, count).map(longDate);
}
