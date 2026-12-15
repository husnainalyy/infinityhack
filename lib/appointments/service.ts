import "server-only";
import { z } from "zod";
import { AppError } from "../errors";
import { requireDoctor, requirePatient, requireReception } from "../auth/session";
import { getClinicToday } from "../env";
import { clinicNow } from "../clinic/time";
import { parseOrThrow, uuidSchema } from "../validation/schemas";
import {
  confirmProposal,
  countPatients,
  getAvailability,
  getPatientAppointments,
  listAllAppointments,
  listCallLogs,
  listChangeLogs,
  listDoctorSummaries,
  listRecentConversations,
  proposeBooking,
  proposeCancellation,
  proposeReschedule,
  receptionCancel,
  rejectProposal,
  type Actor,
} from "./engine";
import { appendSystemNote } from "../ai/conversations";

/**
 * Session-bound wrappers for the HTTP API. Identity comes from the Supabase session
 * cookie; the engine below never trusts a patient id from the request body.
 */

async function patientActor(channel: Actor["channel"] = "chat", conversationId?: string | null): Promise<Actor> {
  const profile = await requirePatient();
  return { userId: profile.id, role: "patient", channel, conversationId: conversationId ?? null };
}

export async function listDoctors() {
  return listDoctorSummaries();
}

export async function getDoctorAvailability(doctorId: string, date: string) {
  parseOrThrow(uuidSchema, doctorId);
  return getAvailability(doctorId, date);
}

export async function getMyAppointments() {
  const actor = await patientActor();
  return getPatientAppointments(actor.userId);
}

const proposalRequest = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("BOOK"),
    doctor: z.string().min(1),
    date: z.string().min(1),
    time: z.string().min(1),
    reason: z.string().max(300).optional(),
  }),
  z.object({
    action: z.literal("RESCHEDULE"),
    appointmentId: uuidSchema,
    date: z.string().min(1),
    time: z.string().optional(),
  }),
  z.object({ action: z.literal("CANCEL"), appointmentId: uuidSchema }),
]);

export async function createProposal(input: unknown) {
  const body = parseOrThrow(proposalRequest, input);
  const actor = await patientActor();
  if (body.action === "BOOK") return proposeBooking(actor, body);
  if (body.action === "RESCHEDULE") return proposeReschedule(actor, body);
  return proposeCancellation(actor, body);
}

const decisionBody = z.object({ conversationId: uuidSchema.optional() }).nullish();

export async function confirmAction(proposalId: string, input: unknown) {
  parseOrThrow(uuidSchema, proposalId);
  const body = parseOrThrow(decisionBody, input);
  const actor = await patientActor();
  const outcome = await confirmProposal(actor, proposalId);
  if (body?.conversationId) {
    await appendSystemNote(actor.userId, body.conversationId, outcome.ok ? "confirmed" : "failed", proposalId, outcome);
  }
  return outcome;
}

export async function rejectAction(proposalId: string, input: unknown) {
  parseOrThrow(uuidSchema, proposalId);
  const body = parseOrThrow(decisionBody, input);
  const actor = await patientActor();
  const outcome = await rejectProposal(actor, proposalId);
  if (body?.conversationId) {
    await appendSystemNote(actor.userId, body.conversationId, "rejected", proposalId, outcome);
  }
  return outcome;
}

export async function getReceptionOverview() {
  await requireReception();
  const [appointments, changes, conversations, calls, patients] = await Promise.all([
    listAllAppointments(),
    listChangeLogs(40),
    listRecentConversations(12),
    listCallLogs(12),
    countPatients(),
  ]);
  const today = getClinicToday();
  const now = clinicNow();
  const booked = appointments.filter((a) => a.status === "BOOKED");
  const byDoctor = new Map<string, number>();
  for (const a of booked) byDoctor.set(a.doctorName, (byDoctor.get(a.doctorName) ?? 0) + 1);
  return {
    clinicDate: today,
    stats: {
      total: appointments.length,
      today: booked.filter((a) => a.date === today).length,
      upcoming: booked.filter((a) => a.date > now.date || (a.date === now.date && a.time > now.time)).length,
      cancelled: appointments.filter((a) => a.status === "CANCELLED").length,
      patients,
      byDoctor: [...byDoctor.entries()].map(([doctor, count]) => ({ doctor, count })),
    },
    appointments,
    changes,
    conversations,
    calls,
  };
}

export async function cancelFromReception(appointmentId: string) {
  parseOrThrow(uuidSchema, appointmentId);
  const reception = await requireReception();
  return receptionCancel(reception.id, appointmentId);
}

export async function getDoctorSchedule() {
  const doctor = await requireDoctor();
  const appointments = await listAllAppointments({ doctorEmail: doctor.email });
  if (!appointments) throw new AppError("NOT_FOUND", "No doctor record for this account.", 404);
  return { doctor: doctor.fullName, appointments };
}
