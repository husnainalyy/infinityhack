"use server";

import { isSupabaseConfigured } from "@/lib/env";
import { loginSchema } from "@/lib/validation/schemas";

export type LoginState = { message: string } | null;

export async function signInWithPassword(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { message: "Enter a valid email and a password of at least 8 characters." };
  }

  if (!isSupabaseConfigured()) {
    return { message: "Supabase Auth is not configured yet." };
  }

  return { message: "Email sign-in is not implemented yet." };
}

export async function signInWithGoogle(): Promise<LoginState> {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return { message: "Google sign-in is not configured yet." };
  }

  return { message: "Google sign-in is not implemented yet." };
}
