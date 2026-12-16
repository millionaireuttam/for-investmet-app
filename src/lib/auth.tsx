"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  GoogleAuthProvider,
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  type User as FirebaseUser,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, firebaseConfigured } from "./firebase";

export type AppUser = { id: string; email: string | null; phone: string | null };

type AuthValue = {
  ready: boolean; // initial session check finished
  user: AppUser | null;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string) => Promise<{ error: string | null; needsConfirmation: boolean }>;
  /** Sign in (or sign up) with a Google account. */
  signInWithGoogle: () => Promise<{ error: string | null }>;
  /** Sends an SMS code. buttonId is the element reCAPTCHA attaches to (invisible). */
  sendPhoneCode: (phone: string, buttonId: string) => Promise<{ error: string | null }>;
  confirmPhoneCode: (code: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  /** Firebase ID token for calling our own API routes on behalf of the user. */
  getIdToken: () => Promise<string | null>;
};

const AuthContext = createContext<AuthValue | null>(null);

function friendly(e: unknown) {
  const code = (e as { code?: string })?.code ?? "";
  if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(code)) return "Incorrect email or password.";
  if (code.includes("email-already-in-use")) return "An account with this email already exists. Try logging in.";
  if (code.includes("weak-password")) return "Password must be at least 6 characters.";
  if (code.includes("invalid-email")) return "Please enter a valid email address.";
  if (code.includes("too-many-requests")) return "Too many attempts. Please wait a minute and try again.";
  if (code.includes("operation-not-allowed")) return "This sign-in method isn't available right now. Please try another option.";
  if (code.includes("popup-closed-by-user") || code.includes("cancelled-popup-request")) return "Google sign-in was closed before finishing.";
  if (code.includes("unauthorized-domain")) return "Google sign-in isn't allowed on this website yet.";
  if (code.includes("account-exists-with-different-credential")) return "This email already has an account. Log in with email and password instead.";
  if (code.includes("invalid-phone-number")) return "Enter a valid mobile number with country code, e.g. +91 98765 43210.";
  if (code.includes("invalid-verification-code")) return "That code is incorrect. Please check the SMS and try again.";
  if (code.includes("code-expired")) return "That code has expired. Please request a new one.";
  if (code.includes("quota-exceeded") || code.includes("billing-not-enabled")) return "Mobile number login isn't available yet. Please use Google or email for now.";
  if (code.includes("captcha-check-failed")) return "Security check failed. Please refresh the page and try again.";
  if (code.includes("network-request-failed")) return "Network error. Check your connection and try again.";
  return (e as Error)?.message ?? "Something went wrong. Please try again.";
}

/** Keeps a users/{uid} document so every account shows up in Firestore. */
async function saveProfile(u: FirebaseUser, isNew: boolean) {
  if (!db) return;
  const data: Record<string, unknown> = { email: u.email ?? null, phone: u.phoneNumber ?? null, lastLoginAt: serverTimestamp() };
  if (isNew) data.createdAt = serverTimestamp();
  await setDoc(doc(db, "users", u.uid), data, { merge: true }).catch(() => {});
}

const profileSaved = new Set<string>();

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!firebaseConfigured);
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (u) => {
      if (u && !profileSaved.has(u.uid)) {
        profileSaved.add(u.uid);
        saveProfile(u, false);
      }
      setFbUser(u);
      setReady(true);
    });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!auth) return { error: "Login is not configured" };
    try {
      const { user } = await signInWithEmailAndPassword(auth, email, password);
      await saveProfile(user, false);
      return { error: null };
    } catch (e) {
      return { error: friendly(e) };
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    if (!auth) return { error: "Sign-up is not configured", needsConfirmation: false };
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      await saveProfile(user, true);
      // Firebase signs the user in right away; the verification email is a courtesy.
      sendEmailVerification(user).catch(() => {});
      return { error: null, needsConfirmation: false };
    } catch (e) {
      return { error: friendly(e), needsConfirmation: false };
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!auth) return { error: "Login is not configured" };
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      const result = await signInWithPopup(auth, provider);
      await saveProfile(result.user, !!getAdditionalUserInfo(result)?.isNewUser);
      return { error: null };
    } catch (e) {
      // Popups can be blocked (e.g. some mobile browsers): fall back to a full-page redirect.
      if ((e as { code?: string })?.code === "auth/popup-blocked") {
        await signInWithRedirect(auth, provider);
        return { error: null };
      }
      return { error: friendly(e) };
    }
  }, []);

  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [verifier, setVerifier] = useState<RecaptchaVerifier | null>(null);

  const sendPhoneCode = useCallback(
    async (phone: string, buttonId: string) => {
      if (!auth) return { error: "Login is not configured" };
      try {
        let v = verifier;
        if (!v) {
          v = new RecaptchaVerifier(auth, buttonId, { size: "invisible" });
          setVerifier(v);
        }
        setConfirmation(await signInWithPhoneNumber(auth, phone, v));
        return { error: null };
      } catch (e) {
        verifier?.clear();
        setVerifier(null);
        return { error: friendly(e) };
      }
    },
    [verifier],
  );

  const confirmPhoneCode = useCallback(
    async (code: string) => {
      if (!confirmation) return { error: "Please request a code first." };
      try {
        const result = await confirmation.confirm(code);
        await saveProfile(result.user, !!getAdditionalUserInfo(result)?.isNewUser);
        setConfirmation(null);
        return { error: null };
      } catch (e) {
        return { error: friendly(e) };
      }
    },
    [confirmation],
  );

  const signOut = useCallback(async () => {
    if (auth) await fbSignOut(auth);
  }, []);

  const getIdToken = useCallback(async () => (auth?.currentUser ? auth.currentUser.getIdToken() : null), []);

  const user = useMemo<AppUser | null>(() => (fbUser ? { id: fbUser.uid, email: fbUser.email, phone: fbUser.phoneNumber } : null), [fbUser]);

  const value = useMemo<AuthValue>(
    () => ({ ready, user, signIn, signUp, signInWithGoogle, sendPhoneCode, confirmPhoneCode, signOut, getIdToken }),
    [ready, user, signIn, signUp, signInWithGoogle, sendPhoneCode, confirmPhoneCode, signOut, getIdToken],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
