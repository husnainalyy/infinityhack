"use client";

import { useActionState } from "react";
import { signInWithGoogle, signInWithPassword } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signInWithPassword, null);
  const [googleState, googleAction, googlePending] = useActionState(signInWithGoogle, null);

  return (
    <div className="space-y-4">
      <form action={formAction} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="email" className="text-sm font-medium">
            Email
          </label>
          <Input id="email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="password" className="text-sm font-medium">
            Password
          </label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </div>
        {state?.message ? (
          <p role="alert" className="text-sm text-destructive">
            {state.message}
          </p>
        ) : null}
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <form action={googleAction}>
        <Button type="submit" variant="outline" className="w-full" disabled={googlePending}>
          Continue with Google
        </Button>
        {googleState?.message ? (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {googleState.message}
          </p>
        ) : null}
      </form>
    </div>
  );
}
