import { AppShell } from "@/components/layout/app-shell";
import { patientNav } from "@/lib/navigation";

export default function PatientLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell area="Patient" items={patientNav}>
      {children}
    </AppShell>
  );
}
