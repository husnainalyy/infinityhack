import { toErrorResponse } from "./errors";

export function jsonOk<T>(data: T, status = 200): Response {
  return Response.json({ ok: true, data }, { status });
}

export async function handle(work: () => Promise<unknown>): Promise<Response> {
  try {
    return jsonOk(await work());
  } catch (error) {
    return toErrorResponse(error);
  }
}
