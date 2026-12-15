import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import postgres from "postgres";
import { loadEnvFiles } from "./load-env";

/**
 * Applies supabase/migrations/*.sql that have not run yet (tracked in
 * public._shifacare_migrations), then seeds demo users and appointments.
 * Usage: npm run db:setup   (needs SUPABASE_DB_URL + Supabase keys in .env.local)
 */
loadEnvFiles(".env.local", ".env");

const dbUrl = process.env.SUPABASE_DB_URL;
if (!dbUrl) {
  console.error("SUPABASE_DB_URL is missing. Copy it from Supabase → Project Settings → Database → Connection string (URI).");
  process.exit(1);
}

const sql = postgres(dbUrl, { ssl: "require", max: 1, prepare: false, onnotice: () => {} });
try {
  await sql`create table if not exists public._shifacare_migrations (name text primary key, applied_at timestamptz not null default now())`;
  const applied = new Set((await sql`select name from public._shifacare_migrations`).map((r) => r.name as string));
  const dir = resolve(process.cwd(), "supabase/migrations");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    if (applied.has(file)) {
      console.log(`✓ ${file} (already applied)`);
      continue;
    }
    console.log(`→ applying ${file}`);
    await sql.begin(async (tx) => {
      await tx.unsafe(readFileSync(resolve(dir, file), "utf8"));
      await tx`insert into public._shifacare_migrations (name) values (${file})`;
    });
    console.log(`✓ ${file}`);
  }
  await sql`revoke all on public._shifacare_migrations from anon, authenticated`;
} finally {
  await sql.end();
}

const { restoreDemoDataset, seedDemoUsers } = await import("../lib/demo/reset");
await seedDemoUsers();
await restoreDemoDataset();
console.log("✓ Demo users and the three opening appointments are seeded. Password: Demo123!");
