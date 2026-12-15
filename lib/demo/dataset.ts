import type { BookingChannel, UserRole } from "../../types/domain";

export const DEMO_PASSWORD = "Demo123!";

export type DemoUser = {
  email: string;
  fullName: string;
  role: UserRole;
};

export type DemoDoctor = {
  id: string;
  fullName: string;
  specialty: string;
  email: string;
  description: string;
  /** 0 = Sunday … 6 = Saturday */
  workingDays: number[];
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
};

export type DemoAppointment = {
  id: string;
  patientEmail: string;
  doctorId: string;
  start: string;
  end: string;
  reason: string;
  channel: BookingChannel;
};

export const DEMO_USERS: DemoUser[] = [
  {
    email: "reception@shifacare.example",
    fullName: "Reception",
    role: "reception",
  },
  {
    email: "bilal@shifacare.example",
    fullName: "Bilal Hassan",
    role: "patient",
  },
  {
    email: "usama@shifacare.example",
    fullName: "Usama Tariq",
    role: "patient",
  },
  {
    email: "rabia@shifacare.example",
    fullName: "Rabia Anwar",
    role: "patient",
  },
  {
    email: "hira@shifacare.example",
    fullName: "Hira Siddiqui",
    role: "patient",
  },
  {
    email: "nadia@shifacare.example",
    fullName: "Dr. Nadia Rehman",
    role: "doctor",
  },
  {
    email: "kashif@shifacare.example",
    fullName: "Dr. Kashif Mir",
    role: "doctor",
  },
  {
    email: "amna@shifacare.example",
    fullName: "Dr. Amna Farooq",
    role: "doctor",
  },
];

export const DOCTORS: DemoDoctor[] = [
  {
    id: "a1111111-1111-4111-8111-111111111111",
    fullName: "Dr. Nadia Rehman",
    email: "nadia@shifacare.example",
    specialty: "General Physician",
    description: "General physician for everyday adult care.",
    workingDays: [1, 2, 3, 4, 5],
    startTime: "10:00",
    endTime: "13:00",
    slotDurationMinutes: 30,
  },
  {
    id: "a2222222-2222-4222-8222-222222222222",
    fullName: "Dr. Kashif Mir",
    email: "kashif@shifacare.example",
    specialty: "Dentist",
    description: "Dentist for routine dental visits.",
    workingDays: [1, 3, 5],
    startTime: "15:00",
    endTime: "18:00",
    slotDurationMinutes: 30,
  },
  {
    id: "a3333333-3333-4333-8333-333333333333",
    fullName: "Dr. Amna Farooq",
    email: "amna@shifacare.example",
    specialty: "Paediatrician",
    description: "Paediatrician for children's appointments.",
    workingDays: [2, 4],
    startTime: "11:00",
    endTime: "14:00",
    slotDurationMinutes: 30,
  },
];

export const DEMO_APPOINTMENTS: DemoAppointment[] = [
  {
    id: "b1111111-1111-4111-8111-111111111111",
    patientEmail: "bilal@shifacare.example",
    doctorId: DOCTORS[0].id,
    start: "2026-12-17T11:00:00+05:00",
    end: "2026-12-17T11:30:00+05:00",
    reason: "General consultation",
    channel: "reception",
  },
  {
    id: "b2222222-2222-4222-8222-222222222222",
    patientEmail: "usama@shifacare.example",
    doctorId: DOCTORS[1].id,
    start: "2026-12-16T16:00:00+05:00",
    end: "2026-12-16T16:30:00+05:00",
    reason: "Dental consultation",
    channel: "reception",
  },
  {
    id: "b3333333-3333-4333-8333-333333333333",
    patientEmail: "rabia@shifacare.example",
    doctorId: DOCTORS[2].id,
    start: "2026-12-17T11:00:00+05:00",
    end: "2026-12-17T11:30:00+05:00",
    reason: "Appointment for child",
    channel: "reception",
  },
];
