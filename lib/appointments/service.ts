import { z } from "zod";
import { NotImplementedError } from "../errors";
import { requireReception, requireUserId } from "../auth/session";
import {
  alternativeSlotsSchema,
  findAppointmentSchema,
  parseOrThrow,
  proposeBookingSchema,
  proposeCancellationSchema,
  proposeRescheduleSchema,
  uuidSchema,
  clinicDateSchema,
} from "../validation/schemas";
import type { Appointment, AppointmentProposal, Doctor, TimeSlot } from "../../types/domain";

/**
 * Shared appointment engine for chat, voice, and reception.
 *
 * Every mutation follows:
 * REQUEST → VALIDATE → PROPOSE → CONFIRM → EXECUTE → LOG
 *
 * Patient identity always comes from the verified session (or a trusted
 * voice-call mapping added later). Callers must not pass a patient id.
 */

export async function listDoctors(): Promise<Doctor[]> {
  throw new NotImplementedError("listDoctors");
}

export async function getDoctorDetails(doctorId: string): Promise<Doctor> {
  parseOrThrow(uuidSchema, doctorId);
  throw new NotImplementedError("getDoctorDetails");
}

export async function getAvailableSlots(doctorId: string, date: string): Promise<TimeSlot[]> {
  parseOrThrow(uuidSchema, doctorId);
  parseOrThrow(clinicDateSchema, date);
  throw new NotImplementedError("getAvailableSlots");
}

export async function getMyAppointments(): Promise<Appointment[]> {
  await requireUserId();
  throw new NotImplementedError("getMyAppointments");
}

export async function getAppointmentDetails(appointmentId: string): Promise<Appointment> {
  parseOrThrow(uuidSchema, appointmentId);
  await requireUserId();
  throw new NotImplementedError("getAppointmentDetails");
}

export async function findAppointmentForChange(input: unknown): Promise<Appointment[]> {
  parseOrThrow(findAppointmentSchema, input);
  await requireUserId();
  throw new NotImplementedError("findAppointmentForChange");
}

export async function createProposal(input: unknown): Promise<AppointmentProposal> {
  const kind = parseOrThrow(
    z.object({ action: z.enum(["BOOK", "RESCHEDULE", "CANCEL"]) }),
    input,
  );
  if (kind.action === "BOOK") return proposeBooking(input);
  if (kind.action === "RESCHEDULE") return proposeReschedule(input);
  return proposeCancellation(input);
}

export async function getProposal(proposalId: string): Promise<AppointmentProposal> {
  parseOrThrow(uuidSchema, proposalId);
  await requireUserId();
  throw new NotImplementedError("getProposal");
}

export async function proposeBooking(input: unknown): Promise<AppointmentProposal> {
  parseOrThrow(proposeBookingSchema, input);
  await requireUserId();
  throw new NotImplementedError("proposeBooking");
}

export async function proposeReschedule(input: unknown): Promise<AppointmentProposal> {
  parseOrThrow(proposeRescheduleSchema, input);
  await requireUserId();
  throw new NotImplementedError("proposeReschedule");
}

export async function proposeCancellation(input: unknown): Promise<AppointmentProposal> {
  parseOrThrow(proposeCancellationSchema, input);
  await requireUserId();
  throw new NotImplementedError("proposeCancellation");
}

export async function confirmAction(proposalId: string): Promise<Appointment> {
  parseOrThrow(uuidSchema, proposalId);
  await requireUserId();
  throw new NotImplementedError("confirmAction");
}

export async function rejectAction(proposalId: string): Promise<AppointmentProposal> {
  parseOrThrow(uuidSchema, proposalId);
  await requireUserId();
  throw new NotImplementedError("rejectAction");
}

export async function getAlternativeSlots(input: unknown): Promise<TimeSlot[]> {
  parseOrThrow(alternativeSlotsSchema, input);
  throw new NotImplementedError("getAlternativeSlots");
}

export async function listReceptionAppointments(): Promise<Appointment[]> {
  await requireReception();
  throw new NotImplementedError("listReceptionAppointments");
}

export async function getReceptionAnalytics(): Promise<Record<string, number>> {
  await requireReception();
  throw new NotImplementedError("getReceptionAnalytics");
}

export async function listChangeLogs(): Promise<unknown[]> {
  await requireReception();
  throw new NotImplementedError("listChangeLogs");
}

export async function listCallLogs(): Promise<unknown[]> {
  await requireReception();
  throw new NotImplementedError("listCallLogs");
}
