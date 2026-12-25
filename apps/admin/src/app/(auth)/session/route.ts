import { enrollmentImage } from "@/features/access/enrollment-image";
import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { allowedPost, parseAction } from "@/features/access/policy";
import { allowLogin, configured, cookieName, newClient, permitted, save, take } from "@/features/access/server";

type State = "setup" | "challenge" | "active" | "denied" | "expired" | "invalid" | "retry" | "offline" | "busy" | "out";
function reply(state: State, status = 200, qr?: string) {
  return NextResponse.json({ state, qr }, { status, headers: {
    "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
  } });
}

function issue(session: Parameters<typeof save>[0], qr?: string, retry = false) {
  const response = reply(retry ? "retry" : session.phase, 200, qr);
  response.cookies.set(cookieName, save(session), {
    httpOnly: true, sameSite: "strict", path: "/", secure: false,
    maxAge: Math.max(1, Math.floor((session.expires - Date.now()) / 1000)),
  });
  return response;
}

async function end(client?: SupabaseClient) {
  if (client) {
    try { await client.auth.signOut({ scope: "local" }); } catch { /* Local handle already removed. */ }
  }
}

export async function POST(request: NextRequest) {
  if (!allowedPost(request.headers)) return reply("denied", 403);
  const length = Number(request.headers.get("content-length"));
  if (!Number.isSafeInteger(length) || length < 1 || length > 8192) return reply("invalid", 400);
  const input = parseAction(await request.json().catch(() => null));
  if (!input) return reply("invalid", 400);
  const id = request.cookies.get(cookieName)?.value ?? "";
  if (input.action === "logout") {
    await end(take(id)?.client);
    const response = reply("out");
    response.cookies.delete(cookieName);
    return response;
  }
  if (!configured()) return reply("offline", 503);
  let client: SupabaseClient | undefined;
  try {
    if (input.action === "login") {
      if (!allowLogin()) return reply("busy", 429);
      await end(take(id)?.client);
      client = newClient();
      const { data, error } = await client.auth.signInWithPassword({
        email: input.email, password: input.password,
      });
      const token = data.session?.access_token;
      if (error || !token || !(await permitted(token, "eligibility"))) {
        await end(client);
        return reply("denied", 403);
      }
      const factors = await client.auth.mfa.listFactors();
      if (factors.error) throw new Error("Unavailable");
      const verified = factors.data.all.filter(item => item.status === "verified");
      const totp = verified.find(item => item.factor_type === "totp");
      if (verified.length && !totp) {
        await end(client);
        return reply("denied", 403);
      }
      return issue({ client, token, phase: totp ? "challenge" : "setup",
        ...(totp ? { factor: totp.id } : {}), expires: Date.now() + 300_000, attempts: 0 });
    }

    // Consume before awaiting the provider. A pending handle may only be used once.
    const pending = take(id);
    if (!pending || pending.phase === "active") return reply("expired", 401);
    client = pending.client;
    if (!await permitted(pending.token, "eligibility")) {
      await end(client);
      return reply("denied", 403);
    }
    if (input.action === "enroll" && pending.phase === "setup") {
      const { data, error } = await client.auth.mfa.enroll({
        factorType: "totp", issuer: "River Edge Bungalow",
      });
      if (error || !data?.totp?.qr_code?.startsWith("data:image/svg+xml")) throw new Error("Setup unavailable");
      return issue({ ...pending, phase: "challenge", factor: data.id }, enrollmentImage(data.totp.qr_code));
    }
    if (input.action !== "verify" || pending.phase !== "challenge" || !pending.factor) {
      await end(client);
      return reply("expired", 401);
    }
    const { data, error } = await client.auth.mfa.challengeAndVerify({
      factorId: pending.factor, code: input.code,
    });
    if (error || !data?.access_token) {
      if (++pending.attempts < 5) return issue(pending, undefined, true);
      await end(client);
      return reply("expired", 401);
    }
    if (pending.expires <= Date.now() || !await permitted(data.access_token, "me")) {
      await end(client);
      return reply("denied", 403);
    }
    if (!Number.isFinite(data.expires_in) || data.expires_in <= 0) throw new Error("Expiry unavailable");
    return issue({ client, token: data.access_token, phase: "active", attempts: 0,
      expires: Date.now() + Math.min(900, data.expires_in) * 1000 });
  } catch {
    await end(client);
    return reply("offline", 503);
  }
}
