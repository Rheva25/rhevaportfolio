// Aturan alur: label tahap, hal yang menunggu keputusan Rheva, dan kolom papan kerja.
import type { Lang, Payment, Project, Settings, Stage } from "./types";
import { calc } from "./pricing";

export const STAGE_LABEL: Record<Stage, string> = {
  masuk: "Dianalisis AI",
  review: "Perlu harga",
  tanya: "Menunggu jawaban client",
  proposal: "Proposal terkirim",
  revisi: "Client minta perubahan",
  disetujui: "Disetujui, belum mulai",
  berjalan: "Dikerjakan",
  selesai: "Selesai",
  ditolak: "Tidak diambil",
};

export const STAGE_TONE: Record<Stage, "blue" | "ok" | "warn" | "bad" | ""> = {
  masuk: "",
  review: "warn",
  tanya: "",
  proposal: "blue",
  revisi: "warn",
  disetujui: "warn",
  berjalan: "blue",
  selesai: "ok",
  ditolak: "bad",
};

export const IS_REQUEST: Stage[] = ["masuk", "review", "tanya", "proposal", "revisi", "ditolak"];
export const IS_PROJECT: Stage[] = ["disetujui", "berjalan", "selesai"];

/** Posisi di bar tahap yang dilihat client (0..5). */
export function clientStep(stage: Stage): number {
  switch (stage) {
    case "masuk":
      return 0;
    case "review":
    case "tanya":
    case "revisi":
      return 1;
    case "proposal":
      return 2;
    case "disetujui":
      return 3;
    case "berjalan":
      return 4;
    case "selesai":
      return 5;
    default:
      return 1;
  }
}

export const CLIENT_STEPS: Record<Lang, string[]> = {
  id: ["Kebutuhan masuk", "Ditinjau", "Proposal dikirim", "Disetujui", "Dikerjakan", "Selesai"],
  en: ["Request received", "Reviewed", "Proposal sent", "Approved", "In progress", "Done"],
};

export function planOf(p: Project, s: Settings) {
  const id = p.pricing?.planId ?? s.defaultPlanId;
  return s.plans.find((x) => x.id === id) ?? s.plans[0];
}

/** Nilai project: proposal yang sudah dikirim, atau draf harga kalau belum. */
export function projectValue(p: Project, s: Settings): number {
  if (p.proposal) {
    const extra = p.changes.filter((c) => c.status === "disetujui").reduce((a, c) => a + (c.amount ?? 0), 0);
    return p.proposal.total + extra;
  }
  if (p.pricing) return calc(p.pricing, planOf(p, s)).total;
  return 0;
}

export function paidTotal(p: Project): number {
  return p.payments.filter((x) => x.status === "lunas").reduce((a, x) => a + (x.paidAmount ?? x.amount), 0);
}

export function estHours(p: Project): number {
  if (p.milestones.length) return p.milestones.reduce((a, m) => a + m.estHours, 0);
  return p.pricing?.items.reduce((a, i) => a + i.hours, 0) ?? 0;
}

export function loggedHours(p: Project): number {
  return p.hours.reduce((a, h) => a + h.hours, 0);
}

/** Nilai kontrak sebelum PPN dibagi jam (jam tercatat kalau sudah melewati estimasi). */
export function effectiveRate(p: Project): number {
  if (!p.proposal) return 0;
  const ppn = 1 + (p.proposal.ppnPct ?? p.pricing?.ppnPct ?? 11) / 100;
  const extra = p.changes.filter((c) => c.status === "disetujui").reduce((a, c) => a + Math.round((c.amount ?? 0) / ppn), 0);
  const hours = Math.max(loggedHours(p), estHours(p));
  return hours ? (p.proposal.subtotal + extra) / hours : 0;
}

/** Jam yang tersisa: estimasi milestone yang belum selesai, dikurangi jam yang sudah tercatat di milestone itu. */
export function remainingHours(p: Project): number {
  if (p.stage === "selesai") return 0;
  if (!p.milestones.length) return estHours(p);
  return p.milestones
    .filter((m) => m.status !== "selesai")
    .reduce((a, m) => {
      const used = p.hours.filter((h) => h.milestoneId === m.id).reduce((x, h) => x + h.hours, 0);
      return a + Math.max(0, m.estHours - used);
    }, 0);
}

export function progress(p: Project): number {
  if (!p.milestones.length) return 0;
  const tot = estHours(p) || 1;
  const done = p.milestones.filter((m) => m.status === "selesai").reduce((a, m) => a + m.estHours, 0);
  const half = p.milestones.filter((m) => m.status === "jalan").reduce((a, m) => a + m.estHours / 2, 0);
  return Math.min(1, (done + half) / tot);
}

/** Termin yang sudah boleh ditagih tetapi belum ditagih. */
export function dueToInvoice(p: Project): Payment[] {
  if (!["disetujui", "berjalan", "selesai"].includes(p.stage)) return [];
  return p.payments.filter((x) => {
    if (x.status !== "belum") return false;
    if (x.changeId) {
      const c = p.changes.find((c) => c.id === x.changeId);
      return Boolean(c && c.status === "disetujui" && x.trigger === null);
    }
    if (x.trigger === null) return true;
    const m = p.milestones[x.trigger];
    return Boolean(m && m.status === "selesai");
  });
}

export type DecisionKind = "harga" | "revisi" | "mulai" | "transfer" | "tagih" | "telat" | "perubahan" | "jawaban";

export interface Decision {
  kind: DecisionKind;
  projectId: string;
  title: string;
  client: string;
  text: string;
  amount: number;
  cta: string;
  at: string;
  /** Termin yang dimaksud, supaya kartu bisa langsung membuka form catat pembayarannya. */
  paymentId?: string;
}

export const DECISION_META: Record<DecisionKind, { label: string; icon: string; tone: string }> = {
  harga: { label: "Tentukan harga", icon: "Rp", tone: "price" },
  revisi: { label: "Revisi proposal", icon: "Rv", tone: "price" },
  jawaban: { label: "Client menjawab", icon: "Jw", tone: "change" },
  mulai: { label: "Proposal disetujui", icon: "Ok", tone: "pay" },
  transfer: { label: "Cek transfer", icon: "Tf", tone: "pay" },
  tagih: { label: "Kirim tagihan", icon: "Tg", tone: "bill" },
  telat: { label: "Tagihan lewat jatuh tempo", icon: "!", tone: "bill" },
  perubahan: { label: "Harga perubahan", icon: "Pr", tone: "change" },
};

export function decisions(projects: Project[], s: Settings): Decision[] {
  const out: Decision[] = [];
  for (const p of projects) {
    const who = p.client.org || p.client.name;
    if (p.stage === "review" && p.analysis) {
      const h = p.pricing?.items.reduce((a, i) => a + i.hours, 0) ?? 0;
      out.push({
        kind: "harga",
        projectId: p.id,
        title: p.title,
        client: who,
        text: `AI memperkirakan ${h} jam${p.analysis.questions.length ? ` dan punya ${p.analysis.questions.length} pertanyaan untuk client` : ""}. Cek harganya lalu kirim proposal.`,
        amount: projectValue(p, s),
        cta: "Cek dan kirim",
        at: p.analysis.at,
      });
    }
    if (p.stage === "revisi" && p.revisionNote) {
      out.push({
        kind: "revisi",
        projectId: p.id,
        title: p.title,
        client: who,
        text: `"${clip(p.revisionNote.text, 110)}"`,
        amount: projectValue(p, s),
        cta: "Ubah proposal",
        at: p.revisionNote.at,
      });
    }
    if (p.stage === "tanya" && p.questions.length && p.questions.every((q) => q.answer)) {
      out.push({
        kind: "jawaban",
        projectId: p.id,
        title: p.title,
        client: who,
        text: "Semua pertanyaan sudah dijawab. Baca jawabannya, lalu lanjutkan ke harga.",
        amount: projectValue(p, s),
        cta: "Baca jawaban",
        at: p.questions[p.questions.length - 1].answeredAt ?? p.updatedAt,
      });
    }
    if (p.stage === "disetujui") {
      out.push({
        kind: "mulai",
        projectId: p.id,
        title: p.title,
        client: who,
        text: `Disetujui oleh ${p.approval?.name ?? "client"}. Mulai project dan kirim tagihan termin 1.`,
        amount: p.payments[0]?.amount ?? 0,
        cta: "Mulai project",
        at: p.approval?.at ?? p.updatedAt,
      });
    }
    for (const x of p.payments) {
      if (x.status === "ditagih" && !x.clientMarkedAt && isOverdue(x)) {
        out.push({
          kind: "telat",
          projectId: p.id,
          title: p.title,
          client: who,
          text: `${x.invoiceNo ? x.invoiceNo + ", " : ""}${x.label.split(",")[0].toLowerCase()} lewat jatuh tempo ${overdueDays(x)} hari. Ingatkan client atau cek mutasi.`,
          amount: x.amount,
          cta: "Buka project",
          at: x.dueAt ?? p.updatedAt,
        });
      }
      if (x.status === "ditagih" && x.clientMarkedAt) {
        out.push({
          kind: "transfer",
          projectId: p.id,
          title: p.title,
          client: who,
          text: `Client bilang sudah transfer ${x.label.split(",")[0].toLowerCase()}. Cek mutasi rekening, lalu catat.`,
          amount: x.amount,
          cta: "Catat pembayaran",
          at: x.clientMarkedAt,
          paymentId: x.id,
        });
      }
    }
    if (p.stage === "berjalan" || p.stage === "selesai") {
      for (const x of dueToInvoice(p)) {
        out.push({
          kind: "tagih",
          projectId: p.id,
          title: p.title,
          client: who,
          text: `${x.label.split(",")[0]} sudah bisa ditagih. AI sudah menyiapkan emailnya.`,
          amount: x.amount,
          cta: "Kirim tagihan",
          at: p.updatedAt,
        });
      }
    }
    for (const c of p.changes) {
      if (c.status === "dihitung") {
        out.push({
          kind: "perubahan",
          projectId: p.id,
          title: p.title,
          client: who,
          text: `${c.title ?? "Permintaan perubahan"}: AI memperkirakan ${c.hours ?? 0} jam tambahan.`,
          amount: c.amount ?? 0,
          cta: "Cek harga",
          at: c.at,
        });
      }
    }
  }
  return out.sort((a, b) => a.at.localeCompare(b.at));
}

export const BOARD_COLS: { title: string; color: string; stages: Stage[] }[] = [
  { title: "Request masuk", color: "#A3ABB8", stages: ["masuk", "review", "tanya"] },
  { title: "Proposal", color: "#0085FF", stages: ["proposal", "revisi"] },
  { title: "Disetujui", color: "#9A5B00", stages: ["disetujui"] },
  { title: "Dikerjakan", color: "#0E9F8E", stages: ["berjalan"] },
  { title: "Selesai", color: "#12805A", stages: ["selesai"] },
];

export function clip(s: string, n: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t;
}

export function clientName(p: Project): string {
  return p.client.org || p.client.name;
}

// ---------- Jatuh tempo, pengeluaran, margin ----------

export function isOverdue(x: Payment, now = Date.now()): boolean {
  return x.status === "ditagih" && Boolean(x.dueAt) && new Date(x.dueAt!).getTime() < now;
}

export function overdueDays(x: Payment, now = Date.now()): number {
  return x.dueAt ? Math.max(0, Math.floor((now - new Date(x.dueAt).getTime()) / 86400000)) : 0;
}

export function expensesTotal(p: Project): number {
  return (p.expenses ?? []).reduce((a, e) => a + e.amount, 0);
}

/** Uang masuk dikurangi PPN, karena PPN bukan penghasilan. */
export function netReceived(p: Project, defaultPpn: number): number {
  const ppn = p.proposal?.ppnPct ?? p.pricing?.ppnPct ?? defaultPpn;
  return p.payments.filter((x) => x.status === "lunas").reduce((a, x) => a + (x.paidAmount ?? x.amount), 0) / (1 + ppn / 100);
}
