import "server-only";
import type { Store } from "./types";
import { localStore } from "./local";
import { firestoreStore } from "./firestore";
import { mysqlConfigured, mysqlStore } from "./mysql";

export function firestoreConfigured() {
  return Boolean(process.env.FIREBASE_PROJECT_ID);
}

// Urutan: MySQL (kalau DB_API_URL atau DATABASE_URL diisi), lalu Firestore (data lama), lalu file lokal.
export function getStore(): Store {
  if (mysqlConfigured()) return mysqlStore;
  return firestoreConfigured() ? firestoreStore : localStore;
}

export type { Store };
