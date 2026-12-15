export const patientNav = [
  { href: "/dashboard/assistant", label: "Talk to Doccy" },
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/appointments", label: "My Appointments" },
  { href: "/dashboard/call", label: "Call Doccy" },
  { href: "/dashboard/profile", label: "Profile" },
];

export const receptionNav = [
  { href: "/reception", label: "Dashboard" },
  { href: "/reception/appointments", label: "Appointments" },
  { href: "/reception/doctors", label: "Doctors" },
];

export const doctorNav = [{ href: "/doctor", label: "My schedule" }];

export function homeForRole(role: string | null | undefined): string {
  if (role === "reception") return "/reception";
  if (role === "doctor") return "/doctor";
  return "/dashboard/assistant";
}
