import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import type { Activity, CustomInvoice, OutboxEmail, Project, SeqEntry, Settings } from "../types";
import type { DesignState } from "../rancang/types";
import { withDefaults } from "../defaults";
import type { Store } from "./types";

// Semua koleksi diberi awalan "studio_" supaya tidak bercampur dengan data lain
// kalau project Firebase yang sama juga dipakai untuk keperluan lain.
const C = {
  projects: "studio_projects",
  activity: "studio_activity",
  outbox: "studio_outbox",
  settings: "studio_settings",
  seq: "studio_seq", // buku nomor, satu dokumen per nomor
  seqHead: "studio_seq_head", // nomor terbesar per seri dan periode
  design: "studio_design", // ruang rancang, satu dokumen per project
};
const seqKey = (series: string, period: string) => `${series}__${period}`;

let app: App | undefined;
let db: Firestore | undefined;

export function firebaseAdminApp(): App {
  if (app) return app;
  const existing = getApps().find((a) => a.name === "studio");
  if (existing) return (app = existing);
  const projectId = process.env.FIREBASE_PROJECT_ID!;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  app = initializeApp(
    clientEmail && privateKey
      ? { credential: cert({ projectId, clientEmail, privateKey }), projectId }
      : { projectId },
    "studio",
  );
  return app;
}

function fs(): Firestore {
  if (!db) {
    db = getFirestore(firebaseAdminApp());
    db.settings({ ignoreUndefinedProperties: true });
  }
  return db;
}

export const firestoreStore: Store = {
  mode: "firestore",
  async listProjects() {
    const snap = await fs().collection(C.projects).orderBy("createdAt", "desc").get();
    return snap.docs.map((d) => d.data() as Project);
  },
  async getProject(id) {
    const d = await fs().collection(C.projects).doc(id).get();
    return d.exists ? (d.data() as Project) : null;
  },
  async getProjectByToken(token) {
    const snap = await fs().collection(C.projects).where("token", "==", token).limit(1).get();
    return snap.empty ? null : (snap.docs[0].data() as Project);
  },
  async saveProject(p) {
    await fs().collection(C.projects).doc(p.id).set(p);
  },
  async deleteProjects(ids) {
    const batch = fs().batch();
    for (const id of ids) {
      batch.delete(fs().collection(C.projects).doc(id));
      batch.delete(fs().collection(C.design).doc(id));
    }
    await batch.commit();
    for (const col of [C.activity, C.outbox]) {
      for (let i = 0; i < ids.length; i += 30) {
        const snap = await fs().collection(col).where("projectId", "in", ids.slice(i, i + 30)).get();
        const b = fs().batch();
        snap.docs.forEach((d) => b.delete(d.ref));
        await b.commit();
      }
    }
  },
  async clearLogs(opts) {
    const cols = [opts.activity ? C.activity : "", opts.outbox ? C.outbox : ""].filter(Boolean);
    for (const col of cols) {
      // Dihapus per 400 dokumen (batas satu batch Firestore 500).
      for (;;) {
        const snap = await fs().collection(col).limit(400).get();
        if (snap.empty) break;
        const b = fs().batch();
        snap.docs.forEach((d) => b.delete(d.ref));
        await b.commit();
      }
    }
  },
  async deleteLooseRecords() {
    // Dokumen tanpa projectId tidak bisa dicari langsung, jadi dibaca semua lalu disaring.
    for (const col of [C.activity, C.outbox]) {
      const snap = await fs().collection(col).get();
      const loose = snap.docs.filter((d) => !d.get("projectId"));
      for (let i = 0; i < loose.length; i += 400) {
        const b = fs().batch();
        loose.slice(i, i + 400).forEach((d) => b.delete(d.ref));
        await b.commit();
      }
    }
  },
  async listActivity(limit = 200) {
    const snap = await fs().collection(C.activity).orderBy("at", "desc").limit(limit).get();
    return snap.docs.map((d) => d.data() as Activity);
  },
  async addActivity(a) {
    await fs().collection(C.activity).doc(a.id).set(a);
  },
  async listOutbox(limit = 200) {
    const snap = await fs().collection(C.outbox).orderBy("at", "desc").limit(limit).get();
    return snap.docs.map((d) => d.data() as OutboxEmail);
  },
  async addOutbox(e) {
    await fs().collection(C.outbox).doc(e.id).set(e);
  },
  async getSettings() {
    const d = await fs().collection(C.settings).doc("main").get();
    return withDefaults(d.exists ? (d.data() as Partial<Settings>) : undefined);
  },
  async saveSettings(s) {
    await fs().collection(C.settings).doc("main").set(s);
  },
  async getDesign(projectId) {
    const d = await fs().collection(C.design).doc(projectId).get();
    return d.exists ? (d.data() as DesignState) : null;
  },
  async saveDesign(projectId, d) {
    // JSON bolak-balik membuang nilai undefined yang ditolak Firestore.
    await fs().collection(C.design).doc(projectId).set(JSON.parse(JSON.stringify(d)));
  },
  async legacyProposalMax(year) {
    const s = await firestoreStore.getSettings();
    return s.counter.year === year ? s.counter.n : 0;
  },
  async peekSeq(series, period) {
    const d = await fs().collection(C.seqHead).doc(seqKey(series, period)).get();
    return d.exists ? Number(d.get("max")) || 0 : 0;
  },
  async issueSeq(series, period, floor, build) {
    const head = fs().collection(C.seqHead).doc(seqKey(series, period));
    return fs().runTransaction(async (tx) => {
      const h = await tx.get(head);
      const n = Math.max(h.exists ? Number(h.get("max")) || 0 : 0, floor) + 1;
      const e: SeqEntry = { series, period, n, ...build(n) };
      tx.set(head, { max: n });
      tx.set(fs().collection(C.seq).doc(`${seqKey(series, period)}__${n}`), JSON.parse(JSON.stringify(e)));
      return e;
    });
  },
  async listSeq(limit = 500) {
    const snap = await fs().collection(C.seq).orderBy("at", "desc").limit(limit).get();
    return snap.docs.map((d) => d.data() as SeqEntry);
  },
  async voidSeq(series, period, n, voided) {
    await fs().collection(C.seq).doc(`${seqKey(series, period)}__${n}`).set({ voided: voided || null }, { merge: true });
  },
  async setSeqNext(series, period, next) {
    const snap = await fs().collection(C.seq).where("series", "==", series).where("period", "==", period).get();
    const b = fs().batch();
    let top = 0;
    for (const d of snap.docs) {
      const n = Number(d.get("n"));
      if (n >= next) b.delete(d.ref);
      else top = Math.max(top, n);
    }
    if (next - 1 > top) {
      const e: SeqEntry = { series, period, n: next - 1, at: new Date().toISOString(), number: "", kind: "penanda" };
      b.set(fs().collection(C.seq).doc(`${seqKey(series, period)}__${e.n}`), e);
      top = e.n;
    }
    b.set(fs().collection(C.seqHead).doc(seqKey(series, period)), { max: top });
    await b.commit();
  },
  async nextNumber() {
    const ref = fs().collection(C.settings).doc("main");
    return fs().runTransaction(async (tx) => {
      const d = await tx.get(ref);
      const s = withDefaults(d.exists ? (d.data() as Partial<Settings>) : undefined);
      const y = new Date().getFullYear();
      if (s.counter.year !== y) s.counter = { year: y, n: 0 };
      s.counter.n += 1;
      tx.set(ref, s);
      return `IQ-${y}-${String(s.counter.n).padStart(3, "0")}`;
    });
  },
  async listCustomInvoices() {
    const d = await fs().collection(C.settings).doc("custom_invoices").get();
    const list = d.exists ? ((d.data()?.items as CustomInvoice[]) ?? []) : [];
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async getCustomInvoice(id) {
    return (await firestoreStore.listCustomInvoices()).find((x) => x.id === id) ?? null;
  },
  async getCustomInvoiceByToken(token) {
    return (await firestoreStore.listCustomInvoices()).find((x) => x.token === token) ?? null;
  },
  async saveCustomInvoice(inv) {
    const list = await firestoreStore.listCustomInvoices();
    const i = list.findIndex((x) => x.id === inv.id);
    if (i >= 0) list[i] = inv;
    else list.unshift(inv);
    await fs().collection(C.settings).doc("custom_invoices").set({ items: list });
  },
  async deleteCustomInvoice(id) {
    const list = (await firestoreStore.listCustomInvoices()).filter((x) => x.id !== id);
    await fs().collection(C.settings).doc("custom_invoices").set({ items: list });
  },
};
