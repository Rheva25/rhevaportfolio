// Logika murni Ruang rancang. Hanya impor tipe, supaya bisa diuji langsung dengan node --test.
import type { Pricing, WorkItem } from "../types";
import type { ChatMsg, DesignBrief, DesignState, MemberId, MemberRun, Stack } from "./types";

export const MEMBER_ORDER: MemberId[] = ["lg", "db", "ux", "km", "pe"];

/** Anggota yang hasilnya dibaca tiap anggota unit. */
export const DEPENDS: Record<MemberId, MemberId[]> = { lg: [], db: ["lg"], ux: ["lg"], km: ["lg", "db"], pe: ["lg", "db", "ux", "km"] };

/** Stack bawaan Rheva; PM dan Rheva bisa mengubahnya per project. */
export function defaultStack(): Stack {
  return {
    framework: "Next.js, TypeScript, React, Tailwind CSS",
    db: "mysql",
    auth: "Login sendiri (email dan kata sandi)",
    hosting: "Vercel",
    storage: "Belum ditentukan",
  };
}

export function emptyDesign(): DesignState {
  return { chat: [], answers: {}, runs: {}, versions: [] };
}

/** Pesan terakhir yang dikirim ke PM; yang lebih lama diwakili rangkuman. */
export function trimChat(chat: ChatMsg[], n = 20): ChatMsg[] {
  return chat.slice(-n);
}

/** Teks hasil anggota yang dipakai anggota berikutnya: versi ubahan Rheva kalau ada. */
export function memberText(run: MemberRun): string {
  return run.edited ?? run.markdown;
}

const effective = (r: MemberRun) => r.editedAt ?? r.at;

/** Anggota yang hasilnya lebih lama dari salah satu hasil yang ia baca, jadi perlu diulang. */
export function staleMembers(runs: DesignState["runs"]): MemberId[] {
  return MEMBER_ORDER.filter((m) => {
    const r = runs[m];
    if (!r) return false;
    return DEPENDS[m].some((d) => {
      const dr = runs[d];
      return dr ? effective(dr) > r.at : false;
    });
  });
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * Rangkuman ide ke daftar pekerjaan. Tarif, cadangan risiko, PPN, termin, dan ringkasan proposal tidak disentuh.
 * "ganti": pekerjaan, tahap, dan yang belum termasuk diganti isi rangkuman (tahap kosong = tahap lama dipakai).
 * "tambah": tahap baru ditambahkan tanpa dobel, pekerjaan rangkuman ditambahkan di belakang, yang belum termasuk digabung.
 */
export function applyBriefToPricing(brief: DesignBrief, base: Pricing, mode: "ganti" | "tambah", newId: () => string): Pricing {
  const briefTitles = brief.milestones.map((t) => t.trim()).filter(Boolean);
  let milestones = mode === "ganti" ? (briefTitles.length ? briefTitles.map((title) => ({ id: newId(), title })) : base.milestones.map((m) => ({ ...m }))) : base.milestones.map((m) => ({ ...m }));
  if (mode === "tambah") {
    for (const title of briefTitles) if (!milestones.some((m) => norm(m.title) === norm(title))) milestones = [...milestones, { id: newId(), title }];
  }
  if (!milestones.length) milestones = [{ id: newId(), title: "Pengerjaan" }];
  // Indeks tahap di rangkuman → indeks di daftar tahap hasil.
  const map = (i: number) => {
    const title = briefTitles[Math.min(Math.max(0, Math.round(Number(i) || 0)), briefTitles.length - 1)];
    const at = title === undefined ? -1 : milestones.findIndex((m) => norm(m.title) === norm(title));
    return at >= 0 ? at : Math.min(Math.max(0, Math.round(Number(i) || 0)), milestones.length - 1);
  };
  const fresh: WorkItem[] = brief.items
    .filter((it) => it.title.trim())
    .map((it) => {
      const hours = Math.max(0, Number(it.hours) || 0);
      return { id: newId(), title: it.title.trim(), detail: it.detail?.trim() || undefined, hours, aiHours: hours, milestone: map(it.milestone) };
    });
  const items = mode === "ganti" ? fresh : [...base.items.map((x) => ({ ...x })), ...fresh];
  const out = brief.outOfScope.map((x) => x.trim()).filter(Boolean);
  const outOfScope = mode === "ganti" ? out : [...base.outOfScope, ...out.filter((x) => !base.outOfScope.some((y) => norm(y) === norm(x)))];
  return { ...base, milestones, items, outOfScope };
}

/**
 * Batas tiap panggilan. Claude tanpa streaming menolak max_tokens di atas ±21.333 (SDK), dan satu aksi server
 * di Vercel maksimal 300 detik, jadi semuanya di bawah 21.000 dengan effort "medium".
 */
export const MEMBER_BUDGET: Record<MemberId | "pm", { effort: "low" | "medium" | "high"; maxTokens: number }> = {
  pm: { effort: "medium", maxTokens: 8000 },
  lg: { effort: "medium", maxTokens: 12000 },
  db: { effort: "medium", maxTokens: 12000 },
  ux: { effort: "medium", maxTokens: 12000 },
  km: { effort: "medium", maxTokens: 12000 },
  pe: { effort: "medium", maxTokens: 20000 },
};

/**
 * Anggota yang perlu dijalankan "Jalankan semua": yang belum jalan atau basi, ditambah semua yang membaca
 * hasil mereka (karena hasil itu akan berubah). Urutan tetap MEMBER_ORDER; yang dimatikan dilewati.
 */
export function planRun(runs: DesignState["runs"], off: string[]): MemberId[] {
  const need = new Set<MemberId>(MEMBER_ORDER.filter((m) => !runs[m] || staleMembers(runs).includes(m)));
  for (const m of MEMBER_ORDER) if (DEPENDS[m].some((d) => need.has(d))) need.add(m);
  return MEMBER_ORDER.filter((m) => need.has(m) && !off.includes(m));
}

/** Jawaban Rheva untuk dikirim ke AI: semua yang sudah dijawab, lalu pertanyaan LG sekarang yang belum dijawab. */
export function answersText(d: DesignState): string {
  const done = Object.values(d.answers).filter((x) => x.a.trim());
  const open = (d.runs.lg?.questions ?? []).filter((q) => !d.answers[q.id]?.a.trim());
  if (!done.length && !open.length) return "";
  return [
    "Keputusan logika dari Rheva:",
    ...done.map((x) => `- ${x.q}\n  Jawaban Rheva: ${x.a.trim()}`),
    ...open.map((q) => `- Belum diputuskan: ${q.text}`),
  ].join("\n");
}

const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n) : s);
const TEXT_MAX = 60000;

/** Batas ukuran data ruang rancang supaya tidak membengkak (Firestore maksimal 1 MiB per dokumen). */
export function capDesign(d: DesignState): DesignState {
  const runs: DesignState["runs"] = {};
  for (const m of MEMBER_ORDER) {
    const r = d.runs[m];
    if (r) runs[m] = { ...r, markdown: cut(r.markdown, TEXT_MAX), ...(r.edited !== undefined ? { edited: cut(r.edited, TEXT_MAX) } : {}) };
  }
  const capList = (l: { name: string; content: string }[]) => l.map((f) => ({ ...f, content: cut(f.content, TEXT_MAX) }));
  return {
    ...d,
    chat: d.chat.slice(-300),
    runs,
    files: d.files ? { ...d.files, list: capList(d.files.list) } : undefined,
    versions: d.versions.slice(0, 3).map((v) => ({ ...v, list: capList(v.list) })),
  };
}
