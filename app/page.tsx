import Link from "next/link";
import { CLINIC, clinicDateLabel } from "@/lib/clinic/calendar";
import { buttonVariants } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="min-h-full">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 md:px-8">
          <div>
            <p className="text-lg font-semibold tracking-tight">{CLINIC.productName}</p>
            <p className="text-sm text-muted-foreground">{CLINIC.name}</p>
          </div>
          <Link href="/login" className={buttonVariants()}>
            Sign in
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-12 md:px-8 md:py-16">
        <p className="text-sm font-semibold text-primary">{clinicDateLabel()}</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight md:text-5xl">
          One receptionist for chat and phone appointments.
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
          {CLINIC.name} in {CLINIC.location}. Patients book, reschedule, and cancel in conversation.
          The clinic keeps one appointment record.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/dashboard" className={buttonVariants()}>
            Patient dashboard
          </Link>
          <Link href="/reception" className={buttonVariants({ variant: "outline" })}>
            Reception desk
          </Link>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            ["Chat", "Ask for a doctor, a day, or a change. Nothing is booked until you confirm."],
            ["Phone", "The voice receptionist uses the same schedules and the same confirmation step."],
            ["Reception", "See every appointment, the change history, and restore the demo clinic."],
          ].map(([title, copy]) => (
            <article key={title} className="rounded-xl border border-border bg-card p-5">
              <h2 className="text-lg font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{copy}</p>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
