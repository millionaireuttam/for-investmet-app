"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  type User as FirebaseUser,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, firebaseConfigured } from "./firebase";

export type AppUser = { id: string; email: string | null };

type AuthValue = {
  ready: boolean; // initial session check finished
  user: AppUser | null;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string) => Promise<{ error: string | null; needsConfirmation: boolean }>;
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
  if (code.includes("operation-not-allowed")) return "Email login isn't enabled for this app yet.";
  if (code.includes("network-request-failed")) return "Network error. Check your connection and try again.";
  return (e as Error)?.message ?? "Something went wrong. Please try again.";
}

/** Keeps a users/{uid} document so every account shows up in Firestore. */
async function saveProfile(u: FirebaseUser, isNew: boolean) {
  if (!db) return;
  const data: Record<string, unknown> = { email: u.email, lastLoginAt: serverTimestamp() };
  if (isNew) data.createdAt = serverTimestamp();
  await setDoc(doc(db, "users", u.uid), data, { merge: true }).catch(() => {});
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!firebaseConfigured);
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (u) => {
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

  const signOut = useCallback(async () => {
    if (auth) await fbSignOut(auth);
  }, []);

  const getIdToken = useCallback(async () => (auth?.currentUser ? auth.currentUser.getIdToken() : null), []);

  const user = useMemo<AppUser | null>(() => (fbUser ? { id: fbUser.uid, email: fbUser.email } : null), [fbUser]);

  const value = useMemo<AuthValue>(
    () => ({ ready, user, signIn, signUp, signOut, getIdToken }),
    [ready, user, signIn, signUp, signOut, getIdToken],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
