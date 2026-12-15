import type { Metadata } from "next";
import { PageHeader, StatCard, EmptyState } from "@/components/layout/page";
import { ResetDemoButton } from "@/components/reception/reset-demo-button";

export const metadata: Metadata = { title: "Reception" };

const stats = [
  "Total appointments",
  "Today",
  "Upcoming",
  "Cancelled",
  "Patients",
  "Doctors",
];

export default function ReceptionPage() {
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <PageHeader
          eyebrow="ShifaCare Family Clinic"
          title="Reception"
          description="Every visit, recent changes, and the control that restores the demo clinic."
        />
        <ResetDemoButton />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((label) => (
          <StatCard key={label} label={label} value="—" hint="Loads from the clinic database" />
        ))}
      </div>
      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        <EmptyState title="Recent changes" description="Appointment history will list here." />
        <EmptyState title="Recent conversations" description="Chat summaries will list here." />
        <EmptyState title="Recent calls" description="Voice call summaries will list here." />
      </div>
    </>
  );
}
