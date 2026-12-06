import { and, desc, eq, gte, inArray, isNull, max, sql } from "drizzle-orm";
import { drizzle as drizzleProxy, type MySqlRemoteDatabase } from "drizzle-orm/mysql-proxy";
import type { Activity, CustomInvoice, OutboxEmail, Project, SeqEntry, Settings } from "../types";
import { withDefaults } from "../defaults";
import { DDL } from "./ddl";
import { activity, design, numbers, outbox, projects, seq, settings } from "./schema";
import type { DesignState } from "../rancang/types";
import type { Store } from "./types";

// MySQL lewat Drizzle ORM. Ada dua cara tersambung, dipilih dari variabel lingkungan:
// 1. DB_API_URL + DB_API_KEY: lewat file php/studio-db.php di hosting (untuk Vercel).
// 2. DATABASE_URL: langsung ke MySQL (mysql://user:pass@host:3306/nama), kalau servernya mengizinkan.

export function mysqlConfigured() {
  return Boolean(process.env.DB_API_URL || process.env.DATABASE_URL);
}

type Db = MySqlRemoteDatabase<Record<string, never>>;

let dbPromise: Promise<Db> | undefined;

async function connect(): Promise<Db> {
  let db: Db;
  const apiUrl = process.env.DB_API_URL;
  if (apiUrl) {
    const key = process.env.DB_API_KEY;
    if (!key) throw new Error("DB_API_KEY belum diisi.");
    db = drizzleProxy(async (query, params, method) => {
      let res: Response;
      try {
        res = await fetch(apiUrl, {
          method: "POST",
          headers: { "content-type": "application/json", "x-studio-key": key },
          body: JSON.stringify({ sql: query, params, method }),
          cache: "no-store",
          signal: AbortSignal.timeout(25000),
        });
      } catch (e) {
        throw new Error(`Tidak bisa menghubungi ${apiUrl}: ${(e as Error).message}`);
      }
      const text = await res.text();
      let json: { rows?: unknown[]; error?: string; affected?: number; insertId?: number } | null = null;
      try {
        json = JSON.parse(text);
      } catch {
        /* bukan JSON */
      }
      if (!res.ok || !json) {
        const why = json?.error ?? (res.status === 404 ? "file studio-db.php tidak ditemukan di alamat itu" : `balasan tidak dikenal (HTTP ${res.status})`);
        throw new Error(`Jembatan database menolak: ${why}`);
      }
      // Perintah tulis (insert/update/delete) dibaca Drizzle dari baris pertama sebagai hasil eksekusi.
      if (method === "execute") return { rows: [{ insertId: json.insertId ?? 0, affectedRows: json.affected ?? 0 }] as unknown as unknown[][] };
      return { rows: (json.rows ?? []) as unknown[][] };
    }) as Db;
  } else {
    const [{ createPool }, { drizzle }] = await Promise.all([import("mysql2/promise"), import("drizzle-orm/mysql2")]);
    const pool = createPool({ uri: process.env.DATABASE_URL!, connectionLimit: 5, charset: "utf8mb4" });
    db = drizzle(pool) as unknown as Db;
  }
  // Tabel dibuat sekali saja per proses; IF NOT EXISTS membuatnya aman diulang.
  for (const ddl of DDL) await db.execute(sql.raw(ddl));
  return db;
}

function db(): Promise<Db> {
  if (!dbPromise) {
    dbPromise = connect().catch((e) => {
      dbPromise = undefined; // coba lagi di permintaan berikutnya
      throw e;
    });
  }
  return dbPromise;
}

const parse = <T>(s: string) => JSON.parse(s) as T;
const isDuplicate = (e: unknown) => /duplicate entry|1062/i.test(String((e as Error)?.message ?? e)) || /duplicate entry|1062/i.test(String((e as { cause?: Error })?.cause?.message ?? ""));

export const mysqlStore: Store = {
  mode: "mysql",
  async listProjects() {
    const rows = await (await db()).select({ data: projects.data }).from(projects).orderBy(desc(projects.createdAt));
    return rows.map((r) => parse<Project>(r.data));
  },
  async getProject(id) {
    const rows = await (await db()).select({ data: projects.data }).from(projects).where(eq(projects.id, id)).limit(1);
    return rows[0] ? parse<Project>(rows[0].data) : null;
  },
  async getProjectByToken(token) {
    const rows = await (await db()).select({ data: projects.data }).from(projects).where(eq(projects.token, token)).limit(1);
    return rows[0] ? parse<Project>(rows[0].data) : null;
  },
  async saveProject(p) {
    const values = { id: p.id, token: p.token, createdAt: p.createdAt, data: JSON.stringify(p) };
    await (await db())
      .insert(projects)
      .values(values)
      .onDuplicateKeyUpdate({ set: { token: values.token, createdAt: values.createdAt, data: values.data } });
  },
  async deleteProjects(ids) {
    if (!ids.length) return;
    const d = await db();
    await d.delete(projects).where(inArray(projects.id, ids));
    await d.delete(activity).where(inArray(activity.projectId, ids));
    await d.delete(outbox).where(inArray(outbox.projectId, ids));
    await d.delete(design).where(inArray(design.projectId, ids));
  },
  async getDesign(projectId) {
    const rows = await (await db()).select({ data: design.data }).from(design).where(eq(design.projectId, projectId)).limit(1);
    return rows[0] ? parse<DesignState>(rows[0].data) : null;
  },
  async saveDesign(projectId, d) {
    const values = { projectId, updatedAt: new Date().toISOString(), data: JSON.stringify(d) };
    await (await db()).insert(design).values(values).onDuplicateKeyUpdate({ set: { updatedAt: values.updatedAt, data: values.data } });
  },
  async clearLogs(opts) {
    const d = await db();
    if (opts.activity) await d.delete(activity);
    if (opts.outbox) await d.delete(outbox);
  },
  async deleteLooseRecords() {
    const d = await db();
    await d.delete(activity).where(isNull(activity.projectId));
    await d.delete(outbox).where(isNull(outbox.projectId));
  },
  async listActivity(limit = 200) {
    const rows = await (await db()).select({ data: activity.data }).from(activity).orderBy(desc(activity.at)).limit(limit);
    return rows.map((r) => parse<Activity>(r.data));
  },
  async addActivity(a) {
    await (await db()).insert(activity).values({ id: a.id, at: a.at, projectId: a.projectId ?? null, data: JSON.stringify(a) });
  },
  async listOutbox(limit = 200) {
    const rows = await (await db()).select({ data: outbox.data }).from(outbox).orderBy(desc(outbox.at)).limit(limit);
    return rows.map((r) => parse<OutboxEmail>(r.data));
  },
  async addOutbox(e) {
    await (await db()).insert(outbox).values({ id: e.id, at: e.at, projectId: e.projectId ?? null, data: JSON.stringify(e) });
  },
  async getSettings() {
    const rows = await (await db()).select({ data: settings.data }).from(settings).where(eq(settings.id, "main")).limit(1);
    return withDefaults(rows[0] ? parse<Partial<Settings>>(rows[0].data) : undefined);
  },
  async saveSettings(s) {
    const data = JSON.stringify(s);
    await (await db()).insert(settings).values({ id: "main", data }).onDuplicateKeyUpdate({ set: { data } });
  },
  async nextNumber() {
    const d = await db();
    const y = new Date().getFullYear();
    // Nomor diambil dengan menambah satu dari yang terbesar, lalu dikunci oleh primary key
    // (tahun, nomor). Kalau dua permintaan bersamaan mendapat nomor yang sama, yang kedua
    // ditolak MySQL dan mencoba lagi dengan nomor berikutnya.
    for (let i = 0; i < 10; i++) {
      const [{ m }] = await d.select({ m: max(numbers.n) }).from(numbers).where(eq(numbers.year, y));
      let base = Number(m ?? 0);
      if (!m) {
        const s = await mysqlStore.getSettings(); // lanjutkan hitungan lama kalau data dipindah dari penyimpanan sebelumnya
        if (s.counter.year === y) base = Math.max(base, s.counter.n);
      }
      const n = base + 1;
      try {
        await d.insert(numbers).values({ year: y, n });
        return `IQ-${y}-${String(n).padStart(3, "0")}`;
      } catch (e) {
        if (!isDuplicate(e)) throw e;
      }
    }
    throw new Error("Gagal membuat nomor proposal, coba lagi.");
  },
  async legacyProposalMax(year) {
    const [{ m }] = await (await db()).select({ m: max(numbers.n) }).from(numbers).where(eq(numbers.year, year));
    const s = await mysqlStore.getSettings();
    return Math.max(Number(m ?? 0), s.counter.year === year ? s.counter.n : 0);
  },
  async peekSeq(series, period) {
    const [{ m }] = await (await db()).select({ m: max(seq.n) }).from(seq).where(and(eq(seq.series, series), eq(seq.period, period)));
    return Number(m ?? 0);
  },
  async issueSeq(series, period, floor, build) {
    const d = await db();
    // Sama seperti nomor proposal lama: ambil terbesar + 1, primary key menolak kalau ada yang lebih dulu, lalu coba lagi.
    for (let i = 0; i < 10; i++) {
      const n = Math.max(await mysqlStore.peekSeq(series, period), floor) + 1;
      const e: SeqEntry = { series, period, n, ...build(n) };
      try {
        await d.insert(seq).values({ series, period, n, at: e.at, data: JSON.stringify(e) });
        return e;
      } catch (err) {
        if (!isDuplicate(err)) throw err;
      }
    }
    throw new Error("Gagal mengambil nomor, coba lagi.");
  },
  async listSeq(limit = 500) {
    const rows = await (await db()).select({ data: seq.data }).from(seq).orderBy(desc(seq.at)).limit(limit);
    return rows.map((r) => parse<SeqEntry>(r.data));
  },
  async voidSeq(series, period, n, voided) {
    const d = await db();
    const where = and(eq(seq.series, series), eq(seq.period, period), eq(seq.n, n));
    const rows = await d.select({ data: seq.data }).from(seq).where(where).limit(1);
    if (!rows[0]) return;
    const e = parse<SeqEntry>(rows[0].data);
    e.voided = voided || undefined;
    await d.update(seq).set({ data: JSON.stringify(e) }).where(where);
  },
  async setSeqNext(series, period, next) {
    const d = await db();
    await d.delete(seq).where(and(eq(seq.series, series), eq(seq.period, period), gte(seq.n, next)));
    const top = await mysqlStore.peekSeq(series, period);
    if (next - 1 > top) {
      const e: SeqEntry = { series, period, n: next - 1, at: new Date().toISOString(), number: "", kind: "penanda" };
      await d.insert(seq).values({ series, period, n: e.n, at: e.at, data: JSON.stringify(e) });
    }
  },
  async listCustomInvoices() {
    const rows = await (await db()).select({ data: settings.data }).from(settings).where(eq(settings.id, "custom_invoices")).limit(1);
    const list = rows[0] ? parse<CustomInvoice[]>(rows[0].data) : [];
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async getCustomInvoice(id) {
    return (await mysqlStore.listCustomInvoices()).find((x) => x.id === id) ?? null;
  },
  async getCustomInvoiceByToken(token) {
    return (await mysqlStore.listCustomInvoices()).find((x) => x.token === token) ?? null;
  },
  async saveCustomInvoice(inv) {
    const list = await mysqlStore.listCustomInvoices();
    const i = list.findIndex((x) => x.id === inv.id);
    if (i >= 0) list[i] = inv;
    else list.unshift(inv);
    const data = JSON.stringify(list);
    await (await db()).insert(settings).values({ id: "custom_invoices", data }).onDuplicateKeyUpdate({ set: { data } });
  },
  async deleteCustomInvoice(id) {
    const list = (await mysqlStore.listCustomInvoices()).filter((x) => x.id !== id);
    const data = JSON.stringify(list);
    await (await db()).insert(settings).values({ id: "custom_invoices", data }).onDuplicateKeyUpdate({ set: { data } });
  },
};

