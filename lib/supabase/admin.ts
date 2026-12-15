import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getServiceSupabaseEnv } from "../env";

/** Server-only client. Bypasses RLS. Never import this from a Client Component. */
export function createAdminClient() {
  const { url, serviceRoleKey } = getServiceSupabaseEnv();
  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
