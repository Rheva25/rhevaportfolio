import "server-only";
import { z } from "zod";
import { getStore } from "../store";
import { ask } from "../agents";
import { savedRun } from "../runs";
import { budgetLabel } from "../budget";
import { logAgent, log } from "../log";
import { rid } from "../ids";
import * as ops from "../ops";
import { modelName } from "../llm";
import type { Project, Settings } from "../types";
import type { Consult } from "../agents";
import type { DesignBrief, DesignFile, DesignState, MemberId, MemberRun } from "./types";
import { agentMeta } from "../agentMeta";
import { agentOn } from "../agentOn";
import { finalizeFiles, pushVersion } from "./files";
import { DEPENDS, MEMBER_BUDGET, answersText, applyBriefToPricing, capDesign, defaultStack, emptyDesign, memberText, trimChat } from "./logic";

// Ruang rancang di server: obrolan dengan PM, rangkuman ide, dan menerapkannya ke daftar pekerjaan.
// Semua panggilan AI memakai profil model "rancang" (lihat aiProfile.ts).

const list = (d: string) => z.array(z.string()).describe(d);

export const BriefSchema = z.object({
  stack: z.object({
    framework: z.string().describe("Framework dan bahasa, mis. Next.js, TypeScript, React, Tailwind CSS"),
    db: z.enum(["mysql", "firebase"]).describe("Database project: mysql atau firebase (Firestore)"),
    auth: z.string().describe("Cara login, mis. login sendiri atau Firebase Auth"),
    hosting: z.string(),
    storage: z.string().describe("Tempat menyimpan berkas unggahan, atau 'Tidak ada'"),
  }),
  goal: z.string().describe("Tujuan aplikasi dan masalah yang diselesaikan, 2-4 kalimat"),
  users: list("Pengguna dan perannya, satu butir per peran"),
  must: list("Fitur wajib"),
  later: list("Fitur yang bisa nanti"),
  flows: list("Alur utama, satu butir per alur"),
  rules: list("Aturan dan logika yang sudah disepakati Rheva"),
  open: list("Pertanyaan yang masih terbuka"),
  milestones: list("Usulan tahap kerja, berurutan"),
  items: z
    .array(
      z.object({
        title: z.string(),
        detail: z.string(),
        hours: z.number().describe("Perkiraan jam kerja coding"),
        milestone: z.number().int().describe("Indeks tahap di milestones, mulai 0"),
      }),
    )
    .describe("Usulan daftar pekerjaan"),
  outOfScope: list("Yang belum termasuk"),
});

const PmTurnSchema = z.object({
  reply: z.string().describe("Balasan untuk Rheva, singkat, maksimal dua pertanyaan"),
  brief: BriefSchema.describe("Rangkuman ide terbaru, lengkap termasuk bagian yang tidak berubah"),
});

const line = (label: string, xs: string[]) => (xs.length ? `${label}:\n${xs.map((x) => `- ${x}`).join("\n")}` : "");

/** Data project yang dibaca PM dan anggota unit. */
export function projectFacts(p: Project): string {
  const consult = savedRun<Consult>(p.agentRuns, "konsultan");
  const approved = ["disetujui", "berjalan", "selesai"].includes(p.stage);
  // Setelah disetujui yang dipakai isi proposal (tanpa nomor tahap per pekerjaan); sebelumnya daftar di editor harga.
  const items =
    approved && p.proposal
      ? p.proposal.items.map((it) => `${it.title}${it.detail ? ` (${it.detail})` : ""}: ${it.hours} jam`)
      : (p.pricing?.items ?? []).map((it) => `${it.title}${it.detail ? ` (${it.detail})` : ""}: ${it.hours} jam, tahap ${it.milestone + 1}`);
  const stages = approved && p.proposal ? p.proposal.milestones : (p.pricing?.milestones ?? []).map((m) => m.title);
  const outOfScope = (approved && p.proposal ? p.proposal.outOfScope : (p.pricing?.outOfScope ?? [])).filter(Boolean);
  return [
    `Project: ${p.title}`,
    `Client: ${p.client.name}${p.client.org ? `, ${p.client.org}` : ""}. Bahasa client: ${p.brief.lang === "en" ? "Inggris" : "Indonesia"}.`,
    `Kebutuhan dari client:\n${p.brief.what}`,
    p.brief.deadline ? `Kapan dibutuhkan: ${p.brief.deadline}` : "",
    p.brief.budget ? `Anggaran client: ${budgetLabel(p.brief.budget, "id")}` : "",
    ...p.questions.map((q) => `Pertanyaan ke client: ${q.text}\nJawaban client: ${q.answer ?? "(belum dijawab)"}`),
    p.analysis?.summary ? `Analisis awal: ${p.analysis.summary}` : "",
    consult ? line("Saran Konsultan untuk Rheva", consult.advice.map((a) => `${a.level}: ${a.text}`)) : "",
    items.length
      ? `Daftar pekerjaan ${approved ? "di proposal yang sudah disetujui client" : "sekarang (belum disetujui client)"}:\n${items.map((x, i) => `${i + 1}. ${x}`).join("\n")}\nTahap: ${stages.map((m, i) => `${i + 1}. ${m}`).join("; ")}`
      : "Belum ada daftar pekerjaan.",
    line("Belum termasuk", outOfScope),
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function briefText(b: DesignBrief): string {
  return [
    `Stack: ${b.stack.framework}; database ${b.stack.db === "firebase" ? "Firebase (Firestore)" : "MySQL"}; login ${b.stack.auth}; hosting ${b.stack.hosting}; berkas ${b.stack.storage}`,
    `Tujuan: ${b.goal}`,
    line("Pengguna dan peran", b.users),
    line("Fitur wajib", b.must),
    line("Fitur nanti", b.later),
    line("Alur utama", b.flows),
    line("Aturan dan logika yang disepakati", b.rules),
    line("Masih terbuka", b.open),
    line("Tahap", b.milestones.map((m, i) => `${i + 1}. ${m}`)),
    line("Usulan pekerjaan", b.items.map((it) => `${it.title}${it.detail ? ` (${it.detail})` : ""}: ${it.hours} jam, tahap ${it.milestone + 1}`)),
    line("Belum termasuk", b.outOfScope),
  ]
    .filter(Boolean)
    .join("\n\n");
}

async function mustProject(id: string) {
  const p = await getStore().getProject(id);
  if (!p) throw new ops.OpError("Project tidak ditemukan");
  return p;
}

/** Ruang rancang tersimpan terpisah dari project (store.getDesign), jadi daftar project tetap ringan. */
export async function loadDesign(id: string): Promise<DesignState> {
  return (await getStore().getDesign(id)) ?? emptyDesign();
}

/** Baca ruang rancang terbaru, ubah, batasi ukurannya, lalu simpan. */
export async function withDesign<T>(id: string, fn: (d: DesignState) => T | Promise<T>): Promise<T> {
  await mustProject(id);
  const d = await loadDesign(id);
  const out = await fn(d);
  await getStore().saveDesign(id, capDesign(d));
  return out;
}

export async function pmTurn(id: string, text: string): Promise<DesignState> {
  const msg = text.trim();
  if (!msg) throw new ops.OpError("Tulis dulu pesannya");
  if (msg.length > 6000) throw new ops.OpError("Pesannya terlalu panjang, maksimal 6000 karakter");
  const p = await mustProject(id);
  const d = await loadDesign(id);
  const now = new Date().toISOString();
  const history = [...trimChat(d.chat), { role: "rheva" as const, text: msg, at: now }];
  const user = [
    projectFacts(p),
    answersText(d),
    d.brief ? `Rangkuman ide terakhir${d.briefBy === "rheva" ? " (sudah diubah Rheva, ikuti ubahannya)" : ""}:\n${briefText(d.brief)}` : `Belum ada rangkuman. Stack bawaan Rheva: ${JSON.stringify(defaultStack())}`,
    `Percakapan terbaru:\n${history.map((m) => `${m.role === "rheva" ? "Rheva" : "PM"}: ${m.text}`).join("\n\n")}`,
    "Balas pesan terakhir Rheva, lalu kirim rangkuman ide terbaru yang lengkap.",
  ]
    .filter(Boolean)
    .join("\n\n---\n\n");
  const out = await ask("pm", PmTurnSchema, user, { ...MEMBER_BUDGET.pm, profile: "rancang" });
  return withDesign(id, (st) => {
    st.chat.push({ role: "rheva", text: msg, at: now }, { role: "pm", text: out.reply.trim(), at: new Date().toISOString() });
    st.brief = out.brief;
    st.briefAt = new Date().toISOString();
    st.briefBy = "pm";
    return st;
  });
}

export async function saveBrief(id: string, brief: DesignBrief): Promise<void> {
  const b = BriefSchema.parse(brief);
  await withDesign(id, (st) => {
    st.brief = b;
    st.briefAt = new Date().toISOString();
    st.briefBy = "rheva";
  });
}

export async function applyBrief(id: string, mode: "ganti" | "tambah"): Promise<void> {
  const p = await mustProject(id);
  const brief = (await loadDesign(id)).brief;
  if (!brief) throw new ops.OpError("Belum ada rangkuman. Ngobrol dulu sama PM.");
  const s: Settings = await getStore().getSettings();
  const base = p.pricing ?? ops.blankPricing(s, p.brief.lang);
  await ops.savePricing(id, applyBriefToPricing(brief, base, mode, () => rid(6)));
  await log("rheva", `Menerapkan rangkuman ide ke daftar pekerjaan ${p.title} (${mode === "ganti" ? "ganti semua" : "tambahkan"})`, p.id);
}


// ---------- Unit Prompt Engineer ----------

const MarkdownSchema = z.object({ markdown: z.string().describe("Hasil kerjamu dalam markdown") });
const LogicSchema = z.object({
  markdown: z.string().describe("Peran dan hak akses, alur, aturan bisnis, kasus pinggir, kriteria selesai, dalam markdown"),
  questions: z.array(z.string()).describe("Pertanyaan untuk Rheva yang jawabannya mengubah kode, maksimal 10. Jangan ulangi yang sudah dijawab"),
});
const FilesSchema = z.object({
  files: z
    .array(z.object({ name: z.string().describe("AGENTS.md, CLAUDE.md, tahap-1.md, tahap-2.md, …, firestore.rules, storage.rules"), content: z.string() }))
    .describe("Berkas final"),
});

const MEMBER_TASK: Record<MemberId, string> = {
  lg: "Susun logika dan alur aplikasi ini.",
  db: "Rancang struktur database sesuai stack project.",
  ux: "Susun arah UI/UX dan rancangan tiap halaman.",
  km: "Susun aturan keamanan aplikasi ini.",
  pe: "Susun berkas final dari semua hasil di atas.",
};

export async function runMember(id: string, m: MemberId): Promise<MemberRun> {
  const p = await mustProject(id);
  const d = await loadDesign(id);
  if (!d.brief) throw new ops.OpError("Ngobrol dulu sama PM sampai ada rangkuman ide");
  const s = await getStore().getSettings();
  const deps = DEPENDS[m].map((x) => {
    const r = d.runs[x];
    const name = agentMeta(x).name;
    if (!agentOn(s, x)) return `## ${name}\n(Tidak bekerja: dimatikan di Staf AI. Bagian ini belum dirancang.)`;
    return r ? `## ${name}\n${memberText(r)}` : `## ${name}\n(Belum dijalankan. Bagian ini belum dirancang.)`;
  });
  const approved = ["disetujui", "berjalan", "selesai"].includes(p.stage);
  const user = [
    projectFacts(p),
    `Rangkuman ide (disepakati bersama Rheva):\n${briefText(d.brief)}`,
    answersText(d),
    approved ? "" : "Catatan: proposal belum disetujui client, jadi daftar pekerjaan masih bisa berubah.",
    deps.length ? `Hasil anggota unit yang kamu baca:\n\n${deps.join("\n\n")}` : "",
    MEMBER_TASK[m],
  ]
    .filter(Boolean)
    .join("\n\n---\n\n");
  const model = modelName("rancang");
  const at = new Date().toISOString();
  let next: MemberRun;
  let files: DesignFile[] | undefined;
  if (m === "lg") {
    const out = await ask("lg", LogicSchema, user, { ...MEMBER_BUDGET.lg, profile: "rancang" });
    const known = new Map((d.runs.lg?.questions ?? []).map((q) => [q.text.trim().toLowerCase(), q.id]));
    const questions = out.questions.map((text) => ({ id: known.get(text.trim().toLowerCase()) ?? rid(6), text: text.trim() })).filter((q) => q.text);
    next = { at, model, markdown: out.markdown, questions };
  } else if (m === "pe") {
    const out = await ask("pe", FilesSchema, user, { ...MEMBER_BUDGET.pe, profile: "rancang" });
    try {
      files = finalizeFiles(out.files, d.brief.stack.db);
    } catch (e) {
      throw new ops.OpError((e as Error).message);
    }
    next = { at, model, markdown: files.map((f) => `- ${f.name} (${f.content.length.toLocaleString("id-ID")} karakter)`).join("\n") };
  } else {
    const out = await ask(m, MarkdownSchema, user, { ...MEMBER_BUDGET[m], profile: "rancang" });
    next = { at, model, markdown: out.markdown };
  }
  await withDesign(id, (st) => {
    st.runs[m] = next;
    if (files) {
      const v = pushVersion(st, files, at);
      st.files = v.files;
      st.versions = v.versions;
    }
  });
  await logAgent(m, `${agentMeta(m).name} selesai untuk ${p.title}`, p.id);
  return next;
}

export async function saveMemberEdit(id: string, m: MemberId, markdown: string): Promise<void> {
  await withDesign(id, (st) => {
    const r = st.runs[m];
    if (!r) throw new ops.OpError("Belum ada hasil untuk diubah");
    r.edited = markdown.slice(0, 200000);
    r.editedAt = new Date().toISOString();
  });
}

/** Menyimpan jawaban beserta teks pertanyaannya, supaya tetap terkirim walaupun LG diulang. */
export async function saveAnswers(id: string, answers: Record<string, string>): Promise<void> {
  await withDesign(id, (st) => {
    const qs = st.runs.lg?.questions ?? [];
    for (const [k, v] of Object.entries(answers)) {
      const q = qs.find((x) => x.id === k)?.text ?? st.answers[k]?.q;
      if (!q) continue;
      st.answers[k] = { q, a: String(v ?? "").slice(0, 4000) };
    }
  });
}
