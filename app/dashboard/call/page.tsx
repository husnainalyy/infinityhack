import type { Metadata } from "next";
import { EmptyState, PageHeader } from "@/components/layout/page";

export const metadata: Metadata = { title: "Call assistant" };

export default function CallPage() {
  return (
    <>
      <PageHeader
        title="Call assistant"
        description="Phone bookings use the same doctors, hours, and confirmation rules as chat."
      />
      <EmptyState
        title="Voice service is not connected"
        description="When Vapi is configured, verified callers can book, move, and cancel visits from this clinic number."
      />
    </>
  );
}
