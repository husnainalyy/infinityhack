import Link from "next/link";
import { clinicDateLabel, CLINIC } from "@/lib/clinic/calendar";
import { SideNav, type NavItem } from "./side-nav";

export function AppShell({
  area,
  items,
  children,
}: {
  area: string;
  items: NavItem[];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-full md:grid md:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="border-b border-border bg-card md:min-h-full md:border-r md:border-b-0">
        <div className="px-4 pt-4 md:px-5 md:pt-6">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            {CLINIC.productName}
          </Link>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{area}</p>
        </div>
        <SideNav items={items} />
      </aside>
      <div className="min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 md:px-8">
          <p className="text-sm font-medium">{clinicDateLabel()}</p>
          <Link href="/login" className="text-sm font-semibold text-primary">
            Sign in
          </Link>
        </header>
        <main className="px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
