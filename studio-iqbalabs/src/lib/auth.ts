import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { firestoreConfigured } from "./store";
import { safeEqualSha256, signJson, verifyJson } from "./otp";

// Login khusus Rheva. Tiga cara, dipilih otomatis dari variabel lingkungan:
// 1. Firebase Auth (Google) kalau konfigurasi Firebase dan FOUNDER_EMAIL diisi.
// 2. Password kalau FOUNDER_PASSWORD diisi.
// 3. Mode lokal tanpa password, hanya saat `npm run dev` dan belum ada pengaturan di atas.

export const COOKIE = "studio_session";
const COOKIE_2FA = "studio_2fa";
const COOKIE_ATT = "studio_att";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 hari
const OTP_TTL_MS = 5 * 60 * 1000; // 5 menit
const LOCK_MAX = 5;
const LOCK_MS = 15 * 60 * 1000; // 15 menit

export type AuthMode = "firebase" | "password" | "lokal" | "mati";

export function authMode(): AuthMode {
  if (process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.FOUNDER_EMAIL && firestoreConfigured()) return "firebase";
  if (process.env.FOUNDER_PASSWORD) return "password";
  if (process.env.NODE_ENV !== "production") return "lokal";
  return "mati";
}

function secret() {
  return process.env.SESSION_SECRET || process.env.FOUNDER_PASSWORD || "studio-lokal";
}

function sign(v: string) {
  return createHmac("sha256", secret()).update(v).digest("base64url");
}

export function makeLocalSession(): string {
  const exp = String(Date.now() + MAX_AGE * 1000);
  return `${exp}.${sign(exp)}`;
}

function verifyLocal(v: string): boolean {
  const [exp, sig] = v.split(".");
  if (!exp || !sig) return false;
  const want = Buffer.from(sign(exp));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return false;
  return Number(exp) > Date.now();
}

export function authSecret() {
  return secret();
}

export function founderOtpEmail(): string {
  return (process.env.FOUNDER_EMAIL || process.env.EMAIL_REPLY_TO || "").trim();
}

export function email2faActive(): boolean {
  return Boolean(
    process.env.LOGIN_2FA !== "off" &&
    process.env.RESEND_API_KEY &&
    process.env.EMAIL_FROM &&
    founderOtpEmail(),
  );
}

export function passwordOk(input: string): boolean {
  return safeEqualSha256(process.env.FOUNDER_PASSWORD ?? "", input);
}

export interface Pending2fa {
  salt: string;
  otpHash: string;
  tries: number;
  exp: number;
}

export async function setPending2faCookie(otpHash: string, salt?: string) {
  const payload: Pending2fa = {
    salt: salt ?? randomBytes(12).toString("base64url"),
    otpHash,
    tries: 0,
    exp: Date.now() + OTP_TTL_MS,
  };
  (await cookies()).set(COOKIE_2FA, signJson(payload as unknown as Record<string, unknown>, secret()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: Math.ceil(OTP_TTL_MS / 1000),
  });
  return payload;
}

export async function readPending2faCookie(): Promise<Pending2fa | null> {
  const raw = (await cookies()).get(COOKIE_2FA)?.value;
  if (!raw) return null;
  return verifyJson<Pending2fa>(raw, secret());
}

export async function bumpPending2faTries(p: Pending2fa) {
  const next: Pending2fa = { ...p, tries: p.tries + 1 };
  const remSec = Math.max(1, Math.ceil((p.exp - Date.now()) / 1000));
  (await cookies()).set(COOKIE_2FA, signJson(next as unknown as Record<string, unknown>, secret()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: remSec,
  });
}

export async function clearPending2faCookie() {
  (await cookies()).delete(COOKIE_2FA);
}

interface AttemptState {
  count: number;
  until: number;
  exp: number;
}

export async function getLockRemainingMs(): Promise<number> {
  const raw = (await cookies()).get(COOKIE_ATT)?.value;
  if (!raw) return 0;
  const st = verifyJson<AttemptState>(raw, secret());
  if (!st || st.until <= Date.now()) return 0;
  return st.until - Date.now();
}

export async function recordFailedAttempt(): Promise<{ locked: boolean; remainingTries: number; lockMinutes: number }> {
  const raw = (await cookies()).get(COOKIE_ATT)?.value;
  const prev = raw ? verifyJson<AttemptState>(raw, secret()) : null;
  const count = (prev && prev.until <= Date.now() ? prev.count : 0) + 1;
  const locked = count >= LOCK_MAX;
  const until = locked ? Date.now() + LOCK_MS : 0;
  const next: AttemptState = { count: locked ? 0 : count, until, exp: Date.now() + LOCK_MS };
  (await cookies()).set(COOKIE_ATT, signJson(next as unknown as Record<string, unknown>, secret()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: Math.ceil(LOCK_MS / 1000),
  });
  return { locked, remainingTries: Math.max(0, LOCK_MAX - count), lockMinutes: Math.ceil(LOCK_MS / 60000) };
}

export async function clearAttempts() {
  (await cookies()).delete(COOKIE_ATT);
}

export async function setSessionCookie(value: string, maxAge = MAX_AGE) {
  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

export async function isFounder(): Promise<boolean> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const mode = authMode();
  if (mode === "firebase") {
    try {
      const { getAuth } = await import("firebase-admin/auth");
      const { firebaseAdminApp } = await import("./store/firestore");
      const claims = await getAuth(firebaseAdminApp()).verifySessionCookie(v, true);
      return claims.email?.toLowerCase() === process.env.FOUNDER_EMAIL!.toLowerCase();
    } catch {
      return false;
    }
  }
  if (mode === "password" || mode === "lokal") return verifyLocal(v);
  return false;
}

/** Dipanggil di setiap halaman dashboard dan setiap aksi Rheva. */
export async function requireFounder() {
  if (!(await isFounder())) redirect("/masuk");
}

export const SESSION_MAX_AGE = MAX_AGE;
