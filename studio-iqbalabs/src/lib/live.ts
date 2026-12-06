import { createHash } from "node:crypto";

/** Sidik pendek dari data yang tampil di halaman. Kalau datanya berubah, sidiknya ikut berubah. */
export function liveHash(x: unknown): string {
  return createHash("sha1").update(JSON.stringify(x)).digest("base64url").slice(0, 16);
}

/** Jawaban /live tidak boleh disimpan cache di mana pun. */
export const NO_STORE = { "Cache-Control": "no-store, max-age=0" };
