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
