import "server-only";
import { headers } from "next/headers";

// Pembatas sederhana di memori. Di Vercel tiap instance punya hitungan sendiri, jadi ini
// memperlambat tebakan dan spam biasa, bukan pengganti pembatas di tingkat jaringan (Vercel Firewall).
const hits = new Map<string, number[]>();

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "lokal").trim();
}

/** Mengembalikan true kalau masih boleh. Setiap pemanggilan dihitung. */
export function allow(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) {
    hits.set(key, list);
    return false;
  }
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return true;
}

export function reset(key: string) {
  hits.delete(key);
}
