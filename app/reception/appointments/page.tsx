import type { Metadata } from "next";
import { EmptyState, PageHeader } from "@/components/layout/page";
import { Input } from "@/components/ui/input";

export const metadata: Metadata = { title: "Clinic appointments" };

const filters = ["Doctor", "Date", "Status", "Patient", "Channel"];
const columns = [
  "Patient",
  "Doctor",
  "Specialty",
  "Date",
  "Time",
  "Status",
  "Channel",
  "Created",
  "Actions",
];

export default function ReceptionAppointmentsPage() {
  return (
    <>
      <PageHeader
        title="Appointments"
        description="Search the clinic book by doctor, date, status, patient, or channel."
      />
      <div className="mb-4 grid gap-3 md:grid-cols-5">
        {filters.map((filter) => (
          <label key={filter} className="text-sm font-medium">
            {filter}
            <Input className="mt-1.5" disabled placeholder={filter} aria-label={filter} />
          </label>
        ))}
      </div>
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[760px] text-left text-sm">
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
                  title="No appointments loaded"
                  description="The table fills from the shared appointment service."
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
