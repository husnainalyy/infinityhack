import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page";

export const metadata: Metadata = { title: "Profile" };

const fields = ["Full name", "Email", "Phone", "Role"];

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Profile" description="Your clinic record. Role changes are not available here." />
      <dl className="max-w-xl divide-y divide-border rounded-xl border border-border bg-card">
        {fields.map((field) => (
          <div key={field} className="grid gap-1 px-5 py-4 sm:grid-cols-[160px_1fr]">
            <dt className="text-sm text-muted-foreground">{field}</dt>
            <dd className="text-sm font-medium">Available after sign-in</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
