const CLINIC_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function isServiceRoleConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function getPublicSupabaseEnv(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Supabase public environment variables are not configured.");
  }
  return { url, anonKey };
}

export function getServiceSupabaseEnv(): { url: string; serviceRoleKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error("Supabase service-role environment variables are not configured.");
  }
  return { url, serviceRoleKey };
}

export function getClinicToday(): string {
  const value = process.env.CLINIC_TODAY ?? "2026-12-15";
  if (!CLINIC_DATE.test(value)) {
    throw new Error("CLINIC_TODAY must use YYYY-MM-DD.");
  }
  return value;
}

export function getClinicTimezone(): string {
  return process.env.CLINIC_TIMEZONE ?? "Asia/Karachi";
}

/** Booleans only — safe to return from /api/health. */
export function configStatus() {
  const has = (key: string) => Boolean(process.env[key]);
  return {
    clinicToday: getClinicToday(),
    clinicTimezone: getClinicTimezone(),
    supabase: isSupabaseConfigured(),
    supabaseServiceRole: isServiceRoleConfigured(),
    openai: has("OPENAI_API_KEY"),
    openaiModel: process.env.OPENAI_MODEL || "gpt-4.1-mini (default)",
    vapiWebCall: has("VAPI_PUBLIC_KEY") && has("VAPI_WEBHOOK_SECRET"),
    vapiPhone: has("VAPI_API_KEY") && has("VAPI_PHONE_NUMBER_ID") && has("VAPI_WEBHOOK_SECRET"),
    appUrl: process.env.NEXT_PUBLIC_APP_URL ?? null,
  };
}
