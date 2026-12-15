import "server-only";
import { z } from "zod";
import { resolveClinicDate } from "../clinic/calendar";
import { longDate, normalizeTime } from "../clinic/time";
import {
  confirmProposal,
  getAvailability,
  getUpcomingBooked,
  latestPendingProposal,
  listDoctorSummaries,
  proposeBooking,
  proposeCancellation,
  proposeReschedule,
  rejectProposal,
  type Actor,
} from "../appointments/engine";
import { matchDoctor } from "../appointments/rules";
import type { ChatCard, DoccyMood, DoctorSummary, SlotOption } from "../../types/doccy";

/**
 * Tools the model may call. Same set for chat, in-app voice and Vapi phone calls.
 * Every tool runs against the database through the appointment engine with the
 * verified actor; the model never supplies a patient identity.
 */

type JsonSchema = Record<string, unknown>;
export type ToolDefinition = { name: string; description: string; parameters: JsonSchema; private: boolean };

const str = (description: string) => ({ type: "string", description });

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    name: "list_doctors",
    description: "List the clinic's doctors with specialty, working days and hours.",
    parameters: { type: "object", properties: {}, additionalProperties: false },
    private: false,
  },
  {
    name: "get_available_slots",
    description: "Check the real free 30-minute slots for one doctor on one date. Also explains if the clinic is closed or the doctor does not work that day, with alternatives.",
    parameters: {
      type: "object",
      properties: {
        doctor: str("Doctor name or specialty, e.g. 'Dr. Nadia Rehman' or 'dentist'"),
        date: str("Date as YYYY-MM-DD from the calendar"),
      },
      required: ["doctor", "date"],
      additionalProperties: false,
    },
    private: false,
  },
  {
    name: "get_my_appointments",
    description: "The signed-in patient's own upcoming booked appointments. Never anyone else's.",
    parameters: { type: "object", properties: {}, additionalProperties: false },
    private: true,
  },
  {
    name: "propose_booking",
    description: "Validate a new appointment against the real schedule and create a pending booking that the patient must confirm. Does NOT book.",
    parameters: {
      type: "object",
      properties: {
        doctor: str("Doctor name or specialty"),
        date: str("YYYY-MM-DD"),
        time: str("24h HH:MM, e.g. 16:00"),
        reason: str("Optional short reason for the visit"),
      },
      required: ["doctor", "date", "time"],
      additionalProperties: false,
    },
    private: true,
  },
  {
    name: "propose_reschedule",
    description: "Validate moving one of the patient's appointments to a new date/time and create a pending change the patient must confirm. Does NOT change anything.",
    parameters: {
      type: "object",
      properties: {
        appointment_id: str("Appointment id from get_my_appointments, if known"),
        doctor: str("Doctor of the appointment being moved, if the patient has several"),
        new_date: str("New date YYYY-MM-DD"),
        new_time: str("New time HH:MM. Omit to keep the same time."),
      },
      required: ["new_date"],
      additionalProperties: false,
    },
    private: true,
  },
  {
    name: "propose_cancellation",
    description: "Create a pending cancellation of one of the patient's appointments. The patient must confirm. Does NOT cancel.",
    parameters: {
      type: "object",
      properties: {
        appointment_id: str("Appointment id from get_my_appointments, if known"),
        doctor: str("Doctor of the appointment, if the patient has several"),
      },
      additionalProperties: false,
    },
    private: true,
  },
  {
    name: "confirm_pending_proposal",
    description: "Commit the pending change ONLY after the patient clearly said yes in their latest message.",
    parameters: {
      type: "object",
      properties: { proposal_id: str("The proposal_id returned by a propose tool. Omit to use the latest pending one.") },
      additionalProperties: false,
    },
    private: true,
  },
  {
    name: "reject_pending_proposal",
    description: "Discard the pending change because the patient said no. Nothing changes.",
    parameters: {
      type: "object",
      properties: { proposal_id: str("The proposal_id to discard. Omit to use the latest pending one.") },
      additionalProperties: false,
    },
    private: true,
  },
];

export type ToolContext = {
  /** null for an unverified caller: only public tools run. */
  actor: Actor | null;
  /** Chat: the user message's timestamp. A proposal made in the same turn cannot be confirmed. */
  confirmCreatedBefore: Date;
  doctors?: DoctorSummary[];
};

export type ToolRun = {
  /** JSON-serialisable result for the model. */
  result: unknown;
  cards: ChatCard[];
  mood: DoccyMood;
  appointmentsChanged?: boolean;
  outcome?: string;
};

const args = {
  get_available_slots: z.object({ doctor: z.string(), date: z.string() }),
  propose_booking: z.object({ doctor: z.string(), date: z.string(), time: z.string(), reason: z.string().optional() }),
  propose_reschedule: z.object({
    appointment_id: z.string().optional(),
    doctor: z.string().optional(),
    new_date: z.string(),
    new_time: z.string().optional(),
  }),
  propose_cancellation: z.object({ appointment_id: z.string().optional(), doctor: z.string().optional() }),
  proposal: z.object({ proposal_id: z.string().optional() }),
};

function dateLabel(input: string | undefined): string {
  const date = input ? resolveClinicDate(input) : null;
  return date ? longDate(date).replace(/ \d{4}$/, "") : input ?? "";
}

function doctorLabel(input: string | undefined, doctors: DoctorSummary[] | undefined): string {
  if (!input) return "the doctor";
  if (doctors) {
    const asClinic = doctors.map((d) => ({
      id: d.id,
      fullName: d.name,
      specialty: d.specialty,
      email: d.email,
      description: null,
      isActive: d.isActive,
      days: {},
    }));
    const match = matchDoctor(asClinic, input);
    if (match) return match.fullName;
  }
  return input;
}

/** The progress line shown while a tool runs, e.g. "Checking Dr. Nadia Rehman's availability on Friday 18 December…" */
export function describeToolCall(name: string, rawArgs: Record<string, unknown>, doctors?: DoctorSummary[]): { text: string; mood: DoccyMood } {
  const a = rawArgs as Record<string, string | undefined>;
  switch (name) {
    case "list_doctors":
      return { text: "Looking up the clinic's doctors and hours…", mood: "checking" };
    case "get_available_slots":
      return { text: `Checking ${doctorLabel(a.doctor, doctors)}'s availability on ${dateLabel(a.date)}…`, mood: "checking" };
    case "get_my_appointments":
      return { text: "Looking up your appointments…", mood: "checking" };
    case "propose_booking": {
      const time = a.time ? normalizeTime(a.time) ?? a.time : "";
      return { text: `Checking if ${time} on ${dateLabel(a.date)} is free with ${doctorLabel(a.doctor, doctors)}…`, mood: "checking" };
    }
    case "propose_reschedule":
      return {
        text: `Checking availability on ${dateLabel(a.new_date)}${a.new_time ? ` at ${normalizeTime(a.new_time) ?? a.new_time}` : " at the same time"} for your appointment…`,
        mood: "checking",
      };
    case "propose_cancellation":
      return { text: "Finding the appointment to cancel…", mood: "checking" };
    case "confirm_pending_proposal":
      return { text: "Saving your change to the clinic book…", mood: "thinking" };
    case "reject_pending_proposal":
      return { text: "Discarding the pending change…", mood: "thinking" };
    default:
      return { text: "Working on it…", mood: "thinking" };
  }
}

function alternativesCard(title: string, slots: SlotOption[] | undefined): ChatCard[] {
  return slots && slots.length > 0 ? [{ kind: "alternatives", title, slots }] : [];
}

function trimSlots(slots: SlotOption[] | undefined) {
  return slots?.map((s) => ({ doctor: s.doctorName, date: s.date, time: s.time, label: s.label }));
}

const NOT_VERIFIED = {
  ok: false,
  code: "NOT_VERIFIED",
  message: "This caller is not verified, so private appointment actions are not available. Ask them to use the ShifaCare app or call from the number saved on their profile.",
};

export async function runTool(name: string, rawArgs: unknown, ctx: ToolContext): Promise<ToolRun> {
  const definition = TOOL_DEFINITIONS.find((t) => t.name === name);
  if (!definition) return { result: { ok: false, message: `Unknown tool ${name}` }, cards: [], mood: "error" };
  if (definition.private && !ctx.actor) return { result: NOT_VERIFIED, cards: [], mood: "privacy" };
  const actor = ctx.actor!;
  const input = (rawArgs ?? {}) as Record<string, unknown>;

  switch (name) {
    case "list_doctors": {
      const doctors = await listDoctorSummaries();
      return { result: { doctors }, cards: [], mood: "pointing" };
    }
    case "get_available_slots": {
      const a = args.get_available_slots.parse(input);
      const result = await getAvailability(a.doctor, a.date);
      return {
        result,
        cards: result.ok
          ? alternativesCard(
              `Free with ${result.doctor?.name} on ${result.dateLabel}`,
              (result.freeSlots ?? []).map((time) => ({
                doctorId: result.doctor!.id,
                doctorName: result.doctor!.name,
                date: result.date!,
                time,
                label: `${result.dateLabel} at ${time}`,
              })),
            )
          : alternativesCard("Nearest free slots", result.alternatives),
        mood: result.ok ? "pointing" : "thinking",
      };
    }
    case "get_my_appointments": {
      const items = await getUpcomingBooked(actor.userId);
      return {
        result: {
          appointments: items.map((i) => ({
            appointment_id: i.id,
            doctor: i.doctorName,
            specialty: i.specialty,
            when: i.longLabel,
            date: i.date,
            time: i.time,
            reason: i.reason,
          })),
        },
        cards: items.length > 0 ? [{ kind: "appointments", items }] : [],
        mood: "thinking",
      };
    }
    case "propose_booking":
    case "propose_reschedule":
    case "propose_cancellation": {
      const outcome =
        name === "propose_booking"
          ? await proposeBooking(actor, args.propose_booking.parse(input))
          : name === "propose_reschedule"
            ? await (async () => {
                const a = args.propose_reschedule.parse(input);
                return proposeReschedule(actor, {
                  appointmentId: a.appointment_id,
                  doctor: a.doctor,
                  date: a.new_date,
                  time: a.new_time,
                });
              })()
            : await (async () => {
                const a = args.propose_cancellation.parse(input);
                return proposeCancellation(actor, { appointmentId: a.appointment_id, doctor: a.doctor });
              })();
      if (outcome.ok) {
        return {
          result: {
            ok: true,
            proposal_id: outcome.card.proposalId,
            action: outcome.card.action,
            doctor: outcome.card.doctorName,
            current: outcome.card.oldSlot,
            proposed: outcome.card.newSlot,
            ask_patient: outcome.card.question,
            note: "Nothing is saved yet. Ask the patient to confirm.",
          },
          cards: [outcome.card],
          mood: "proposing",
        };
      }
      return {
        result: {
          ok: false,
          code: outcome.code,
          message: outcome.message,
          alternatives: trimSlots(outcome.alternatives),
          appointments: outcome.appointments?.map((i) => ({ appointment_id: i.id, doctor: i.doctorName, when: i.longLabel })),
          doctors: outcome.doctors,
          note: "Nothing was booked or changed.",
        },
        cards: [
          ...alternativesCard(
            outcome.code === "SLOT_TAKEN" ? "Already booked — nearest free slots" : "Free slots you can pick",
            outcome.alternatives,
          ),
          ...(outcome.appointments?.length ? [{ kind: "appointments" as const, items: outcome.appointments }] : []),
        ],
        mood: outcome.code === "SLOT_TAKEN" || outcome.code === "CLINIC_CLOSED" || outcome.code === "DOCTOR_NOT_WORKING" ? "pointing" : "thinking",
      };
    }
    case "confirm_pending_proposal": {
      const a = args.proposal.parse(input);
      const id = a.proposal_id ?? (await latestPendingProposal(actor))?.id;
      if (!id) return { result: { ok: false, message: "There is no pending change to confirm." }, cards: [], mood: "thinking" };
      const outcome = await confirmProposal(actor, id, { createdBefore: ctx.confirmCreatedBefore });
      if (outcome.ok) {
        return {
          result: { ok: true, message: outcome.message, appointment: outcome.appointment?.longLabel ?? null },
          cards: [{ kind: "result", ok: true, title: outcome.action === "CANCEL" ? "Appointment cancelled" : outcome.action === "BOOK" ? "Appointment booked" : "Appointment moved", detail: outcome.message }],
          mood: outcome.action === "CANCEL" ? "success" : "celebrating",
          appointmentsChanged: true,
          outcome: outcome.message,
        };
      }
      return {
        result: { ok: false, code: outcome.code, message: outcome.message, alternatives: trimSlots("alternatives" in outcome ? outcome.alternatives : undefined) },
        cards: alternativesCard("Nearest free slots", "alternatives" in outcome ? outcome.alternatives : undefined),
        mood: outcome.code === "NEEDS_PATIENT_CONFIRMATION" ? "proposing" : "error",
      };
    }
    case "reject_pending_proposal": {
      const a = args.proposal.parse(input);
      const id = a.proposal_id ?? (await latestPendingProposal(actor))?.id;
      if (!id) return { result: { ok: true, message: "Nothing was pending. Nothing changed." }, cards: [], mood: "idle" };
      const outcome = await rejectProposal(actor, id);
      return { result: outcome, cards: [], mood: "idle" };
    }
  }
  return { result: { ok: false }, cards: [], mood: "error" };
}
