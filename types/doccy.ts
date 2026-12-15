import type { AppointmentStatus, BookingChannel, ProposalAction, ProposalStatus } from "./domain";

/** Shared view models. Safe for client and server; no secrets, no other patients' data. */

export type DoccyMood =
  | "idle"
  | "greeting"
  | "listening"
  | "thinking"
  | "checking"
  | "proposing"
  | "success"
  | "celebrating"
  | "privacy"
  | "emergency"
  | "error"
  | "pointing"
  | "calling";

export type ChangeView = {
  id: string;
  appointmentId: string;
  action: string;
  text: string;
  actorRole: string;
  channel: BookingChannel;
  at: string;
  patientName?: string;
  doctorName?: string;
};

export type AppointmentView = {
  id: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  date: string;
  time: string;
  shortLabel: string;
  longLabel: string;
  status: AppointmentStatus;
  reason: string | null;
  channel: BookingChannel;
  createdAt: string;
  updatedAt: string;
  patientId?: string;
  patientName?: string;
  history?: ChangeView[];
};

export type SlotOption = { doctorId: string; doctorName: string; date: string; time: string; label: string };

export type ProposalCard = {
  kind: "proposal";
  proposalId: string;
  action: ProposalAction;
  doctorName: string;
  specialty: string;
  oldSlot: string | null;
  newSlot: string | null;
  question: string;
  expiresAt: string;
  status: ProposalStatus;
};

export type AlternativesCard = {
  kind: "alternatives";
  title: string;
  slots: SlotOption[];
};

export type AppointmentsCard = { kind: "appointments"; items: AppointmentView[] };

export type ResultCard = { kind: "result"; ok: boolean; title: string; detail: string };

export type EmergencyCard = { kind: "emergency" };

export type ChatCard = ProposalCard | AlternativesCard | AppointmentsCard | ResultCard | EmergencyCard;

export type ChatMessage = {
  id: string;
  role: "patient" | "assistant" | "system";
  content: string;
  createdAt: string;
  cards?: ChatCard[];
  steps?: string[];
  mood?: DoccyMood;
  channel?: "chat" | "voice";
  failed?: boolean;
};

/** Events streamed from POST /api/ai/chat, one JSON object per line. */
export type ChatStreamEvent =
  | { type: "conversation"; id: string }
  | { type: "user"; message: ChatMessage }
  | { type: "status"; text: string; mood: DoccyMood }
  | { type: "message"; message: ChatMessage; appointmentsChanged?: boolean }
  | { type: "statuses"; statuses: Record<string, ProposalStatus> }
  | { type: "error"; message: string };

export type DoctorSummary = {
  id: string;
  name: string;
  specialty: string;
  workingDays: string;
  hours: string;
  email: string | null;
  isActive: boolean;
  slotMinutes: number;
};
