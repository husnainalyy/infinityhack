import Link from "next/link";
import { WordCycle } from "@/components/landing/word-cycle";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  CLINIC,
  PROPOSAL_TTL_MINUTES,
  SLOT_DURATION_MINUTES,
  clinicDateLabel,
} from "@/lib/clinic/calendar";
import { DEMO_APPOINTMENTS, DEMO_USERS, DOCTORS } from "@/lib/demo/dataset";
import { cn } from "@/lib/utils";

const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const FACTS = [
  ["Place", CLINIC.location],
  ["Timezone", "Asia/Karachi"],
  ["Visit", `${SLOT_DURATION_MINUTES} minutes`],
  ["Closed", "Saturday and Sunday"],
] as const;

const RULES = [
  {
    title: "Confirm before anything is written",
    copy: `The assistant can name a free slot. The visit exists only after the patient confirms, and a proposal expires after ${PROPOSAL_TTL_MINUTES} minutes.`,
  },
  {
    title: "Chat and the phone share the book",
    copy: "Both channels read the same doctors, the same 30-minute slots, and the same confirmation step.",
  },
  {
    title: "Reception sees the change",
    copy: "The desk keeps every visit and its history. Demo reset restores the three opening appointments.",
  },
] as const;

export function LandingView() {
  const opening = DEMO_APPOINTMENTS[0];
  const openingDoctor = DOCTORS.find((doctor) => doctor.id === opening.doctorId);

  return (
    <div>
      <header className="sticky top-0 z-20 border-b border-border bg-background">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 md:px-8">
          <Link href="/" className="mr-auto">
            <span className="block text-lg font-semibold tracking-tight">{CLINIC.productName}</span>
            <span className="block text-sm text-muted-foreground">{CLINIC.name}</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <a href="#doctors" className="hover:text-foreground">
              Doctors
            </a>
            <a href="#confirm" className="hover:text-foreground">
              Confirmation
            </a>
            <a href="#desks" className="hover:text-foreground">
              Desks
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Sign in
            </Link>
            <Link href="/dashboard" className={buttonVariants({ size: "sm" })}>
              Patient desk
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 py-14 md:px-8 md:py-20">
          <div className="grid items-start gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-sm font-semibold text-primary">{clinicDateLabel()}</p>
              <h1 className="mt-4 max-w-xl font-display text-4xl font-medium leading-[1.08] tracking-tight text-foreground md:text-6xl">
                One receptionist for chat and the phone.
              </h1>
              <p className="mt-6 font-display text-3xl font-medium tracking-tight md:text-4xl">
                <span className="sr-only">Patients can book, reschedule, or cancel.</span>
                <span aria-hidden="true">
                  Patients can <WordCycle />
                </span>
              </p>
              <p className="mt-4 max-w-xl text-lg leading-8 text-muted-foreground">
                {CLINIC.name} checks the live book, in English or Roman Urdu, and waits for a yes
                before it writes the visit.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/dashboard" className={buttonVariants()}>
                  Open the patient desk
                </Link>
                <Link href="/reception" className={buttonVariants({ variant: "outline" })}>
                  Reception desk
                </Link>
              </div>
            </div>

            <Card className="lg:col-span-5">
              <CardHeader className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold">On the book</p>
                <Badge tone="booked">Booked</Badge>
              </CardHeader>
              <CardContent className="pt-4">
                <p className="font-display text-3xl font-medium tracking-tight">
                  {patientName(opening.patientEmail)}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {openingDoctor?.fullName} · {openingDoctor?.specialty}
                </p>
                <p className="mt-6 text-lg">{formatSlot(opening.start, opening.end)}</p>
                <p className="mt-1 text-sm text-muted-foreground">{opening.reason}</p>
                <p className="mt-6 border-t border-border pt-4 text-sm leading-6 text-muted-foreground">
                  One of the three opening visits. Hira Siddiqui has an empty book until she confirms
                  a time.
                </p>
              </CardContent>
            </Card>
          </div>

          <dl className="mt-14 grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
            {FACTS.map(([label, value]) => (
              <div key={label} className="bg-card px-4 py-4">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="mt-1 font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="doctors" className="scroll-mt-36 border-t border-border md:scroll-mt-24">
          <div className="mx-auto max-w-6xl px-4 py-16 md:px-8 md:py-24">
            <h2 className="max-w-xl font-display text-3xl font-medium tracking-tight md:text-5xl">
              Three doctors. The visits already on the book.
            </h2>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
              Weekday hours are fixed for the demo clinic. A request outside these hours does not
              become an appointment.
            </p>

            <div className="mt-10 overflow-hidden border border-border bg-card">
              <table className="hidden w-full text-left md:table">
                <thead className="text-sm text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="px-5 py-3 font-medium">Doctor</th>
                    <th className="px-5 py-3 font-medium">Hours</th>
                    <th className="px-5 py-3 font-medium">On the book</th>
                  </tr>
                </thead>
                <tbody>
                  {DOCTORS.map((doctor) => {
                    const visit = DEMO_APPOINTMENTS.find((item) => item.doctorId === doctor.id);
                    return (
                      <tr key={doctor.id} className="border-b border-border last:border-b-0">
                        <td className="px-5 py-5 align-top">
                          <p className="font-semibold">{doctor.fullName}</p>
                          <p className="mt-1 text-sm text-muted-foreground">{doctor.specialty}</p>
                        </td>
                        <td className="px-5 py-5 align-top text-sm">
                          {formatWorkingDays(doctor.workingDays)}
                          <span className="mt-1 block text-muted-foreground">
                            {doctor.startTime}–{doctor.endTime}
                          </span>
                        </td>
                        <td className="px-5 py-5 align-top text-sm">
                          {visit ? (
                            <>
                              <p>{patientName(visit.patientEmail)}</p>
                              <p className="mt-1 text-muted-foreground">
                                {formatSlot(visit.start, visit.end)}
                              </p>
                            </>
                          ) : (
                            <p className="text-muted-foreground">No opening visit</p>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <ul className="md:hidden">
                {DOCTORS.map((doctor) => {
                  const visit = DEMO_APPOINTMENTS.find((item) => item.doctorId === doctor.id);
                  return (
                    <li key={doctor.id} className="border-b border-border px-4 py-5 last:border-b-0">
                      <p className="font-semibold">{doctor.fullName}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {doctor.specialty} · {formatWorkingDays(doctor.workingDays)} · {doctor.startTime}–
                        {doctor.endTime}
                      </p>
                      <p className="mt-3 text-sm">
                        {visit
                          ? `${patientName(visit.patientEmail)} · ${formatSlot(visit.start, visit.end)}`
                          : "No opening visit"}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>

        <section id="confirm" className="scroll-mt-36 bg-foreground text-background md:scroll-mt-24">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 md:px-8 md:py-24 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="max-w-lg font-display text-3xl font-medium tracking-tight md:text-5xl">
                Nothing is booked until the patient says yes.
              </h2>
              <ol className="mt-10 space-y-8">
                <li>
                  <p className="text-sm font-semibold text-accent">Bilal Hassan</p>
                  <p className="mt-2 text-lg leading-8">Can I see Dr. Nadia on Thursday morning?</p>
                </li>
                <li>
                  <p className="text-sm font-semibold text-accent">ShifaCare</p>
                  <p className="mt-2 text-lg leading-8">
                    Thursday 17 December, 11:00–11:30 is free with Dr. Nadia Rehman. Nothing is
                    booked until you confirm.
                  </p>
                </li>
                <li>
                  <p className="text-sm font-semibold text-accent">Bilal Hassan</p>
                  <p className="mt-2 text-lg leading-8">Yes. Book it.</p>
                </li>
                <li>
                  <p className="text-sm font-semibold text-accent">ShifaCare</p>
                  <p className="mt-2 text-lg leading-8">
                    The clinic server wrote the visit. Reception can see the same record.
                  </p>
                </li>
              </ol>
            </div>
            <div className="lg:col-span-5 lg:border-l lg:border-white/20 lg:pl-10">
              <ol className="space-y-10">
                {RULES.map((rule, index) => (
                  <li key={rule.title}>
                    <p className="font-display text-4xl font-medium text-accent">
                      {String(index + 1).padStart(2, "0")}
                    </p>
                    <h3 className="mt-3 text-xl font-semibold">{rule.title}</h3>
                    <p className="mt-2 text-sm leading-6">{rule.copy}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="desks" className="scroll-mt-36 md:scroll-mt-24">
          <div className="mx-auto grid max-w-6xl lg:grid-cols-12">
            <div className="border-b border-border px-4 py-16 md:px-8 md:py-24 lg:col-span-7 lg:border-r lg:border-b-0">
              <p className="text-sm font-semibold text-primary">Patients</p>
              <h2 className="mt-4 max-w-md font-display text-3xl font-medium tracking-tight md:text-5xl">
                Your visits, asked for in conversation.
              </h2>
              <p className="mt-4 max-w-md text-lg leading-8 text-muted-foreground">
                The assistant can book, move, or cancel. Hira Siddiqui starts with an empty list.
                It stays empty until a time is confirmed.
              </p>
              <Link href="/dashboard" className={cn(buttonVariants(), "mt-8")}>
                Open the patient desk
              </Link>
            </div>
            <div className="bg-primary px-4 py-16 text-primary-foreground md:px-8 md:py-24 lg:col-span-5">
              <p className="text-sm font-semibold">Reception</p>
              <h2 className="mt-4 font-display text-3xl font-medium tracking-tight md:text-4xl">
                The book, the history, and demo reset.
              </h2>
              <p className="mt-4 text-lg leading-8">
                Every channel lands in one list. Reset puts Bilal, Usama, and Rabia back on the
                opening three visits.
              </p>
              <Link
                href="/reception"
                className={cn(buttonVariants({ variant: "secondary" }), "mt-8 bg-white text-foreground hover:bg-accent")}
              >
                Open reception
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between md:px-8">
          <p>
            {CLINIC.name} · {CLINIC.location}
          </p>
          <nav className="flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href="/dashboard" className="hover:text-foreground">
              Patient desk
            </Link>
            <Link href="/reception" className="hover:text-foreground">
              Reception
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function patientName(email: string) {
  return DEMO_USERS.find((user) => user.email === email)?.fullName ?? email;
}

function formatWorkingDays(days: number[]) {
  const sorted = [...days].sort((a, b) => a - b);
  const consecutive = sorted.every((day, index) => index === 0 || day === sorted[index - 1] + 1);
  if (consecutive && sorted.length > 1) {
    return `${SHORT_DAYS[sorted[0]]}–${SHORT_DAYS[sorted[sorted.length - 1]]}`;
  }
  return sorted.map((day) => SHORT_DAYS[day]).join(", ");
}

function formatSlot(start: string, end: string) {
  const day = start.slice(0, 10);
  const label = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${day}T12:00:00Z`));
  return `${label} · ${start.slice(11, 16)}–${end.slice(11, 16)}`;
}
