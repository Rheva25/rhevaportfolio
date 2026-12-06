import "server-only";
import { headers } from "next/headers";

/** Alamat dasar aplikasi untuk link di email. */
export async function appUrl(): Promise<string> {
  const env = process.env.APP_URL?.replace(/\/+$/, "");
  if (env) return env;
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
    if (host) return `${proto}://${host}`;
  } catch {
    // di luar request (misalnya di dalam after()), pakai cadangan di bawah
  }
  return "http://localhost:3000";
}
