import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const metadata: Metadata = { title: "AI assistant" };

export default function AssistantPage() {
  return (
    <>
      <PageHeader
        title="AI assistant"
        description="Tell the receptionist who you want to see. A visit is saved only after you confirm."
      />
      <section className="flex min-h-[420px] flex-col rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-medium">Conversation</p>
          <Badge tone="neutral">Waiting</Badge>
        </div>
        <div className="flex flex-1 items-center justify-center px-6 py-16 text-center">
          <p className="max-w-md text-sm leading-6 text-muted-foreground">
            Messages, confirmation cards, and alternative times will appear in this thread.
          </p>
        </div>
        <form className="flex gap-2 border-t border-border p-4">
          <label className="sr-only" htmlFor="message">
            Message
          </label>
          <Input id="message" name="message" placeholder="Book me with the dentist on Wednesday at 4" disabled />
          <Button type="button" disabled>
            Send
          </Button>
        </form>
      </section>
    </>
  );
}
