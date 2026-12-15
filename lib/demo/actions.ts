import { requireReception } from "../auth/session";
import { restoreDemoDataset } from "./reset";

export async function resetDemoData() {
  await requireReception();
  await restoreDemoDataset();
  return { restored: true };
}
