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
