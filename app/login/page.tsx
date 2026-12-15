import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { DEMO_PASSWORD, DEMO_USERS } from "@/lib/demo/dataset";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="mx-auto grid min-h-full max-w-5xl items-start gap-8 px-4 py-12 md:grid-cols-2 md:px-8">
      <section>
        <Link href="/" className="text-sm font-semibold text-primary">
          ShifaCare AI
        </Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Patients go to their dashboard. Reception goes to the clinic desk.
        </p>
        <div className="mt-8 rounded-xl border border-border bg-card p-6">
          <LoginForm />
        </div>
      </section>
      <section className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Demo accounts</h2>
        <p className="mt-1 text-sm text-muted-foreground">Password for every account: {DEMO_PASSWORD}</p>
        <table className="mt-4 w-full text-left text-sm">
          <thead className="text-muted-foreground">
            <tr>
              <th className="py-2 font-medium">Name</th>
              <th className="py-2 font-medium">Email</th>
              <th className="py-2 font-medium">Role</th>
            </tr>
          </thead>
          <tbody>
            {DEMO_USERS.map((user) => (
              <tr key={user.email} className="border-t border-border">
                <td className="py-2">{user.fullName}</td>
                <td className="py-2">{user.email}</td>
                <td className="py-2 capitalize">{user.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
