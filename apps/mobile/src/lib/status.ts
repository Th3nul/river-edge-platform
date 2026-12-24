import { checkStatus } from "@river-edge/api-client";
import { environment } from "../config/environment";

/** Diagnostic only. No credentials, startup requests, queue changes or automatic replay. */
export async function checkMobileStatus(signal?: AbortSignal, transport: typeof fetch = fetch) {
  const origin = environment.apiOrigin;
  if (!origin) return null;
  return checkStatus({ origin, fetch: transport, signal, timeoutMs: 5000 });
}
