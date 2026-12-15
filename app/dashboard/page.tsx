import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHeader, StatCard } from "@/components/layout/page";
import { buttonVariants } from "@/components/ui/button";
import { CLINIC } from "@/lib/clinic/calendar";

export const metadata: Metadata = { title: "Dashboard" };

export default function PatientDashboardPage() {
  return (
    <>
      <PageHeader
        eyebrow={CLINIC.name}
        title="Welcome"
        description="Your next visit, upcoming appointments, and a direct way to talk to the receptionist."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Next appointment" value="—" hint="Shown after your appointments load" />
        <StatCard label="Upcoming" value="—" />
        <StatCard label="Status" value="—" />
      </div>
      <div className="mt-8">
        <EmptyState
          title="No upcoming appointment yet"
          description="When the clinic database is connected, your next booked visit will appear here."
        />
      </div>
      <Link href="/dashboard/assistant" className={`${buttonVariants()} mt-6`}>
        Book with the assistant
      </Link>
    </>
  );
}
