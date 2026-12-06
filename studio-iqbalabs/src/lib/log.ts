import "server-only";
import type { Actor } from "./types";
import { getStore } from "./store";
import { rid } from "./ids";

export async function log(actor: Actor, text: string, projectId?: string, hold?: string) {
  await getStore().addActivity({ id: rid(12), at: new Date().toISOString(), actor, text, projectId, hold });
}

/** Catatan kerja AI pembantu; `agent` dipakai untuk menghitung kerja tiap AI di halaman Staf AI. */
export async function logAgent(agent: string, text: string, projectId?: string, hold?: string) {
  await getStore().addActivity({ id: rid(12), at: new Date().toISOString(), actor: "ai", agent, text, projectId, hold });
}
