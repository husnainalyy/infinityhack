import type { Metadata } from "next";
import { EmptyState, PageHeader } from "@/components/layout/page";

export const metadata: Metadata = { title: "My appointments" };

export default function AppointmentsPage() {
  return (
    <>
      <PageHeader
        title="My appointments"
        description="Doctor, specialty, time, status, reason, and how the visit was booked."
      />
      <EmptyState
        title="No appointments"
        description="Hira starts here. Other patients will see only their own visits."
      />
    </>
  );
}
