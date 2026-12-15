"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ResetDemoButton() {
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    setMessage(null);
    try {
      const response = await fetch("/api/reception/reset-demo", { method: "POST" });
      const body = (await response.json()) as {
        ok: boolean;
        error?: { message?: string };
      };
      setMessage(body.ok ? "Demo data restored." : body.error?.message ?? "Reset failed.");
    } catch {
      setMessage("Reset failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button type="button" variant="secondary" onClick={onClick} disabled={pending}>
        {pending ? "Resetting…" : "Reset demo data"}
      </Button>
      {message ? (
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      ) : null}
    </div>
  );
}
