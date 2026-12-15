import { AppShell } from "@/components/layout/app-shell";
import { receptionNav } from "@/lib/navigation";

export default function ReceptionLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell area="Reception" items={receptionNav}>
      {children}
    </AppShell>
  );
}
