"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Lock, Mail, MailCheck } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { supabaseConfigured } from "@/lib/supabase";
import { Button, Card, Input, Label, Segmented } from "@/components/ui";
import { LogoMark } from "@/components/layout/logo";

type Mode = "login" | "signup";

function safeNext(next: string | null) {
  // Only allow in-app paths to avoid open redirects.
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/portfolio";
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { user, ready, signIn, signUp } = useAuth();
  const [mode, setMode] = useState<Mode>(params.get("mode") === "signup" ? "signup" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  useEffect(() => {
    if (ready && user) router.replace(next);
  }, [ready, user, next, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const em = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(em)) return setError("Enter a valid email address.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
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

  if (sentTo)
    return (
      <div className="text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-up-soft text-up">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">Check your email</h1>
        <p className="mt-2 text-sm text-muted">
          We sent a confirmation link to <span className="font-semibold text-fg">{sentTo}</span>. Click it to activate your account, then log in.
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
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="mt-1 text-sm text-muted">
          {mode === "login" ? "Log in to see your saved portfolio." : "Sign up to save your portfolio securely in the cloud."}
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

      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        <div>
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" className="pl-10" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
          </div>
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input
              id="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              placeholder={mode === "signup" ? "At least 6 characters" : "Your password"}
              className="pl-10"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>
        {error && <p className="rounded-xl bg-down-soft px-3 py-2 text-[13px] font-medium text-down">{error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={busy || !supabaseConfigured}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === "login" ? "Log in" : "Create account"}
        </Button>
        {!supabaseConfigured && <p className="text-center text-[12px] text-down">Login isn&apos;t configured on this server.</p>}
      </form>

      <p className="mt-6 text-center text-[13px] text-muted">
        {mode === "login" ? "New here? " : "Already have an account? "}
        <button className="font-semibold text-primary hover:underline" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
          {mode === "login" ? "Create an account" : "Log in"}
        </button>
      </p>
    </>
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
