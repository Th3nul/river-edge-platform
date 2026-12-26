"use client";

import Image from "next/image";
import { ArrowRight, Eye, EyeOff, LogOut } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const messages: Record<string, string> = {
  denied: "We couldn't confirm access. Check your details or contact the property owner.",
  expired: "Your sign-in expired. Please start again.",
  offline: "Sign-in is unavailable. Check the administrator service and try again.",
  busy: "Please wait a minute before trying again.",
  invalid: "Check the details you entered.",
  retry: "We couldn't verify that code. Try a new code.",
};

async function send(action: string, fields = {}) {
  const response = await fetch("/session", {
    method: "POST", credentials: "same-origin", redirect: "error", cache: "no-store",
    headers: { "Content-Type": "application/json", "X-River-Action": "1" },
    body: JSON.stringify({ action, ...fields }),
  });
  return response.json() as Promise<{ state: string; qr?: string }>;
}

export function SessionNotice() {
  const [warning, setWarning] = useState("");
  useEffect(() => {
    let stopped = false;
    let running = false;
    let activity = false;
    let timer = 0;
    let deadline = 0;
    const interact = (event: Event) => {
      if (event.isTrusted && !document.hidden) activity = true;
    };
    const leave = () => {
      if (!stopped) window.location.replace("/sign-in?reason=session");
    };
    async function check() {
      if (running || stopped) return;
      running = true;
      const action = activity && !document.hidden ? "activity" : "check";
      activity = false;
      const start = performance.now();
      try {
        const response = await fetch("/session", {
          method: "POST", credentials: "same-origin", redirect: "error", cache: "no-store",
          headers: { "Content-Type": "application/json", "X-River-Action": "1" },
          signal: AbortSignal.timeout(18_000), body: JSON.stringify({ action }),
        });
        if (stopped) return;
        if (response.status === 401 || response.status === 403) { leave(); return; }
        if (!response.ok) throw new Error("Unavailable");
        const { state, remaining, absolute } = await response.json();
        if (stopped) return;
        if (state !== "active" || !Number.isFinite(remaining) || !Number.isFinite(absolute)) {
          leave();
          return;
        }
        window.clearTimeout(deadline);
        const left = remaining - (performance.now() - start);
        if (left <= 0) { leave(); return; }
        deadline = window.setTimeout(leave, left);
        setWarning(absolute <= 65_000 ? "Session ending soon. Save your work and sign in again." :
          left <= 65_000 ? "Session ending soon. Interact with the page to stay signed in." : "");
        timer = window.setTimeout(check, Math.min(30_000, Math.max(1000, left / 3)));
      } catch {
        if (!stopped) leave();
      } finally {
        running = false;
      }
    }
    const resume = () => {
      if (!document.hidden && !running) {
        window.clearTimeout(timer);
        void check();
      }
    };
    window.addEventListener("pointerdown", interact);
    window.addEventListener("keydown", interact);
    document.addEventListener("visibilitychange", resume);
    void check();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      window.clearTimeout(deadline);
      window.removeEventListener("pointerdown", interact);
      window.removeEventListener("keydown", interact);
      document.removeEventListener("visibilitychange", resume);
    };
  }, []);
  return <p role="status" className="text-sm text-secondary">{warning}</p>;
}

export function SignOut() {
  useEffect(() => {
    const check = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", check);
    return () => window.removeEventListener("pageshow", check);
  }, []);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  async function leave() {
    setWaiting(true);
    try {
      if ((await send("logout")).state === "out") {
        window.location.replace("/sign-in");
        return;
      }
    } catch { /* Show a retry without exposing provider errors. */ }
    setWaiting(false);
    setFailed(true);
  }
  return <Button onClick={leave} disabled={waiting} variant="outline">
    <LogOut size={16} aria-hidden />{failed ? "Retry sign out" : "Sign out"}
  </Button>;
}

export function AccessForm({ ready }: { ready: boolean }) {
  const [step, setStep] = useState<"login" | "setup" | "challenge">("login");
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("reason") === "session") {
      const timer = window.setTimeout(() => setMessage("Session ended or access could not be verified. Sign in again."), 0);
      return () => window.clearTimeout(timer);
    }
  }, []);
  const [qr, setQr] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const lock = useRef(false);
  useEffect(() => {
    if (step !== "login") heading.current?.focus();
  }, [step]);
  useEffect(() => {
    if (step === "login") return;
    const timer = window.setTimeout(() => {
      setQr(""); setStep("login"); setMessage(messages.expired);
    }, 300_000);
    return () => window.clearTimeout(timer);
  }, [step]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || lock.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const action = step === "login" ? "login" : step === "setup" ? "enroll" : "verify";
    form.reset();
    lock.current = true;
    setBusy(true);
    setShown(false);
    setMessage("");
    try {
      const { state, qr: image } = await send(action, Object.fromEntries(values));
      if (state === "active") {
        setQr("");
        window.location.replace("/");
        return;
      }
      if (state === "challenge" || state === "setup") {
        setQr(image ?? "");
        setStep(state);
      } else {
        if (state !== "retry") { setQr(""); setStep("login"); }
        setMessage(messages[state] ?? messages.offline);
      }
    } catch {
      setQr(""); setStep("login"); setMessage(messages.offline);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-[23rem]">
      <p className="text-xs font-semibold tracking-[.15em] text-active uppercase">Administration</p>
      <h1 ref={heading} tabIndex={-1} className="mt-3 text-3xl font-semibold tracking-tight text-primary">
        {step === "login" ? "Sign in" : step === "setup" ? "Set up your authenticator" : "Verify your identity"}
      </h1>
      <p className="mt-3 text-sm leading-6 text-secondary">
        {step === "login" ? "Enter your email and password to continue." :
          step === "setup" ? "Have your authenticator app ready. On the next screen, scan the QR code to add River Edge." :
          qr ? "Scan this code with your authenticator app, then enter the six digits it displays." :
            "Enter the six-digit code from your authenticator app."}
      </p>
      {qr && <Image unoptimized width={212} height={212} src={qr}
        alt="Private River Edge authenticator setup code" className="mx-auto mt-4 bg-white p-2" />}
      <form onSubmit={submit} method="post" action="/session" className="mt-7 grid gap-5" aria-busy={busy}>
        {step === "login" && <>
          <Input id="email" name="email" label="Email address" type="email"
            autoComplete="username" className="min-h-12" maxLength={254} required disabled={busy || !ready} />
          <div className="relative">
            <Input id="password" name="password" label="Password" type={shown ? "text" : "password"}
              autoComplete="current-password" required maxLength={512} className="min-h-12 pr-14" disabled={busy || !ready} />
            <IconButton className="absolute right-0.5 bottom-0.5 bg-transparent! disabled:bg-transparent! enabled:hover:bg-soft!" disabled={busy || !ready}
              label={shown ? "Hide password" : "Show password"} icon={shown ? EyeOff : Eye}
              onClick={() => setShown(!shown)} />
          </div>
        </>}
        {step === "challenge" && <Input id="code" name="code" label="Authenticator code" required
          type="text" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code"
          disabled={busy} className="numeric tracking-[.3em]" />}
        {!ready && <p className="text-sm leading-6 text-secondary">Sign-in is unavailable in this environment.</p>}
        {message && <p role="alert" className="text-sm text-error">{message}</p>}
        <Button type="submit" disabled={busy || !ready}>
          {busy ? "Please wait..." : step === "setup" ? "Show setup code" : step === "login" ? "Continue" : "Verify code"}
          <ArrowRight size={17} aria-hidden />
        </Button>
        {step !== "login" && <Button variant="ghost" disabled={busy} onClick={async () => {
          setQr(""); setBusy(true);
          try { await send("logout"); } catch { /* The pending handle expires automatically. */ }
          window.location.replace("/sign-in");
        }}>Cancel sign-in</Button>}
      </form>
    </div>
  );
}
