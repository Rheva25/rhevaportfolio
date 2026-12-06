import { promises as fs } from "fs";
import path from "path";
import type { CustomInvoice, Db, SeqEntry, Settings } from "../types";
import { withDefaults } from "../defaults";
import type { Store } from "./types";

// Penyimpanan lokal: satu file JSON di folder .data.
// Dipakai saat Firebase belum diatur, supaya aplikasi bisa langsung dicoba di laptop.
// Jangan dipakai di Vercel: file system di sana tidak permanen.

const DIR = process.env.STUDIO_DATA_DIR || path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "studio.json");

let queue: Promise<unknown> = Promise.resolve();

async function read(): Promise<Db> {
  try {
    const raw = await fs.readFile(FILE, "utf8");
    const db = JSON.parse(raw) as Partial<Db>;
    return {
      projects: db.projects ?? [],
      activity: db.activity ?? [],
      outbox: db.outbox ?? [],
      settings: withDefaults(db.settings),
      customInvoices: db.customInvoices ?? [],
      seq: db.seq ?? [],
      designs: db.designs ?? {},
    };
  } catch {
    return { projects: [], activity: [], outbox: [], settings: withDefaults(undefined), customInvoices: [] };
  }
}

async function write(db: Db) {
  await fs.mkdir(DIR, { recursive: true });
  const tmp = FILE + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(db, null, 2));
  await fs.rename(tmp, FILE);
}

function mutate<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const db = await read();
    const out = await fn(db);
    await write(db);
    return out;
  });
  queue = run.catch(() => undefined);
  return run;
}

export const localStore: Store = {
  mode: "lokal",
  async listProjects() {
    return (await read()).projects;
  },
  async getProject(id) {
    return (await read()).projects.find((p) => p.id === id) ?? null;
  },
  async getProjectByToken(token) {
    return (await read()).projects.find((p) => p.token === token) ?? null;
  },
  saveProject(p) {
    return mutate((db) => {
      const i = db.projects.findIndex((x) => x.id === p.id);
      if (i >= 0) db.projects[i] = p;
      else db.projects.unshift(p);
    });
  },
  deleteProjects(ids) {
    return mutate((db) => {
      const set = new Set(ids);
      db.projects = db.projects.filter((p) => !set.has(p.id));
      db.activity = db.activity.filter((a) => !a.projectId || !set.has(a.projectId));
      db.outbox = db.outbox.filter((e) => !e.projectId || !set.has(e.projectId));
      for (const id of ids) delete db.designs?.[id];
    });
  },
  async getDesign(projectId) {
    return (await read()).designs?.[projectId] ?? null;
  },
  saveDesign(projectId, d) {
    return mutate((db) => {
      (db.designs ??= {})[projectId] = d;
    });
  },
  clearLogs(opts) {
    return mutate((db) => {
      if (opts.activity) db.activity = [];
      if (opts.outbox) db.outbox = [];
    });
  },
  deleteLooseRecords() {
    return mutate((db) => {
      db.activity = db.activity.filter((a) => a.projectId);
      db.outbox = db.outbox.filter((e) => e.projectId);
    });
  },
  async listActivity(limit = 200) {
    return [...(await read()).activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
  },
  addActivity(a) {
    return mutate((db) => {
      db.activity.unshift(a);
      db.activity = db.activity.slice(0, 2000);
    });
  },
  async listOutbox(limit = 200) {
    return [...(await read()).outbox].sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
  },
  addOutbox(e) {
    return mutate((db) => {
      db.outbox.unshift(e);
      db.outbox = db.outbox.slice(0, 2000);
    });
  },
  async getSettings() {
    return (await read()).settings;
  },
  saveSettings(s: Settings) {
    return mutate((db) => {
      db.settings = s;
    });
  },
  nextNumber() {
    return mutate((db) => {
      const y = new Date().getFullYear();
      if (db.settings.counter.year !== y) db.settings.counter = { year: y, n: 0 };
      db.settings.counter.n += 1;
      return `IQ-${y}-${String(db.settings.counter.n).padStart(3, "0")}`;
    });
  },
  async legacyProposalMax(year) {
    const s = (await read()).settings;
    return s.counter.year === year ? s.counter.n : 0;
  },
  async peekSeq(series, period) {
    return Math.max(0, ...((await read()).seq ?? []).filter((e) => e.series === series && e.period === period).map((e) => e.n));
  },
  issueSeq(series, period, floor, build) {
    return mutate((db) => {
      const list = (db.seq ??= []);
      const top = Math.max(0, ...list.filter((e) => e.series === series && e.period === period).map((e) => e.n));
      const n = Math.max(top, floor) + 1;
      const e: SeqEntry = { series, period, n, ...build(n) };
      list.push(e);
      return e;
    });
  },
  async listSeq(limit = 500) {
    return [...((await read()).seq ?? [])].sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
  },
  voidSeq(series, period, n, voided) {
    return mutate((db) => {
      const e = (db.seq ?? []).find((x) => x.series === series && x.period === period && x.n === n);
      if (e) e.voided = voided || undefined;
    });
  },
  setSeqNext(series, period, next) {
    return mutate((db) => {
      db.seq = (db.seq ?? []).filter((e) => !(e.series === series && e.period === period && e.n >= next));
      const top = Math.max(0, ...db.seq.filter((e) => e.series === series && e.period === period).map((e) => e.n));
      if (next - 1 > top) db.seq.push({ series, period, n: next - 1, at: new Date().toISOString(), number: "", kind: "penanda" });
    });
  },
  async listCustomInvoices() {
    return [...((await read()).customInvoices ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async getCustomInvoice(id) {
    return ((await read()).customInvoices ?? []).find((x) => x.id === id) ?? null;
  },
  async getCustomInvoiceByToken(token) {
    return ((await read()).customInvoices ?? []).find((x) => x.token === token) ?? null;
  },
  saveCustomInvoice(inv: CustomInvoice) {
    return mutate((db) => {
      const list = db.customInvoices ?? [];
      const i = list.findIndex((x) => x.id === inv.id);
      if (i >= 0) list[i] = inv;
      else list.unshift(inv);
      db.customInvoices = list;
    });
  },
  deleteCustomInvoice(id) {
    return mutate((db) => {
      db.customInvoices = (db.customInvoices ?? []).filter((x) => x.id !== id);
    });
  },
};
