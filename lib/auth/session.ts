import { AppError } from "../errors";
import { isSupabaseConfigured } from "../env";
import { createClient } from "../supabase/server";
import type { Profile, UserRole } from "../../types/domain";

export async function getSessionUser() {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error) {
    throw new AppError("UNAVAILABLE", "Could not read the session.", 503);
  }
  return data.user;
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, phone, role")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw new AppError("UNAVAILABLE", "Could not read the user profile.", 503);
  }
  if (!data) return null;

  return {
    id: data.id,
    fullName: data.full_name,
    email: data.email,
    phone: data.phone,
    role: data.role as UserRole,
  };
}

export async function requireUserId(): Promise<string> {
  if (!isSupabaseConfigured()) {
    throw new AppError("UNAVAILABLE", "Supabase is not configured.", 503);
  }
  const user = await getSessionUser();
  if (!user) {
    throw new AppError("UNAUTHORIZED", "Sign in required.", 401);
  }
  return user.id;
}

export async function requireReception(): Promise<Profile> {
  const userId = await requireUserId();
  const profile = await getProfile(userId);
  if (!profile || profile.role !== "reception") {
    throw new AppError("FORBIDDEN", "Reception access required.", 403);
  }
  return profile;
}
