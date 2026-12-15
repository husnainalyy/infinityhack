export const USER_ROLES = ["patient", "reception", "doctor"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const APPOINTMENT_STATUSES = ["BOOKED", "CANCELLED"] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const BOOKING_CHANNELS = ["chat", "voice", "reception"] as const;
export type BookingChannel = (typeof BOOKING_CHANNELS)[number];

export const PROPOSAL_ACTIONS = ["BOOK", "RESCHEDULE", "CANCEL"] as const;
export type ProposalAction = (typeof PROPOSAL_ACTIONS)[number];

export const PROPOSAL_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "REJECTED",
  "EXPIRED",
  "FAILED",
] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

export const CONVERSATION_CHANNELS = ["chat", "voice"] as const;
export type ConversationChannel = (typeof CONVERSATION_CHANNELS)[number];

export const CONVERSATION_STATUSES = ["active", "closed"] as const;
export type ConversationStatus = (typeof CONVERSATION_STATUSES)[number];

export const MESSAGE_SENDERS = ["patient", "assistant", "system"] as const;
export type MessageSender = (typeof MESSAGE_SENDERS)[number];

export const ASSISTANT_INTENTS = [
  "BOOK_APPOINTMENT",
  "RESCHEDULE_APPOINTMENT",
  "CANCEL_APPOINTMENT",
  "CHECK_AVAILABILITY",
  "LIST_DOCTORS",
  "GET_MY_APPOINTMENTS",
  "CLINIC_INFORMATION",
  "EMERGENCY",
  "UNKNOWN",
] as const;
export type AssistantIntent = (typeof ASSISTANT_INTENTS)[number];

export type Profile = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
};

export type Doctor = {
  id: string;
  fullName: string;
  specialty: string;
  description: string | null;
  isActive: boolean;
};

export type DoctorSchedule = {
  id: string;
  doctorId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  isActive: boolean;
};

export type Appointment = {
  id: string;
  patientId: string;
  doctorId: string;
  appointmentStart: string;
  appointmentEnd: string;
  status: AppointmentStatus;
  reason: string | null;
  bookingChannel: BookingChannel;
  createdAt: string;
  updatedAt: string;
};

export type AppointmentProposal = {
  id: string;
  patientId: string;
  conversationId: string | null;
  actionType: ProposalAction;
  appointmentId: string | null;
  proposedDoctorId: string | null;
  proposedStart: string | null;
  proposedEnd: string | null;
  status: ProposalStatus;
  expiresAt: string;
  createdAt: string;
};

export type TimeSlot = {
  doctorId: string;
  start: string;
  end: string;
};

export type ApiSuccess<T> = {
  ok: true;
  data: T;
};

export type ApiFailure = {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
