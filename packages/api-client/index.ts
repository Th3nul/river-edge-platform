import type { ApiFailure } from "@river-edge/types";

export type Result<T> =
  | { ok: true; status: number; data: T | undefined }
  | { ok: false; error: ApiFailure };

type Json = string | number | boolean | null | readonly Json[] | { readonly [key: string]: Json };

export interface ClientOptions {
  origin: string;
  version: `v${number}`;
  /** Supply a Fetch implementation that enforces redirect: error and credentials: omit. */
  fetch: typeof fetch;
  timeoutMs?: number;
  bearer?: (signal: AbortSignal) => Promise<string>;
}

export type RequestOptions<T> = {
  path: string;
  query?: Readonly<Record<string, string>>;
  signal?: AbortSignal;
  timeoutMs?: number;
  decode: (value: unknown) => T;
} & ({ method?: "GET"; body?: never } | { method: "POST" | "PUT" | "DELETE" | "PATCH"; body?: Json });

function fail(error: ApiFailure): Result<never> {
  return { ok: false, error };
}

function timeoutValid(ms: number) {
  return Number.isInteger(ms) && ms > 0 && ms <= 2147483647;
}

function apiRoot(origin: string, version: string) {
  if (!/^https?:\/\/[^\s\\/@?#]+\/?$/i.test(origin) || !/^v[1-9]\d*$/.test(version)) {
    throw new Error("Invalid API configuration");
  }
  let url: URL;
  try { url = new URL(origin); }
  catch { throw new Error("Invalid API configuration"); }
  if (url.protocol !== "https:" && !["localhost", "127.0.0.1", "[::1]", "10.0.2.2"].includes(url.hostname)) {
    throw new Error("Insecure API origin");
  }
  return url.origin + "/api/" + version + "/";
}

async function read<T>(response: Response, decode: RequestOptions<T>["decode"]): Promise<Result<T>> {
  const { status } = response;
  if (response.redirected || (status >= 300 && status < 400)) return fail({ kind: "redirect", status });
  if (status === 204 || status === 205) return { ok: true, status, data: undefined };
  const success = status >= 200 && status < 300;
  if (!success && status !== 400 && status !== 422) return fail({ kind: "http", status });

  const invalid = fail({ kind: success ? "invalid-response" : "http", status });
  const mime = response.headers.get("content-type")?.split(";")[0].trim();
  if (!mime || !/^application\/(?:[\w.-]+\+)?json$/i.test(mime)) return invalid;
  let value: unknown;
  try { value = await response.json(); }
  catch { return invalid; }

  if (status === 400 || status === 422) {
    // Count only. Server messages, field values and exception details stay private.
    const errors = value && typeof value === "object" && "errors" in value ? value.errors : undefined;
    return Array.isArray(errors) && errors.length
      ? fail({ kind: "validation", status, issueCount: errors.length }) : invalid;
  }
  try { return { ok: true, status, data: decode(value) }; }
  catch { return invalid; }
}

export function createClient({ origin, version, fetch: transport, timeoutMs = 15000, bearer }: ClientOptions) {
  const root = apiRoot(origin, version);
  if (!timeoutValid(timeoutMs) || (bearer && !root.startsWith("https://"))) {
    throw new Error("Invalid API configuration");
  }

  async function request<T>(options: RequestOptions<T>): Promise<Result<T>> {
    const { path, query, signal, decode, method = "GET", body } = options;
    const ms = options.timeoutMs ?? timeoutMs;
    if (!timeoutValid(ms) || typeof path !== "string" ||
        !path.split("/").every(part => /^[a-zA-Z0-9_-]+$/.test(part)) ||
        !["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method) ||
        (method === "GET" && body !== undefined)) return fail({ kind: "invalid-request" });
    if (signal?.aborted) return fail({ kind: "cancelled" });

    const controller = new AbortController();
    let stop!: (result: Result<never>) => void;
    const interrupted = new Promise<Result<never>>(resolve => { stop = resolve; });
    function abort(kind: "timeout" | "cancelled") {
      stop(fail({ kind }));
      controller.abort();
    }
    const cancel = () => abort("cancelled");
    signal?.addEventListener("abort", cancel, { once: true });
    const timer = setTimeout(() => abort("timeout"), ms);

    async function send(): Promise<Result<T>> {
      const headers: Record<string, string> = { Accept: "application/json" };
      let encoded: string | undefined;
      let url: string;
      try {
        const params = new URLSearchParams(query).toString();
        url = root + path + (params ? "?" + params : "");
        if (body !== undefined) {
          encoded = JSON.stringify(body);
          if (encoded === undefined) return fail({ kind: "invalid-request" });
          headers["Content-Type"] = "application/json";
        }
      } catch { return fail({ kind: "invalid-request" }); }

      if (bearer) {
        try {
          const token = await bearer(controller.signal);
          if (typeof token !== "string" || !/^[A-Za-z0-9._~+/-]+=*$/.test(token)) return fail({ kind: "credentials" });
          headers.Authorization = "Bearer " + token;
        } catch { return fail({ kind: "credentials" }); }
      }
      if (controller.signal.aborted) return fail({ kind: "cancelled" });
      try {
        const response = await transport(url, {
          method, headers, body: encoded, signal: controller.signal,
          credentials: "omit", redirect: "error", cache: "no-store", referrerPolicy: "no-referrer",
        });
        return await read(response, decode);
      } catch { return fail({ kind: "network" }); }
    }

    try { return await Promise.race([interrupted, send()]); }
    finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", cancel);
    }
  }
  return { request };
}
