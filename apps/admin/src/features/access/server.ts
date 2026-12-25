import "server-only";
import { io } from "next/cache";
import { randomBytes } from "node:crypto";
import { setTimeout } from "node:timers";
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

export function allowLogin() {
  const now = Date.now();
  store.attempts = store.attempts.filter(time => time > now - 60_000);
  if (store.attempts.length >= 8) return false;
  store.attempts.push(now);
  return true;
}

export function lookup(id: string) {
  const session = store.sessions.get(id);
  if (!session || session.expires <= Date.now()) {
    store.sessions.delete(id);
    return undefined;
  }
  return session;
}

export function take(id: string) {
  const session = lookup(id);
  store.sessions.delete(id);
  return session;
}

export function save(session: Session) {
  for (const id of store.sessions.keys()) lookup(id);
  if (store.sessions.size >= 32 || session.expires <= Date.now()) throw new Error("Session unavailable");
  const id = randomBytes(32).toString("hex");
  store.sessions.set(id, session);
  const expiry = setTimeout(() => {
    store.sessions.delete(id);
  }, session.expires - Date.now() + 1);
  expiry.unref?.();
  return id;
}

export const requireAccess = cache(async function requireAccess() {
  await io();
  const id = (await cookies()).get(cookieName)?.value ?? "";
  const session = lookup(id);
  if (session?.phase === "active") {
    try {
      if (await permitted(session.token, "me") && lookup(id) === session) return;
    } catch { /* Unreachable services cannot authorize a workspace. */ }
    take(id);
  }
  redirect("/sign-in");
});
