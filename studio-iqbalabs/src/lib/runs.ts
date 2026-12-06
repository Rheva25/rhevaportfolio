import type { AgentRun } from "./types";

/** Hasil tersimpan satu kali kerja AI, atau null kalau belum pernah dijalankan. */
export function savedRun<T>(runs: Record<string, AgentRun> | undefined, key: string): (T & { at: string }) | null {
  const r = runs?.[key];
  return r ? ({ ...(r.data as T), at: r.at } as T & { at: string }) : null;
}
