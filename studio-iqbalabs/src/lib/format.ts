// Format angka dan tanggal. Semua waktu ditampilkan dalam WIB.
import type { Lang } from "./types";

export const TZ = "Asia/Jakarta";

export function rp(n: number, lang: Lang = "id"): string {
  return "Rp " + Math.round(n).toLocaleString(lang === "id" ? "id-ID" : "en-US");
}

/** Rp 59,8 jt */
export function jt(n: number): string {
  const v = n / 1_000_000;
  return "Rp " + v.toLocaleString("id-ID", { maximumFractionDigits: v >= 100 ? 0 : 1 }) + " jt";
}

export function num(n: number, d = 0): string {
  return n.toLocaleString("id-ID", { maximumFractionDigits: d, minimumFractionDigits: 0 });
}

export function date(iso: string | undefined, lang: Lang = "id", opts?: Intl.DateTimeFormatOptions): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(lang === "id" ? "id-ID" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TZ,
    ...opts,
  });
}

export function dateShort(iso: string | undefined, lang: Lang = "id"): string {
  return date(iso, lang, { day: "numeric", month: "short", year: "numeric" });
}

export function dayMonth(iso: string | undefined, lang: Lang = "id"): string {
  return date(iso, lang, { day: "numeric", month: "short", year: undefined });
}

export function time(iso: string): string {
  return new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
}

/** "hari ini 14.05", "kemarin 09.10", "3 Des" */
export function when(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const k = (x: Date) => x.toLocaleDateString("en-CA", { timeZone: TZ });
  const today = k(now);
  const y = new Date(now);
  y.setDate(y.getDate() - 1);
  if (k(d) === today) return time(iso);
  if (k(d) === k(y)) return "kemarin";
  return dayMonth(iso);
}

/** "hari ini, 09.19", "kemarin", "5 hari lalu", "3 minggu lalu". */
export function ago(iso: string, now = new Date()): string {
  const k = (x: Date) => x.toLocaleDateString("en-CA", { timeZone: TZ });
  const days = Math.round((new Date(k(now)).getTime() - new Date(k(new Date(iso))).getTime()) / 86400000);
  if (days <= 0) return `hari ini, ${time(iso)}`;
  if (days === 1) return "kemarin";
  if (days < 14) return `${days} hari lalu`;
  if (days < 60) return `${Math.round(days / 7)} minggu lalu`;
  return `${Math.round(days / 30)} bulan lalu`;
}

export function todayLong(now = new Date()): string {
  return now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", timeZone: TZ });
}

export function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export function monthKey(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit" });
}
