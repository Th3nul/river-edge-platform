import "server-only";
import { checkStatus } from "@river-edge/api-client";
import { environment } from "@/config/environment";

/** Call only from an explicit server-side diagnostic, never during static rendering. */
export async function checkAdminStatus(signal?: AbortSignal, transport: typeof fetch = fetch) {
  const origin = environment.apiOrigin;
  if (!origin) return null;
  return checkStatus({ origin, fetch: transport, signal, timeoutMs: 5000 });
}
