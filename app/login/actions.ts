"use server";

import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { homeForRole } from "@/lib/navigation";
import { createClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validation/schemas";

export type LoginState = { message: string; email?: string } | null;

export async function signInWithPassword(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const parsed = loginSchema.safeParse({ email, password: formData.get("password") });

  if (!parsed.success) {
    return { message: "Enter a valid email and a password of at least 8 characters.", email };
  }

  if (!isSupabaseConfigured()) {
    return { message: "The clinic database is not configured yet. Add the Supabase keys.", email };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    return { message: "That email and password don't match a ShifaCare account.", email };
  }

  let role = (data.user.app_metadata?.role as string | undefined) ?? null;
  if (!role) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
    role = (profile?.role as string | undefined) ?? "patient";
  }

  const next = String(formData.get("next") ?? "");
  const home = homeForRole(role);
  redirect(next.startsWith(home.split("/").slice(0, 2).join("/")) ? next : home);
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
