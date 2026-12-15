import type { User } from "@supabase/supabase-js";
import { createAdminClient } from "../supabase/admin";
import { DEMO_APPOINTMENTS, DEMO_PASSWORD, DEMO_USERS, DOCTORS, type DemoUser } from "./dataset";

type AdminClient = ReturnType<typeof createAdminClient>;

async function deleteAll(admin: AdminClient, table: string) {
  const { error } = await admin.from(table).delete().not("id", "is", null);
  if (error) {
    throw new Error(`Could not clear ${table}: ${error.message}`);
  }
}

async function findAuthUser(admin: AdminClient, email: string): Promise<User | null> {
  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (error) {
    throw new Error(`Could not list users: ${error.message}`);
  }
  return data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase()) ?? null;
}

async function ensureAuthUser(admin: AdminClient, user: DemoUser): Promise<string> {
  const existing = await findAuthUser(admin, user.email);
  if (existing) {
    // Keep the judged credentials exact even if someone changed them.
    const { error } = await admin.auth.admin.updateUserById(existing.id, {
      password: DEMO_PASSWORD,
      email_confirm: true,
      app_metadata: { role: user.role },
      user_metadata: { full_name: user.fullName },
    });
    if (error) throw new Error(`Could not update ${user.email}: ${error.message}`);
    return existing.id;
  }

  const { data, error } = await admin.auth.admin.createUser({
    email: user.email,
    password: DEMO_PASSWORD,
    email_confirm: true,
    app_metadata: { role: user.role },
    user_metadata: { full_name: user.fullName },
  });
  if (error || !data.user) {
    throw new Error(`Could not create ${user.email}: ${error?.message ?? "unknown error"}`);
  }
  return data.user.id;
}

export async function seedDemoUsers() {
  const admin = createAdminClient();

  for (const user of DEMO_USERS) {
    const id = await ensureAuthUser(admin, user);
    const { error } = await admin.from("profiles").upsert({
      id,
      full_name: user.fullName,
      email: user.email,
      role: user.role,
    });
    if (error) {
      throw new Error(`Could not save profile for ${user.email}: ${error.message}`);
    }
  }
}

/**
 * Restores the exact initial clinic dataset.
 * Keeps demo auth accounts. Clears chats, proposals, calls, and extra appointments.
 */
export async function restoreDemoDataset() {
  const admin = createAdminClient();

  await deleteAll(admin, "messages");
  await deleteAll(admin, "appointment_proposals");
  await deleteAll(admin, "appointment_change_logs");
  await deleteAll(admin, "call_logs");
  await deleteAll(admin, "appointments");
  await deleteAll(admin, "conversations");

  const { error: doctorError } = await admin.from("doctors").upsert(
    DOCTORS.map((doctor) => ({
      id: doctor.id,
      full_name: doctor.fullName,
      specialty: doctor.specialty,
      email: doctor.email,
      description: doctor.description,
      is_active: true,
    })),
    { onConflict: "id" },
  );
  if (doctorError) {
    throw new Error(`Could not save doctors: ${doctorError.message}`);
  }

  const { error: clearSchedulesError } = await admin
    .from("doctor_schedules")
    .delete()
    .in(
      "doctor_id",
      DOCTORS.map((doctor) => doctor.id),
    );
  if (clearSchedulesError) {
    throw new Error(`Could not reset schedules: ${clearSchedulesError.message}`);
  }

  const scheduleRows = DOCTORS.flatMap((doctor) =>
    doctor.workingDays.map((dayOfWeek) => ({
      doctor_id: doctor.id,
      day_of_week: dayOfWeek,
      start_time: doctor.startTime,
      end_time: doctor.endTime,
      slot_duration_minutes: doctor.slotDurationMinutes,
      is_active: true,
    })),
  );
  const { error: scheduleError } = await admin.from("doctor_schedules").insert(scheduleRows);
  if (scheduleError) {
    throw new Error(`Could not save schedules: ${scheduleError.message}`);
  }

  const emails = [...new Set(DEMO_APPOINTMENTS.map((appointment) => appointment.patientEmail))];
  const { data: profiles, error: profileError } = await admin
    .from("profiles")
    .select("id, email")
    .in("email", emails);
  if (profileError) {
    throw new Error(`Could not read patient profiles: ${profileError.message}`);
  }

  const profileIdByEmail = new Map(
    (profiles ?? []).map((profile) => [String(profile.email).toLowerCase(), String(profile.id)]),
  );

  const rows = DEMO_APPOINTMENTS.map((appointment) => {
    const patientId = profileIdByEmail.get(appointment.patientEmail.toLowerCase());
    if (!patientId) {
      throw new Error(`Missing profile for ${appointment.patientEmail}. Run the demo user seed first.`);
    }
    return {
      id: appointment.id,
      patient_id: patientId,
      doctor_id: appointment.doctorId,
      appointment_start: appointment.start,
      appointment_end: appointment.end,
      status: "BOOKED",
      reason: appointment.reason,
      booking_channel: appointment.channel,
    };
  });

  const { error: appointmentError } = await admin.from("appointments").insert(rows);
  if (appointmentError) {
    throw new Error(`Could not restore appointments: ${appointmentError.message}`);
  }
}
