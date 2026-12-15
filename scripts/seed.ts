import { loadEnvFiles } from "./load-env";

loadEnvFiles(".env.local", ".env");

const missing = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"].filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`Missing environment variables: ${missing.join(", ")}`);
  process.exit(1);
}

const { restoreDemoDataset, seedDemoUsers } = await import("../lib/demo/reset");
await seedDemoUsers();
await restoreDemoDataset();
console.log("Demo users (Demo123!) and the three opening appointments are restored.");
