import "server-only";
import { getStore } from "./store";
import type { Project, Settings } from "./types";
import { DEFAULT_NUMBERING, NUM_KINDS, clientCode, isProvisional, periodOf, renderNumber, seqFrom, seriesOf, usesSeq, wib, type NumKind, type NumVars, type Reset } from "./numfmt";

// Penerbitan nomor dokumen. Format diatur di Pengaturan > Penomoran; nomor urutnya diambil dari buku nomor
// (store.issueSeq), terpisah dari data project, jadi menghapus project tidak membuat nomor dipakai ulang.

export interface NumCtx {
  p?: Project;
  /** Termin atau perubahan ke berapa, untuk {KE}. */
  ke?: number;
  /** Keterangan di buku nomor; bawaan judul project. */
  title?: string;
  /** Nama client untuk {KLIEN} kalau tidak ada project (custom invoice). */
  clientName?: string;
}

const ALL = NUM_KINDS.map((x) => x.k);

function vars(ctx: NumCtx, n?: number): NumVars {
  const who = ctx.clientName ?? (ctx.p ? ctx.p.client.org || ctx.p.client.name : "");
  return { n, project: ctx.p && !isProvisional(ctx.p.number) ? ctx.p.number : "", ke: ctx.ke, client: who ? clientCode(who) : "" };
}

/**
 * Nomor terbesar yang sudah keluar dengan cara lama (sebelum ada buku nomor), untuk seri yang baru pertama kali dipakai.
 * Supaya nomor baru nyambung dan tidak menabrak nomor yang sudah ada di tangan client.
 */
async function legacyFloor(s: Settings, kinds: NumKind[], reset: Reset): Promise<number> {
  const store = getStore();
  const [projects, invoices] = await Promise.all([store.listProjects(), store.listCustomInvoices()]);
  let max = 0;
  // Dibaca dengan format sekarang dan format bawaan, supaya urutan tetap nyambung walaupun formatnya diganti.
  const take = (kind: NumKind, no?: string) => {
    if (no) max = Math.max(max, seqFrom(s.numbering.kinds[kind], no), seqFrom(DEFAULT_NUMBERING.kinds[kind], no));
  };
  for (const k of kinds) {
    // Data contoh punya nomor karangan sendiri, jangan ikut dihitung.
    for (const p of projects.filter((x) => !x.sample)) {
      if (k === "proposal" && !isProvisional(p.number)) take(k, p.number);
      else if (k === "invoice") p.payments.forEach((x) => take(k, x.invoiceNo));
      else if (k === "kuitansi") p.payments.forEach((x) => take(k, x.receiptNo ?? (x.status === "lunas" ? x.invoiceNo?.replace(/^INV/, "KW") : undefined)));
      else if (k === "addendum") Object.entries(p.docs ?? {}).forEach(([key, r]) => key.startsWith("addendum-") && take(k, r.no));
      else if (k !== "custom") take(k, p.docs?.[k]?.no);
    }
    if (k === "custom") invoices.forEach((x) => take(k, x.number));
    // Nomor proposal lama juga tercatat di penghitung tersendiri, termasuk project yang sudah dihapus.
    if (k === "proposal" && reset !== "bulan") max = Math.max(max, await store.legacyProposalMax(wib().y));
  }
  return max;
}

async function floorFor(s: Settings, kind: NumKind, series: string, period: string, reset: Reset) {
  const top = await getStore().peekSeq(series, period);
  if (top > 0) return { top, floor: 0 };
  const floor = await legacyFloor(s, s.numbering.shared ? ALL : [kind], reset);
  return { top: 0, floor };
}

/** Menerbitkan nomor dokumen dan mencatatnya di buku nomor. Format tanpa {NO} langsung dibentuk tanpa dicatat. */
export async function issueNumber(kind: NumKind, ctx: NumCtx): Promise<string> {
  const store = getStore();
  const s = await store.getSettings();
  const cfg = s.numbering.kinds[kind];
  if (!usesSeq(cfg.format)) return renderNumber(cfg, vars(ctx));
  const { series, reset } = seriesOf(s.numbering, kind);
  const period = periodOf(reset);
  const { floor } = await floorFor(s, kind, series, period, reset);
  const e = await store.issueSeq(series, period, floor, (n) => ({
    at: new Date().toISOString(),
    number: renderNumber(cfg, vars(ctx, n)),
    kind,
    projectId: ctx.p?.id,
    title: ctx.title ?? ctx.p?.title,
  }));
  return e.number;
}

/** Nomor yang akan keluar berikutnya, tanpa menerbitkannya (untuk pratinjau). */
export async function previewNumber(kind: NumKind, ctx: NumCtx = {}): Promise<string> {
  const s = await getStore().getSettings();
  const cfg = s.numbering.kinds[kind];
  if (!usesSeq(cfg.format)) return renderNumber(cfg, vars(ctx));
  const { series, reset } = seriesOf(s.numbering, kind);
  const { top, floor } = await floorFor(s, kind, series, periodOf(reset), reset);
  return renderNumber(cfg, vars(ctx, Math.max(top, floor) + 1));
}

export interface CounterRow {
  series: string;
  label: string;
  period: string;
  reset: Reset;
  last: number;
  next: number;
}

/** Penghitung yang sedang dipakai, untuk Pengaturan > Penomoran. */
export async function counters(s: Settings): Promise<CounterRow[]> {
  const rows: CounterRow[] = [];
  const kinds = NUM_KINDS.filter((x) => usesSeq(s.numbering.kinds[x.k].format));
  const groups = s.numbering.shared ? (kinds.length ? [{ series: "surat", label: "Nomor urut bersama (semua surat keluar)", kind: kinds[0].k }] : []) : kinds.map((x) => ({ series: x.k as string, label: x.label, kind: x.k }));
  for (const g of groups) {
    const { reset } = seriesOf(s.numbering, g.kind);
    const period = periodOf(reset);
    const { top, floor } = await floorFor(s, g.kind, g.series, period, reset);
    const last = Math.max(top, floor);
    rows.push({ series: g.series, label: g.label, period, reset, last, next: last + 1 });
  }
  return rows;
}
