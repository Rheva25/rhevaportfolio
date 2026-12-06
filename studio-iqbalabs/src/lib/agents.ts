import "server-only";
import { z } from "zod";
import { getStore } from "./store";
import { aiConfigured, errorText, generate } from "./llm";
import { logAgent } from "./log";
import { OpError } from "./ops";
import { budgetLabel } from "./budget";
import { calc } from "./pricing";
import { clientName, estHours, expensesTotal, isOverdue, loggedHours, netReceived, overdueDays, paidTotal, planOf, progress, projectValue } from "./flow";
import { summary as financeSummary } from "./analytics";
import type { Pricing, Project, Settings } from "./types";
import { agentMeta, type AgentId } from "./agentMeta";
import { agentOn } from "./agentOn";
import type { AiProfile } from "./aiProfile";

// AI pembantu Rheva (tujuh administrasi, enam di Ruang rancang). Masing-masing hanya menyusun saran atau draf.
// Keputusan, terutama soal uang dan harga, selalu tetap di tangan Rheva.


const BASE = `Kamu adalah bagian dari tim AI di Iqbalabs, studio software milik Rheva. Rheva bekerja sendiri: ia merancang aplikasinya, membangunnya dengan bantuan alat AI coding, dan memeriksa semua kodenya sendiri sebelum dipakai. Kliennya sekolah, instansi, dan usaha kecil-menengah di Indonesia. Kamu hanya menyusun saran dan draf. Semua keputusan, terutama soal uang dan harga, ada di Rheva. Jangan mengarang fakta atau angka yang tidak ada di data.`;

export async function ask<T>(id: AgentId, schema: z.ZodType<T>, user: string, o: { effort: "low" | "medium" | "high"; maxTokens?: number; profile?: AiProfile } = { effort: "medium" }) {
  const meta = agentMeta(id);
  const s = await getStore().getSettings();
  if (!agentOn(s, id)) throw new OpError(`${meta.name} sedang dimatikan. Nyalakan lagi di halaman Staf AI.`);
  if (!aiConfigured(o.profile)) throw new OpError(o.profile ? "Key AI untuk Ruang rancang belum cocok. Cek AI_PROVIDER_RANCANG dan key-nya di environment." : "Key AI belum diatur. Isi GEMINI_API_KEY atau ANTHROPIC_API_KEY di environment, lalu coba lagi.");
  const custom = s.ai.agents?.[id]?.instruction?.trim();
  const notes = s.ai.notes?.trim();
  const system = [BASE, `Peranmu: ${meta.name}.\n${meta.rules}`, custom ? `Instruksi tambahan dari Rheva untuk peranmu (ikuti, tetapi jangan melanggar aturan di atas):\n${custom}` : "", notes ? `Catatan umum dari Rheva untuk semua AI:\n${notes}` : ""]
    .filter(Boolean)
    .join("\n\n");
  try {
    return (await generate(schema, { system, user, effort: o.effort, maxTokens: o.maxTokens ?? 6000, profile: o.profile })).data;
  } catch (e) {
    throw new OpError(errorText(e));
  }
}

const lang = (p: Project) => (p.brief.lang === "en" ? "Inggris" : "Indonesia");
const itemsText = (pr: Pricing) => pr.items.map((it, i) => `${i + 1}. ${it.title}${it.detail ? ` (${it.detail})` : ""}: ${it.hours} jam, tahap ${it.milestone + 1}`).join("\n");

async function saveProject(p: Project) {
  p.updatedAt = new Date().toISOString();
  await getStore().saveProject(p);
}

async function remember(p: Project, key: string, data: unknown) {
  const fresh = (await getStore().getProject(p.id)) ?? p;
  fresh.agentRuns = { ...(fresh.agentRuns ?? {}), [key]: { at: new Date().toISOString(), data } };
  await saveProject(fresh);
}

async function rememberGlobal(key: string, data: unknown) {
  const s = await getStore().getSettings();
  s.ai.runs = { ...(s.ai.runs ?? {}), [key]: { at: new Date().toISOString(), data } };
  await getStore().saveSettings(s);
}

async function mustProject(id: string) {
  const p = await getStore().getProject(id);
  if (!p) throw new OpError("Project tidak ditemukan");
  return p;
}

// ---------- 1. Penyusun harga ----------

const PriceAdviceSchema = z.object({
  items: z.array(z.object({ no: z.number().describe("Nomor pekerjaan, mulai dari 1, sesuai daftar"), hours: z.number().describe("Jam yang menurutmu masuk akal"), why: z.string().describe("Alasan satu kalimat") })),
  contingencyPct: z.number().describe("Cadangan risiko yang disarankan, dalam persen"),
  contingencyWhy: z.string(),
  budgetNote: z.string().describe("Apakah total masuk ke anggaran client. Kosongkan kalau anggaran tidak diketahui"),
  watch: z.array(z.string()).describe("Hal yang bisa membuat estimasi meleset, maksimal 3"),
});
export type PriceAdvice = z.infer<typeof PriceAdviceSchema>;

export async function priceAdvice(id: string, pricing: Pricing): Promise<PriceAdvice> {
  const p = await mustProject(id);
  const s = await getStore().getSettings();
  const all = await getStore().listProjects();
  const done = all.filter((x) => x.stage === "selesai" && x.id !== p.id && estHours(x) > 0 && loggedHours(x) > 0);
  const calib = done.length ? `Riwayat ${done.length} project selesai: jam tercatat dibanding estimasi rata-rata ${(done.reduce((a, x) => a + loggedHours(x), 0) / done.reduce((a, x) => a + estHours(x), 0)).toFixed(2)}x.` : "Belum ada riwayat project selesai sebagai pembanding.";
  const b = calc(pricing, planOf(p, s), p.brief.lang);
  const user = [
    `Kebutuhan client:\n${p.brief.what}`,
    p.brief.deadline ? `Kapan dibutuhkan: ${p.brief.deadline}` : "",
    p.brief.budget ? `Anggaran client: ${budgetLabel(p.brief.budget, "id")}` : "Anggaran client: tidak disebut",
    `Daftar pekerjaan sekarang:\n${itemsText(pricing)}`,
    `Total ${b.hours} jam, tarif Rp ${Math.round(pricing.rate).toLocaleString("id-ID")} per jam, cadangan risiko ${pricing.contingencyPct}%, total untuk client Rp ${Math.round(b.total).toLocaleString("id-ID")} termasuk PPN.`,
    calib,
  ]
    .filter(Boolean)
    .join("\n\n");
  const out = await ask("harga", PriceAdviceSchema, user, { effort: "medium" });
  await logAgent("harga", `Memeriksa harga ${p.title}`, p.id, "Saran menunggu kamu");
  return out;
}

// ---------- 2. Pembuat proposal ----------

const ProposalTextSchema = z.object({
  summary: z.string().describe("Ringkasan proposal, 3 sampai 5 kalimat, dalam bahasa client"),
  outOfScope: z.array(z.string()).describe("Hal yang belum termasuk, dalam bahasa client, maksimal 6"),
});
export type ProposalText = z.infer<typeof ProposalTextSchema>;

export async function writeProposal(id: string, pricing: Pricing): Promise<ProposalText> {
  const p = await mustProject(id);
  const user = [
    `Bahasa client: ${lang(p)}`,
    `Client: ${p.client.name}${p.client.org ? ` (${p.client.org})` : ""}`,
    `Kebutuhan client:\n${p.brief.what}`,
    ...p.questions.filter((q) => q.answer).map((q) => `Pertanyaan: ${q.text}\nJawaban client: ${q.answer}`),
    `Daftar pekerjaan:\n${itemsText(pricing)}`,
    `Tahap kerja: ${pricing.milestones.map((m, i) => `${i + 1}. ${m.title}`).join("; ")}`,
    pricing.weeks ? `Perkiraan lama pengerjaan: ${pricing.weeks} minggu` : "",
    pricing.outOfScope.filter(Boolean).length ? `Daftar belum termasuk sekarang:\n${pricing.outOfScope.filter(Boolean).join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
  const out = await ask("proposal", ProposalTextSchema, user, { effort: "medium" });
  await logAgent("proposal", `Menulis ringkasan proposal ${p.title}`, p.id, "Cek dan ubah sebelum dikirim");
  return out;
}

// ---------- 3. Konsultan ----------

const ConsultSchema = z.object({
  readiness: z.enum(["siap", "perlu_tanya"]),
  readinessNote: z.string().describe("Satu atau dua kalimat alasan, untuk Rheva"),
  questions: z.array(z.string()).describe("Pertanyaan untuk client dalam bahasa client, maksimal 5. Kosong kalau sudah jelas"),
  advice: z.array(z.object({ level: z.enum(["penting", "saran"]), text: z.string() })).describe("Masukan untuk Rheva, maksimal 6"),
});
export type Consult = z.infer<typeof ConsultSchema> & { at?: string };

export async function consult(id: string): Promise<Consult> {
  const p = await mustProject(id);
  const a = p.analysis;
  const user = [
    `Bahasa client: ${lang(p)}`,
    `Client: ${p.client.name}${p.client.org ? ` (${p.client.org})` : ""}`,
    `Kebutuhan:\n${p.brief.what}`,
    p.brief.deadline ? `Kapan dibutuhkan: ${p.brief.deadline}` : "",
    p.brief.budget ? `Anggaran client: ${budgetLabel(p.brief.budget, "id")}` : "",
    ...p.questions.map((q) => `Pertanyaan yang sudah diajukan: ${q.text}\nJawaban: ${q.answer ?? "(belum dijawab)"}`),
    a ? `Analisis yang sudah ada: ${a.summary}\nPekerjaan: ${a.items.map((i) => `${i.title} ${i.hours} jam`).join("; ")}\nRisiko: ${a.risks.map((r) => r.text).join("; ")}` : "",
    p.pricing ? `Draf harga sekarang: ${p.pricing.items.reduce((x, i) => x + i.hours, 0)} jam` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
  const out = await ask("konsultan", ConsultSchema, user, { effort: "high", maxTokens: 8000 });
  await remember(p, "konsultan", out);
  await logAgent("konsultan", `Menilai kebutuhan ${p.title}: ${out.readiness === "siap" ? "sudah jelas" : `${out.questions.length} pertanyaan`}`, p.id);
  return out;
}

// ---------- 4. Penganalisa keuangan ----------

const FinanceSchema = z.object({
  headline: z.string().describe("Satu kalimat kesimpulan"),
  insights: z.array(z.object({ level: z.enum(["baik", "perhatian", "bahaya"]), text: z.string() })).describe("Temuan, maksimal 6"),
  actions: z.array(z.string()).describe("Langkah konkret berikutnya, maksimal 4"),
});
export type FinanceReview = z.infer<typeof FinanceSchema> & { at?: string };

const rp = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");

export async function financeReview(): Promise<FinanceReview> {
  const [projects, s] = await Promise.all([getStore().listProjects(), getStore().getSettings()]);
  const sm = financeSummary(projects, s);
  const real = projects.filter((p) => p.approval);
  const overdue = real.flatMap((p) => p.payments.filter((x) => isOverdue(x)).map((x) => `${x.invoiceNo ?? x.label} ${clientName(p)} ${rp(x.amount)} telat ${overdueDays(x)} hari`));
  const net = projects.reduce((a, p) => a + netReceived(p, s.ppnPct), 0);
  const spent = projects.reduce((a, p) => a + expensesTotal(p), 0);
  const rows = real.map((p) => {
    const est = estHours(p);
    const used = loggedHours(p);
    return `- ${p.title} (${clientName(p)}), ${p.stage}: nilai ${rp(projectValue(p, s))}, diterima ${rp(paidTotal(p))}, pengeluaran ${rp(expensesTotal(p))}, jam ${used}/${est}`;
  });
  const user = [
    `Target pemasukan bulanan: ${s.monthlyTarget ? rp(s.monthlyTarget) : "belum diatur"}. Tarif per jam standar ${rp(s.rate)}.`,
    `Diterima tahun ini ${rp(sm.paidYear)}, bulan ini ${rp(sm.paidThisMonth)}. Ditagih belum dibayar ${rp(sm.receivable)}. Siap ditagih tapi belum ditagih ${rp(sm.unbilled)}.`,
    `Pendapatan bersih (tanpa PPN) ${rp(net)}, pengeluaran project ${rp(spent)}, margin ${rp(net - spent)}.`,
    overdue.length ? `Tagihan telat:\n${overdue.join("\n")}` : "Tidak ada tagihan telat.",
    rows.length ? `Project yang sudah disetujui:\n${rows.join("\n")}` : "Belum ada project yang disetujui.",
  ].join("\n\n");
  const out = await ask("keuangan", FinanceSchema, user, { effort: "medium" });
  await rememberGlobal("keuangan", out);
  await logAgent("keuangan", "Menganalisis keuangan", undefined, `${out.actions.length} langkah menunggu kamu`);
  return out;
}

// ---------- 5. Penagih ----------

const ReminderSchema = z.object({ subject: z.string(), body: z.string().describe("Isi email, tanpa salam penutup nama (itu ditambahkan sistem)") });
export type Reminder = z.infer<typeof ReminderSchema>;

export async function draftReminder(id: string, paymentId: string, base: string): Promise<Reminder> {
  const p = await mustProject(id);
  const s = await getStore().getSettings();
  const x = p.payments.find((y) => y.id === paymentId);
  if (!x) throw new OpError("Termin tidak ditemukan");
  if (x.status === "lunas") throw new OpError("Termin ini sudah lunas");
  const late = isOverdue(x) ? overdueDays(x) : 0;
  const user = [
    `Bahasa client: ${lang(p)}`,
    `Nama client: ${p.client.name}${p.client.org ? ` (${p.client.org})` : ""}`,
    `Project: ${p.title}`,
    `Tagihan: ${x.label}${x.invoiceNo ? `, nomor ${x.invoiceNo}` : ""}, jumlah ${rp(x.paidAmount ?? x.amount)}`,
    x.status === "ditagih" ? `Ditagih ${x.invoicedAt?.slice(0, 10)}, jatuh tempo ${x.dueAt?.slice(0, 10) ?? "-"}. ${late ? `Sudah telat ${late} hari.` : "Belum lewat jatuh tempo."}` : "Tagihan ini belum dikirim, jadi ini pesan pengantar sebelum tagihan.",
    x.clientMarkedAt ? "Client sudah menandai sudah transfer, tapi belum Rheva cocokkan dengan mutasi." : "",
    s.bank.account ? `Rekening: ${s.bank.name} ${s.bank.account} a.n. ${s.bank.holder}` : "",
    `Halaman client (tagihan dan konfirmasi transfer): ${base}/p/${p.token}`,
  ]
    .filter(Boolean)
    .join("\n");
  const out = await ask("penagih", ReminderSchema, user, { effort: "low", maxTokens: 3000 });
  await logAgent("penagih", `Menyiapkan draf pengingat ${x.label.split(",")[0].toLowerCase()} untuk ${p.client.name}`, p.id, "Draf menunggu kamu");
  return out;
}

// ---------- 6. Pemantau progres ----------

const ProgressSchema = z.object({
  brief: z.string().describe("Ringkasan 3 sampai 5 kalimat untuk Rheva, yang paling mendesak dulu"),
  flags: z.array(z.object({ projectId: z.string(), level: z.enum(["bahaya", "perhatian", "aman"]), text: z.string() })).describe("Satu catatan per project yang berjalan"),
});
export type ProgressWatch = z.infer<typeof ProgressSchema> & { at?: string };

const daysAgo = (iso?: string) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : null);

export async function progressWatch(): Promise<ProgressWatch> {
  const [projects, s] = await Promise.all([getStore().listProjects(), getStore().getSettings()]);
  const running = projects.filter((p) => p.stage === "berjalan" || p.stage === "disetujui");
  if (!running.length) throw new OpError("Belum ada project yang berjalan untuk dipantau.");
  const rows = running.map((p) => {
    const cur = p.milestones.find((m) => m.status === "jalan");
    const lastUpdate = [...p.updates].sort((a, b) => b.at.localeCompare(a.at))[0]?.at;
    const lastHours = [...p.hours].sort((a, b) => b.at.localeCompare(a.at))[0]?.at;
    const est = estHours(p);
    const used = loggedHours(p);
    return [
      `id=${p.id} | ${p.title} (${clientName(p)}) | status ${p.stage} | progres ${Math.round(progress(p) * 100)}%`,
      `tahap berjalan: ${cur ? `${cur.title}, dimulai ${daysAgo(cur.startedAt) ?? "?"} hari lalu${cur.target ? `, target ${cur.target}` : ""}` : "tidak ada"}`,
      `jam tercatat ${used} dari estimasi ${est}${est && used > est ? " (MELEBIHI)" : ""}; jam terakhir dicatat ${lastHours ? `${daysAgo(lastHours)} hari lalu` : "belum pernah"}`,
      `kabar terakhir ke client: ${lastUpdate ? `${daysAgo(lastUpdate)} hari lalu` : "belum pernah"}`,
      p.revisions?.filter((r) => r.status !== "selesai").length ? `revisi terbuka: ${p.revisions.filter((r) => r.status !== "selesai").length}` : "",
      p.changes.filter((c) => c.status === "dihitung" || c.status === "dikirim").length ? `permintaan perubahan menunggu: ${p.changes.filter((c) => c.status === "dihitung" || c.status === "dikirim").length}` : "",
    ]
      .filter(Boolean)
      .join("\n  ");
  });
  const user = `Kapasitas mingguan Rheva: ${s.weeklyCapacity} jam.\n\nProject yang berjalan:\n${rows.join("\n\n")}`;
  const out = await ask("progres", ProgressSchema, user, { effort: "medium" });
  const valid = new Set(running.map((p) => p.id));
  const clean = { ...out, flags: out.flags.filter((f) => valid.has(f.projectId)) };
  await rememberGlobal("progres", clean);
  await logAgent("progres", `Memeriksa ${running.length} project yang berjalan`, undefined, clean.flags.some((f) => f.level === "bahaya") ? "Ada project yang perlu perhatian" : undefined);
  return clean;
}

// ---------- 7. Penjaga perubahan ----------

const ScopeSchema = z.object({
  verdict: z.enum(["termasuk", "tambahan", "abu_abu"]),
  reason: z.string().describe("Alasan untuk Rheva, 1 sampai 3 kalimat"),
  matched: z.string().describe("Pekerjaan di proposal yang paling terkait, kosong kalau tidak ada"),
  extraHours: z.number().describe("Perkiraan jam tambahan kalau tambahan atau abu-abu, 0 kalau termasuk"),
  reply: z.string().describe("Draf balasan untuk client, dalam bahasa client"),
});
export type ScopeCheck = z.infer<typeof ScopeSchema> & { at?: string };

export async function scopeCheck(id: string, kind: "revisi" | "perubahan", refId: string): Promise<ScopeCheck> {
  const p = await mustProject(id);
  const text = kind === "revisi" ? p.revisions?.find((r) => r.id === refId)?.text : p.changes.find((c) => c.id === refId)?.text;
  if (!text) throw new OpError("Permintaan tidak ditemukan");
  const snap = p.proposal ?? p.pricing;
  const items = snap ? snap.items.map((i) => `- ${i.title}${i.detail ? `: ${i.detail}` : ""}`).join("\n") : "(belum ada daftar pekerjaan)";
  const ms = kind === "revisi" ? p.milestones.find((m) => m.id === p.revisions?.find((r) => r.id === refId)?.milestoneId) : undefined;
  const user = [
    `Bahasa client: ${lang(p)}`,
    `Nama client: ${p.client.name}`,
    `Pekerjaan yang disepakati di proposal:\n${items}`,
    snap?.outOfScope?.filter(Boolean).length ? `Belum termasuk:\n${snap.outOfScope.filter(Boolean).join("\n")}` : "",
    ms ? `Permintaan ini untuk tahap: ${ms.title}` : "",
    `Permintaan client (${kind}):\n"${text}"`,
  ]
    .filter(Boolean)
    .join("\n\n");
  const out = await ask("perubahan", ScopeSchema, user, { effort: "medium" });
  await remember(p, `perubahan:${refId}`, out);
  await logAgent("perubahan", `Menilai ${kind} di ${p.title}: ${out.verdict === "termasuk" ? "masih dalam kesepakatan" : out.verdict === "tambahan" ? "pekerjaan tambahan" : "perlu kamu putuskan"}`, p.id);
  return out;
}
