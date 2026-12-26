import "server-only";
import { io } from "next/cache";
import { randomBytes } from "node:crypto";
import { clearTimeout, setTimeout } from "node:timers";
import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { environment } from "@/config/environment";

export const cookieName = "river-dev-admin";
export const provider = "https://sbkedjyccbgtcqvlonzy.supabase.co";
type Session = {
  client: SupabaseClient;
  token: string;
  phase: "setup" | "challenge" | "active";
  factor?: string;
  expires: number;
  attempts: number;
  subject: string;
  idleUntil?: number;
  tokenUntil?: number;
  renewal?: Promise<void>;
  timer?: ReturnType<typeof setTimeout>;
};

// Local single-process development only. Never serialize the provider client.
type Store = { sessions: Map<string, Session>; attempts: number[] };
const runtime = globalThis as typeof globalThis & { riverDevAuth?: Store };
const store: Store = runtime.riverDevAuth ??= { sessions: new Map<string, Session>(), attempts: [] as number[] };

export function configured() {
  return process.env.NODE_ENV === "development" &&
    environment.apiOrigin === "http://127.0.0.1:8082" &&
    /^sb_publishable_[\w-]{15,}$/.test(process.env.RIVER_DEV_PUBLISHABLE_KEY ?? "");
}

export function newClient() {
  const key = process.env.RIVER_DEV_PUBLISHABLE_KEY;
  if (!key || !configured()) throw new Error("Disconnected");
  return createClient(provider, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: {
      fetch: (input, options) => {
        const target = new URL(input instanceof Request ? input.url : input.toString());
        if (target.origin !== provider || !target.pathname.startsWith("/auth/v1/")) {
          throw new Error("Unexpected destination");
        }
        return fetch(input, { ...options, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(9000) });
      },
    },
  });
}

export async function permitted(token: string, check: "eligibility" | "me") {
  if (!configured() || !token) return false;
  const result = await fetch("http://127.0.0.1:8082/api/v1/admin/" + check, {
    headers: { Authorization: "Bearer " + token, Accept: "application/json" },
    redirect: "error", cache: "no-store", signal: AbortSignal.timeout(6000),
  });
  if (result.status !== 200) return false;
  const data = await result.json();
  return (check === "me" ? data?.authorized : data?.eligible) === true;
}

// Bounded by the process-wide eight-login window and five attempts per flow.
const windows = new Map<string, number[]>();
export function withinLimit(key: string, maximum: number) {
  const now = Date.now();
  for (const [name, times] of windows) {
    if (times.every(time => time <= now - 60_000)) windows.delete(name);
  }
  const recent = (windows.get(key) ?? []).filter(time => time > now - 60_000);
  if (recent.length >= maximum) return false;
  recent.push(now);
  windows.set(key, recent);
  return true;
}

export function allowLogin() {
  const now = Date.now();
  store.attempts = store.attempts.filter(time => time > now - 60_000);
  if (store.attempts.length >= 8) return false;
  store.attempts.push(now);
  return true;
}

const idleMs = 5 * 60_000;

export async function end(client?: SupabaseClient) {
  if (!client) return;
  try {
    const result = await client.auth.signOut({ scope: "local" });
    if (result?.error) console.warn("Provider sign-out unconfirmed");
  } catch {
    console.warn("Provider sign-out unavailable");
  }
}

function detach(id: string, session: Session) {
  if (session.timer) clearTimeout(session.timer);
  delete session.timer;
  store.sessions.delete(id);
}

function deadline(session: Session) {
  return Math.min(session.expires, session.idleUntil ?? session.expires,
    session.tokenUntil ?? session.expires);
}

function schedule(id: string, session: Session) {
  if (session.timer) clearTimeout(session.timer);
  session.timer = setTimeout(() => {
    if (store.sessions.get(id) !== session) return;
    if (lookup(id)) schedule(id, session);
  }, Math.max(1, deadline(session) - Date.now() + 1));
  session.timer.unref?.();
}

export function lookup(id: string) {
  const session = store.sessions.get(id);
  if (!session) return undefined;
  if (deadline(session) <= Date.now()) {
    detach(id, session);
    void end(session.client);
    return undefined;
  }
  return session;
}

export function take(id: string) {
  const session = lookup(id);
  if (session) detach(id, session);
  return session;
}

export function tokenDeadline(seconds: number, absolute?: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error("Invalid lifetime");
  const limit = Math.min(Date.now() + seconds * 1000, (absolute ?? Infinity) * 1000);
  if (!Number.isFinite(limit) || limit <= Date.now()) throw new Error("Expired credential");
  return limit;
}

async function renew(id: string, session: Session) {
  const { data, error } = await session.client.auth.refreshSession();
  const next = data.session;
  if (error || !next?.access_token || next.user.id !== session.subject ||
      lookup(id) !== session) throw new Error("Renewal denied");
  session.tokenUntil = tokenDeadline(next.expires_in, next.expires_at);
  session.token = next.access_token;
  schedule(id, session);
}

// Concurrent requests share only the refresh. Each still needs its own Spring decision.
export async function authorize(id: string, activity = false) {
  const session = lookup(id);
  if (session?.phase !== "active") return;
  try {
    if (!session.tokenUntil || !session.idleUntil) throw new Error("Invalid session");
    if (session.tokenUntil < session.expires && session.tokenUntil - Date.now() <= 60_000) {
      session.renewal ??= renew(id, session).finally(() => { delete session.renewal; });
      await session.renewal;
    }
    const token = session.token;
    if (lookup(id) !== session) return;
    if (!await permitted(token, "me")) throw new Error("Access denied");
    if (lookup(id) !== session || session.token !== token) return;
    if (activity) {
      session.idleUntil = Math.min(session.expires, Date.now() + idleMs);
      schedule(id, session);
    }
    return { remaining: deadline(session) - Date.now(),
      absolute: session.expires - Date.now() };
  } catch {
    if (store.sessions.get(id) === session) {
      detach(id, session);
      await end(session.client);
    }
    return;
  }
}

export function save(session: Session) {
  for (const id of store.sessions.keys()) lookup(id);
  if (store.sessions.size >= 32 || session.expires <= Date.now()) throw new Error("Session unavailable");
  const id = randomBytes(32).toString("hex");
  if (session.phase === "active") session.idleUntil = Math.min(session.expires, Date.now() + idleMs);
  store.sessions.set(id, session);
  schedule(id, session);
  return id;
}

export const requireAccess = cache(async function requireAccess() {
  await io();
  const id = (await cookies()).get(cookieName)?.value ?? "";
  if (await authorize(id)) return;
  redirect("/sign-in");
});
