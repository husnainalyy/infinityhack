import "server-only";
import { AppError } from "../errors";
import { isServiceRoleConfigured, isSupabaseConfigured } from "../env";
import { createClient } from "../supabase/server";
import { createAdminClient } from "../supabase/admin";
import type { Profile, UserRole } from "../../types/domain";

export async function getSessionUser() {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user;
}

export async function getProfile(userId: string): Promise<Profile | null> {
  if (!isServiceRoleConfigured()) {
    throw new AppError("UNAVAILABLE", "The clinic database is not configured.", 503);
  }
  const { data, error } = await createAdminClient()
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

export async function requireProfile(): Promise<Profile> {
  if (!isSupabaseConfigured()) {
    throw new AppError("UNAVAILABLE", "The clinic database is not configured.", 503);
  }
  const user = await getSessionUser();
  if (!user) {
    throw new AppError("UNAUTHORIZED", "Please sign in again.", 401);
  }
  const profile = await getProfile(user.id);
  if (!profile) {
    throw new AppError("FORBIDDEN", "No clinic profile for this account.", 403);
  }
  return profile;
}

export async function requireUserId(): Promise<string> {
  return (await requireProfile()).id;
}

export async function requirePatient(): Promise<Profile> {
  const profile = await requireProfile();
  if (profile.role !== "patient") {
    throw new AppError("FORBIDDEN", "Only patient accounts can manage their own appointments.", 403);
  }
  return profile;
}

export async function requireReception(): Promise<Profile> {
  const profile = await requireProfile();
  if (profile.role !== "reception") {
    throw new AppError("FORBIDDEN", "Reception access required.", 403);
  }
  return profile;
}

export async function requireDoctor(): Promise<Profile> {
  const profile = await requireProfile();
  if (profile.role !== "doctor") {
    throw new AppError("FORBIDDEN", "Doctor access required.", 403);
  }
  return profile;
}
