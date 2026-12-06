import { randomBytes } from "crypto";

const ALPHA = "abcdefghjkmnpqrstuvwxyz23456789";

export function rid(len = 10): string {
  const b = randomBytes(len);
  let s = "";
  for (let i = 0; i < len; i++) s += ALPHA[b[i] % ALPHA.length];
  return s;
}

export function slug(s: string, max = 28): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\b(pt|cv|tbk|ud)\b\.?/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/g, "");
}

/** Token link client, contoh: mitra-sehat-7kq2xh */
export function clientToken(org: string | undefined, name: string): string {
  const base = slug(org || name) || "project";
  return `${base}-${rid(16)}`;
}
