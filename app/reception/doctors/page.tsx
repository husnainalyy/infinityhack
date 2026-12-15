import type { Metadata } from "next";
import { EmptyState, PageHeader } from "@/components/layout/page";

export const metadata: Metadata = { title: "Doctors" };

const columns = ["Doctor", "Specialty", "Working days", "Start", "End", "Duration", "Status"];

export default function DoctorsPage() {
  return (
    <>
      <PageHeader
        title="Doctors"
        description="Working days and hours for the clinic. Schedules stay on the seeded roster for the demo."
      />
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-border text-muted-foreground">
            <tr>
              {columns.map((column) => (
                <th key={column} className="px-4 py-3 font-medium">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={columns.length} className="px-4 py-8">
                <EmptyState
                  title="Schedules are not loaded"
                  description="Doctor hours are read from PostgreSQL, not from the page."
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
