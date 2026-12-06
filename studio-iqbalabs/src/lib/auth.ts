import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { firestoreConfigured } from "./store";

// Login khusus Rheva. Tiga cara, dipilih otomatis dari variabel lingkungan:
// 1. Firebase Auth (Google) kalau konfigurasi Firebase dan FOUNDER_EMAIL diisi.
// 2. Password kalau FOUNDER_PASSWORD diisi.
// 3. Mode lokal tanpa password, hanya saat `npm run dev` dan belum ada pengaturan di atas.

export const COOKIE = "studio_session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 hari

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

export function passwordOk(input: string): boolean {
  const want = Buffer.from(process.env.FOUNDER_PASSWORD ?? "");
  const got = Buffer.from(input);
  return want.length > 0 && want.length === got.length && timingSafeEqual(want, got);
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
