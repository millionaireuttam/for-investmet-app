"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Lock, Mail, MailCheck, Phone } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { firebaseConfigured } from "@/lib/firebase";
import { Button, Card, Input, Label, Segmented } from "@/components/ui";
import { LogoMark } from "@/components/layout/logo";

type Mode = "login" | "signup";

/**
 * Mobile number (SMS OTP) login is built but hidden: Firebase only sends SMS on
 * the paid Blaze plan. Upgrade the Firebase project, then set this to true.
 */
const PHONE_LOGIN_ENABLED = false;

function safeNext(next: string | null) {
  // Only allow in-app paths to avoid open redirects.
  return next && next.startsWith("/") && !next.startsWith("//")
    ? next
    : "/portfolio";
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const {
    user,
    ready,
    signIn,
    signUp,
    signInWithGoogle,
    sendPhoneCode,
    confirmPhoneCode,
  } = useAuth();
  const [mode, setMode] = useState<Mode>(
    params.get("mode") === "signup" ? "signup" : "login",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [method, setMethod] = useState<"email" | "phone">("email");
  const [phone, setPhone] = useState("+91 ");
  const [code, setCode] = useState("");
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    if (ready && user) router.replace(next);
  }, [ready, user, next, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const em = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(em))
      return setError("Enter a valid email address.");
    if (password.length < 6)
      return setError("Password must be at least 6 characters.");
    setBusy(true);
    if (mode === "login") {
      const { error } = await signIn(em, password);
      if (error) setError(error);
    } else {
      const { error, needsConfirmation } = await signUp(em, password);
      if (error) setError(error);
      else if (needsConfirmation) setSentTo(em);
    }
    setBusy(false);
  };

  const google = async () => {
    setError(null);
    setGoogleBusy(true);
    const { error } = await signInWithGoogle();
    if (error) setError(error);
    setGoogleBusy(false);
  };

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    const num = phone.replace(/[\s-]/g, "");
    if (!/^\+\d{8,15}$/.test(num))
      return setError(
        "Enter your mobile number with country code, e.g. +91 98765 43210.",
      );
    setBusy(true);
    const { error } = await sendPhoneCode(num, "phone-send");
    if (error) setError(error);
    else setCodeSentTo(num);
    setBusy(false);
  };

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(code.trim()))
      return setError("Enter the 6-digit code from the SMS.");
    setBusy(true);
    const { error } = await confirmPhoneCode(code.trim());
    if (error) setError(error);
    setBusy(false);
  };

  if (sentTo)
    return (
      <div className="text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-up-soft text-up">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">
          Check your email
        </h1>
        <p className="mt-2 text-sm text-muted">
          We sent a confirmation link to{" "}
          <span className="font-semibold text-fg">{sentTo}</span>. Click it to
          activate your account, then log in.
        </p>
        <Button
          variant="outline"
          className="mt-6 w-full"
          onClick={() => {
            setSentTo(null);
            setMode("login");
            setPassword("");
          }}
        >
          Back to log in
        </Button>
      </div>
    );

  return (
    <>
      <div className="flex flex-col items-center text-center">
        <LogoMark className="h-10 w-10" />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {mode === "login"
            ? "Log in to see your saved portfolio."
            : "Sign up to save your portfolio securely in the cloud."}
        </p>
      </div>

      <Segmented<Mode>
        className="mt-6 grid w-full grid-cols-2"
        options={[
          { value: "login", label: "Log in" },
          { value: "signup", label: "Sign up" },
        ]}
        value={mode}
        onChange={(m) => {
          setMode(m);
          setError(null);
        }}
      />

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="mt-6 w-full"
        onClick={google}
        disabled={googleBusy || busy || !firebaseConfigured}
      >
        {googleBusy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <GoogleIcon />
        )}
        Continue with Google
      </Button>

      <div className="mt-5 flex items-center gap-3 text-[12px] text-muted">
        <span className="h-px flex-1 bg-border" />
        {method === "email" ? "or use email" : "or use your mobile number"}
        <span className="h-px flex-1 bg-border" />
      </div>

      {method === "phone" ? (
        codeSentTo ? (
          <form onSubmit={verifyCode} className="mt-5 space-y-4" noValidate>
            <p className="text-[13px] text-muted">
              Enter the 6-digit code we sent to{" "}
              <span className="font-semibold text-fg">{codeSentTo}</span>.
            </p>
            <Input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              className="text-center text-lg tracking-[0.4em]"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              autoFocus
            />
            {error && (
              <p className="rounded-xl bg-down-soft px-3 py-2 text-[13px] font-medium text-down">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Verify and continue
            </Button>
            <button
              type="button"
              className="w-full text-center text-[13px] font-semibold text-primary hover:underline"
              onClick={() => {
                setCodeSentTo(null);
                setCode("");
                setError(null);
              }}
            >
              Change number / resend code
            </button>
          </form>
        ) : (
          <form onSubmit={sendCode} className="mt-5 space-y-4" noValidate>
            <div>
              <Label htmlFor="phone">Mobile number</Label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+91 98765 43210"
                  className="pl-10"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
            {error && (
              <p className="rounded-xl bg-down-soft px-3 py-2 text-[13px] font-medium text-down">
                {error}
              </p>
            )}
            <Button
              id="phone-send"
              type="submit"
              size="lg"
              className="w-full"
              disabled={busy || !firebaseConfigured}
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Send code
            </Button>
          </form>
        )
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          <div>
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="pl-10"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus
              />
            </div>
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                id="password"
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                placeholder={
                  mode === "signup" ? "At least 6 characters" : "Your password"
                }
                className="pl-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>
          {error && (
            <p className="rounded-xl bg-down-soft px-3 py-2 text-[13px] font-medium text-down">
              {error}
            </p>
          )}
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={busy || !firebaseConfigured}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "login" ? "Log in" : "Create account"}
          </Button>
          {!firebaseConfigured && (
            <p className="text-center text-[12px] text-down">
              Login isn&apos;t configured on this server.
            </p>
          )}
        </form>
      )}

      {PHONE_LOGIN_ENABLED && (
        <button
          type="button"
          className="mt-4 w-full text-center text-[13px] font-semibold text-primary hover:underline"
          onClick={() => {
            setMethod(method === "email" ? "phone" : "email");
            setError(null);
          }}
        >
          {method === "email"
            ? "Use mobile number (OTP) instead"
            : "Use email and password instead"}
        </button>
      )}

      <p className="mt-6 text-center text-[13px] text-muted">
        {mode === "login" ? "New here? " : "Already have an account? "}
        <button
          className="font-semibold text-primary hover:underline"
          onClick={() => setMode(mode === "login" ? "signup" : "login")}
        >
          {mode === "login" ? "Create an account" : "Log in"}
        </button>
      </p>
    </>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"
      />
    </svg>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center animate-fade-in">
      <Card className="w-full max-w-md p-7 sm:p-8">
        <Suspense fallback={<div className="h-80" />}>
          <LoginForm />
        </Suspense>
        <p className="mt-6 text-center text-[12px] text-muted">
          <Link href="/" className="hover:text-fg">
            ← Back to dashboard
          </Link>
        </p>
      </Card>
    </div>
  );
}
