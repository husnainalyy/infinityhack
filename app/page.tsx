import type { Metadata } from "next";
import { LandingView } from "@/components/landing/landing-view";

export const metadata: Metadata = {
  description:
    "ShifaCare Family Clinic in Islamabad. Patients book, reschedule, and cancel by chat or phone. One appointment record, written only after confirmation.",
};

export default function HomePage() {
  return <LandingView />;
}
