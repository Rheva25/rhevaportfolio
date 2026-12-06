import "server-only";
import { isBudgetKey } from "./budget";
import { resolveCatalog, type Catalog } from "./catalog";
// Semua perubahan data lewat sini. Dipanggil dari server action (Rheva dan client)
// dan dari route API form kebutuhan.
import type { RevisionStatus } from "./types";
import type { Analysis, ChangeRequest, CustomInvoice, CustomInvoiceItem, Lang, Milestone, Payment, Pricing, Project, Settings } from "./types";
import { getStore } from "./store";
import { clientToken, rid } from "./ids";
import { log, logAgent } from "./log";
import { sendEmail } from "./email";
import { addDays } from "./format";
import { analyzeRequest, draftUpdate, estimateChange, titleFrom } from "./ai";
import { defaultClauses, weeksFor } from "./terms";
import { changePrice, defaultTriggers, snapshot, termLabel } from "./pricing";
import { planOf } from "./flow";
import * as M from "./mail";
import { issueNumber } from "./numbering";
import { isProvisional, normalizeNumbering, type Numbering, type NumKind } from "./numfmt";

const iso = () => new Date().toISOString();
const store = () => getStore();

export class OpError extends Error {}

async function must(id: string): Promise<Project> {
  const p = await store().getProject(id);
  if (!p) throw new OpError("Project tidak ditemukan");
  return p;
}

async function mustToken(token: string): Promise<Project> {
  const p = await store().getProjectByToken(token);
  if (!p) throw new OpError("Halaman tidak ditemukan");
  return p;
}

async function save(p: Project) {
  p.updatedAt = iso();
  await store().saveProject(p);
}

async function notifyRheva(s: Settings, subject: string, line: string, p: Project, base: string) {
  if (!s.notifyEmail) return;
  const m = M.notifyMail(subject, line, p, base);
  await sendEmail({ to: s.notifyEmail, ...m, kind: "notif", projectId: p.id });
}

// ---------- Request masuk ----------

export interface IntakeInput {
  name: string;
  email: string;
  org?: string;
  phone?: string;
  what: string;
  service?: string;
  deadline?: string;
  budget?: string;
  lang: Lang;
}

export function validateIntake(raw: Record<string, unknown>, catalog: Catalog): IntakeInput | { error: string } {
  const SERVICES = Object.fromEntries(catalog.services.map((s) => [s.k, s]));
  const FEATURES = Object.fromEntries(catalog.features.map((f) => [f.k, f]));
  const g = (k: string, max = 400) => String(raw[k] ?? "").trim().slice(0, max);
  const lang: Lang = raw.lang === "en" ? "en" : "id";
  const en = lang === "en";
  const name = g("name", 120);
  const email = g("email", 160).toLowerCase();
  const service = g("service", 20) in SERVICES ? g("service", 20) : "";
  const goals = g("goals", 3000) || g("what", 6000); // "what": isian lama dari form satu halaman
  const users = g("users", 400);
  const refs = g("refs", 1500);
  const featOther = g("featuresOther", 1500);
  const feats = (Array.isArray(raw.features) ? (raw.features as unknown[]) : raw.features ? [raw.features] : []).map(String).filter((k) => k in FEATURES);
  if (!name || !email || !goals) return { error: en ? "Fill in your name, email and what you need first." : "Isi nama, email, dan kebutuhan Anda dulu." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: en ? "That email address doesn’t look right." : "Alamat email sepertinya belum benar." };
  if (goals.length < 15) return { error: en ? "Tell me a little more about what you need." : "Ceritakan kebutuhannya sedikit lebih lengkap." };
  const L = en
    ? { svc: "Type of service", goal: "Goal", users: "Who will use it", feat: "Features needed", other: "Other features", refs: "References" }
    : { svc: "Jenis layanan", goal: "Tujuan", users: "Pengguna", feat: "Fitur yang dibutuhkan", other: "Fitur lain", refs: "Referensi" };
  const parts = [
    service ? `${L.svc}: ${SERVICES[service][lang]}` : "",
    `${L.goal}:\n${goals}`,
    users ? `${L.users}: ${users}` : "",
    feats.length ? `${L.feat}: ${feats.map((k) => FEATURES[k][lang]).join(", ")}` : "",
    featOther ? `${L.other}:\n${featOther}` : "",
    refs ? `${L.refs}:\n${refs}` : "",
  ].filter(Boolean);
  const what = parts.length > 1 ? parts.join("\n\n") : goals;
  return { name, email, what: what.slice(0, 6000), service: service || undefined, lang, org: g("org", 160) || undefined, phone: g("phone", 40) || undefined, deadline: g("deadline", 160) || undefined, budget: isBudgetKey(g("budget", 20)) ? g("budget", 20) : undefined };
}

export async function createRequest(input: IntakeInput, opts: { sample?: boolean } = {}): Promise<Project> {
  const now = iso();
  const p: Project = {
    id: rid(10),
    token: clientToken(input.org, input.name),
    // Nomor proposal baru diterbitkan saat proposal dikirim (Pengaturan > Penomoran), supaya request yang
    // ditolak tidak membuat urutan bolong. Sampai saat itu request memakai kode sementara.
    number: `REQ-${now.slice(2, 10).replace(/-/g, "")}-${rid(4).toUpperCase()}`,
    createdAt: now,
    updatedAt: now,
    stage: "masuk",
    client: { name: input.name, email: input.email, org: input.org, phone: input.phone },
    brief: { what: input.what, service: input.service, deadline: input.deadline, budget: input.budget, lang: input.lang },
    title: "",
    questions: [],
    milestones: [],
    payments: [],
    changes: [],
    updates: [],
    hours: [],
    sample: opts.sample,
  };
  p.title = titleFrom(p);
  await store().saveProject(p);
  await log("client", `${input.name}${input.org ? ` (${input.org})` : ""} mengirim kebutuhan baru`, p.id);
  return p;
}

/** Pekerjaan setelah request masuk. Dijalankan di belakang layar supaya client tidak menunggu. */
export async function afterNewRequest(id: string, base: string) {
  const s = await store().getSettings();
  const p = await must(id);
  if (s.ai.autoAck) {
    await sendEmail({ to: p.client.email, ...M.ackMail(s, p, base), kind: "konfirmasi", projectId: p.id });
    await log("ai", `Mengirim email konfirmasi dan link pelacakan ke ${p.client.name}`, p.id);
  }
  await notifyRheva(s, ...([`Request baru: ${p.title}`, `Ada request baru dari ${p.client.name}.`] as const), p, base);
  if (s.ai.autoAnalyze) await analyze(id);
}

/** Request yang dibuat Rheva sendiri, mis. client datang lewat WhatsApp. */
export async function createManualRequest(raw: Record<string, unknown>, ack: boolean, base: string): Promise<Project> {
  const g = (k: string, max = 400) => String(raw[k] ?? "").trim().slice(0, max);
  const lang: Lang = raw.lang === "en" ? "en" : "id";
  const name = g("name", 120);
  const email = g("email", 160).toLowerCase();
  const what = g("what", 6000);
  if (!name || !what) throw new OpError("Isi nama client dan kebutuhannya dulu");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new OpError("Alamat email sepertinya belum benar");
  if (ack && !email) throw new OpError("Email dibutuhkan untuk mengirim konfirmasi dan link pelacakan");
  const p = await createRequest({ name, email, what, lang, org: g("org", 160) || undefined, phone: g("phone", 40) || undefined, deadline: g("deadline", 160) || undefined, budget: isBudgetKey(g("budget", 20)) ? g("budget", 20) : undefined });
  const saved = await must(p.id);
  saved.source = "manual";
  await save(saved);
  const s = await store().getSettings();
  if (ack) {
    await sendEmail({ to: saved.client.email, ...M.ackMail(s, saved, base), kind: "konfirmasi", projectId: saved.id });
    await log("rheva", `Mengirim email konfirmasi ke ${saved.client.name}`, saved.id);
  }
  if (s.ai.autoAnalyze) await analyze(saved.id);
  return must(saved.id);
}

export async function saveDocRecord(id: string, key: string, rec: { no: string; date: string; note: string }) {
  if (!/^[a-z_]{2,20}$/.test(key)) throw new OpError("Jenis dokumen tidak dikenal");
  const p = await must(id);
  const r = { no: rec.no.trim().slice(0, 80) || undefined, date: /^\d{4}-\d{2}-\d{2}$/.test(rec.date) ? rec.date : undefined, note: rec.note.trim().slice(0, 300) || undefined };
  p.docs = { ...(p.docs ?? {}) };
  if (r.no || r.date || r.note) p.docs[key] = r;
  else delete p.docs[key];
  await save(p);
}

export async function saveClientDoc(id: string, d: { org: string; npwp: string; address: string; signer: string; signerTitle: string }) {
  const p = await must(id);
  p.client = { ...p.client, org: d.org.trim().slice(0, 160) || undefined, npwp: d.npwp.trim().slice(0, 40) || undefined, address: d.address.trim().slice(0, 400) || undefined, signer: d.signer.trim().slice(0, 120) || undefined, signerTitle: d.signerTitle.trim().slice(0, 120) || undefined };
  await save(p);
}

export async function saveNotes(id: string, text: string) {
  const p = await must(id);
  p.notes = text.slice(0, 8000);
  await save(p);
}

// ---------- To-do dan pengingat ----------

export async function addTodo(text: string, due: string, projectId: string) {
  const t = text.trim().slice(0, 240);
  if (!t) throw new OpError("Tulis dulu yang perlu dikerjakan");
  const s = await store().getSettings();
  s.todos = [{ id: rid(8), text: t, due: /^\d{4}-\d{2}-\d{2}$/.test(due) ? due : undefined, projectId: projectId || undefined, done: false, createdAt: iso() }, ...s.todos].slice(0, 300);
  await store().saveSettings(s);
}

export async function toggleTodo(id: string) {
  const s = await store().getSettings();
  s.todos = s.todos.map((x) => (x.id === id ? { ...x, done: !x.done } : x));
  await store().saveSettings(s);
}

export async function deleteTodo(id: string) {
  const s = await store().getSettings();
  s.todos = s.todos.filter((x) => x.id !== id);
  await store().saveSettings(s);
}

export function pricingFromAnalysis(a: Analysis, s: Settings, lang: Lang = "id"): Pricing {
  const milestones = a.milestones.map((t) => ({ id: rid(6), title: t }));
  const plan = s.plans.find((x) => x.id === s.defaultPlanId) ?? s.plans[0];
  return {
    rate: s.rate,
    contingencyPct: s.contingencyPct,
    adjustment: 0,
    ppnPct: s.ppnPct,
    planId: plan.id,
    items: a.items.map((it) => ({ id: rid(6), title: it.title, detail: it.detail, hours: it.hours, aiHours: it.hours, milestone: it.milestone })),
    milestones,
    termTriggers: defaultTriggers(plan.splits.length, milestones.length),
    summary: a.summary,
    outOfScope: a.outOfScope,
    weeks: weeksFor(a.items.reduce((x, i) => x + i.hours, 0) * (1 + s.contingencyPct / 100), s.weeklyCapacity),
    clauses: s.content.clauses[lang].length ? s.content.clauses[lang].map((c) => ({ ...c })) : defaultClauses(lang),
  };
}

/** Daftar pekerjaan kosong dengan tarif, cadangan risiko, PPN, skema termin, dan ketentuan bawaan dari pengaturan. */
export function blankPricing(s: Settings, lang: Lang = "id"): Pricing {
  const empty: Analysis = { source: "contoh", at: iso(), summary: "", category: "Aplikasi web", items: [], milestones: [], risks: [], questions: [], outOfScope: [], noteForRheva: "", clarity: "jelas" };
  return pricingFromAnalysis(empty, s, lang);
}

export async function analyze(id: string) {
  const s = await store().getSettings();
  const p = await must(id);
  const { title, ...a } = await analyzeRequest(p);
  p.analysis = a;
  if (!p.proposal) p.title = title || p.title;
  p.pricing = pricingFromAnalysis(a, s, p.brief.lang);
  if (["masuk", "tanya", "review"].includes(p.stage)) p.stage = "review";
  await save(p);
  const hours = a.items.reduce((x, i) => x + i.hours, 0);
  if (a.error) await logAgent("konsultan", `Analisis gagal (${a.error}). Dipakai analisis contoh untuk ${p.title}`, p.id, "Cek API key atau ulangi analisis");
  else if (a.source === "contoh") await logAgent("konsultan", `Membuat analisis contoh untuk ${p.title}: ${a.items.length} pekerjaan, ${hours} jam`, p.id, "API key belum diatur");
  else
    await logAgent(
      "konsultan",
      `Menganalisis ${p.title}: ${a.items.length} pekerjaan, ${hours} jam`,
      p.id,
      a.questions.length ? `${a.questions.length} pertanyaan untuk client menunggu kamu` : "Harga menunggu kamu",
    );
  return p;
}

// ---------- Harga dan proposal (Rheva) ----------

export async function savePricing(id: string, pricing: Pricing) {
  const p = await must(id);
  if (!["review", "tanya", "revisi", "proposal", "masuk"].includes(p.stage)) throw new OpError("Harga tidak bisa diubah setelah proposal disetujui");
  const s = await store().getSettings();
  const plan = s.plans.find((x) => x.id === pricing.planId) ?? s.plans[0];
  const clean: Pricing = {
    rate: Math.max(0, Math.round(Number(pricing.rate) || 0)),
    contingencyPct: Math.max(0, Number(pricing.contingencyPct) || 0),
    adjustment: Math.round(Number(pricing.adjustment) || 0),
    adjustmentNote: pricing.adjustmentNote?.slice(0, 200),
    ppnPct: Math.max(0, Number(pricing.ppnPct) || 0),
    planId: plan.id,
    milestones: pricing.milestones.filter((m) => m.title.trim()).map((m) => ({ id: m.id || rid(6), title: m.title.trim().slice(0, 120) })),
    items: [],
    termTriggers: [],
    summary: pricing.summary.slice(0, 2000),
    outOfScope: pricing.outOfScope.map((x) => x.trim()).filter(Boolean).slice(0, 20),
    weeks: pricing.weeks && pricing.weeks > 0 ? Math.min(260, Math.round(pricing.weeks)) : undefined,
    clauses: pricing.clauses?.map((k) => ({ title: k.title.trim().slice(0, 120), body: k.body.trim().slice(0, 1200) })).filter((k) => k.title || k.body).slice(0, 20),
  };
  if (!clean.milestones.length) clean.milestones = [{ id: rid(6), title: p.brief.lang === "en" ? "Development" : "Pengerjaan" }];
  const nM = clean.milestones.length;
  clean.items = pricing.items
    .filter((it) => it.title.trim())
    .map((it) => ({ ...it, id: it.id || rid(6), title: it.title.trim().slice(0, 160), detail: it.detail?.slice(0, 240), hours: Math.max(0, Number(it.hours) || 0), milestone: Math.min(nM - 1, Math.max(0, Number(it.milestone) || 0)) }));
  clean.termTriggers =
    pricing.termTriggers.length === plan.splits.length
      ? pricing.termTriggers.map((t, i) => (i === 0 ? null : t === null ? null : Math.min(nM - 1, Math.max(0, Number(t)))))
      : defaultTriggers(plan.splits.length, nM);
  p.pricing = clean;
  if (p.stage === "masuk") p.stage = "review";
  await save(p);
  return p;
}

export async function askQuestions(id: string, questions: string[], base: string) {
  const p = await must(id);
  const qs = questions.map((q) => q.trim()).filter(Boolean);
  if (!qs.length) throw new OpError("Tulis minimal satu pertanyaan");
  const now = iso();
  p.questions.push(...qs.map((text) => ({ id: rid(6), text, askedAt: now })));
  p.stage = "tanya";
  await save(p);
  await sendEmail({ to: p.client.email, ...M.questionsMail(await store().getSettings(), p, base, qs), kind: "pertanyaan", projectId: p.id });
  await log("rheva", `Mengirim ${qs.length} pertanyaan ke ${p.client.name}`, p.id);
}

export async function continueToPricing(id: string) {
  const p = await must(id);
  p.stage = "review";
  await save(p);
}

export async function rejectRequest(id: string, reason: string, notify: boolean) {
  const p = await must(id);
  p.stage = "ditolak";
  p.rejection = { at: iso(), reason: reason.trim().slice(0, 1000) };
  await save(p);
  if (notify) await sendEmail({ to: p.client.email, ...M.rejectionMail(await store().getSettings(), p, p.rejection.reason), kind: "penolakan", projectId: p.id });
  await log("rheva", `Tidak mengambil ${p.title}${notify ? " dan memberi tahu client" : ""}`, p.id);
}

export async function sendProposal(id: string, base: string, note?: string) {
  const s = await store().getSettings();
  const p = await must(id);
  if (!p.pricing || !p.pricing.items.length) throw new OpError("Harga belum diisi");
  if (!["review", "revisi", "proposal", "tanya"].includes(p.stage)) throw new OpError("Proposal tidak bisa dikirim di tahap ini");
  const now = iso();
  if (isProvisional(p.number)) p.number = await issueNumber("proposal", { p });
  if (p.proposal) (p.proposalHistory ??= []).push(p.proposal);
  p.proposal = snapshot(p.pricing, planOf(p, s), {
    version: (p.proposal?.version ?? 0) + 1,
    number: p.number,
    sentAt: now,
    validUntil: addDays(now, s.proposalValidDays),
    title: p.title,
    note: note?.trim() || undefined,
  }, p.brief.lang);
  p.stage = "proposal";
  p.revisionNote = undefined;
  await save(p);
  await sendEmail({ to: p.client.email, ...M.proposalMail(await store().getSettings(), p, base), kind: "proposal", projectId: p.id });
  await log("rheva", `Mengirim proposal ${p.number}${p.proposal.version > 1 ? ` versi ${p.proposal.version}` : ""} ke ${p.client.name}`, p.id);
}

export async function reopenRequest(id: string) {
  const p = await must(id);
  if (p.stage !== "ditolak") return;
  p.stage = p.pricing ? "review" : "masuk";
  p.rejection = undefined;
  await save(p);
}

// ---------- Jawaban client atas proposal ----------

export async function clientAnswer(token: string, answers: Record<string, string>, base: string) {
  const s = await store().getSettings();
  const p = await mustToken(token);
  if (p.stage !== "tanya") throw new OpError("Pertanyaan ini sudah ditutup");
  const now = iso();
  let n = 0;
  for (const q of p.questions) {
    const a = answers[q.id]?.trim();
    if (a && !q.answer) {
      q.answer = a.slice(0, 3000);
      q.answeredAt = now;
      n++;
    }
  }
  if (!n) throw new OpError(p.brief.lang === "en" ? "Write at least one answer." : "Tulis minimal satu jawaban.");
  await save(p);
  await log("client", `${p.client.name} menjawab ${n} pertanyaan`, p.id);
  await notifyRheva(s, `Jawaban client: ${p.title}`, `${p.client.name} menjawab ${n} pertanyaan.`, p, base);
}

export async function clientApprove(token: string, name: string, base: string) {
  const s = await store().getSettings();
  const p = await mustToken(token);
  const en = p.brief.lang === "en";
  if (p.stage !== "proposal" || !p.proposal) throw new OpError(en ? "This proposal can’t be approved any more." : "Proposal ini sudah tidak bisa disetujui.");
  if (new Date(p.proposal.validUntil) < new Date()) throw new OpError(en ? "This proposal has expired. Reply to my email and I’ll send an updated one." : "Masa berlaku proposal sudah lewat. Balas email saya, nanti saya kirim yang baru.");
  const who = name.trim().slice(0, 120);
  if (!who) throw new OpError(en ? "Type your name to approve." : "Ketik nama Anda untuk menyetujui.");
  const now = iso();
  p.approval = { at: now, name: who };
  p.stage = "disetujui";
  const pr = p.pricing!;
  p.milestones = pr.milestones.map(
    (m, i): Milestone => ({
      id: m.id,
      title: m.title,
      status: "belum",
      estHours: pr.items.filter((it) => it.milestone === i).reduce((a, it) => a + it.hours, 0),
    }),
  );
  p.payments = p.proposal.terms.map((t, i): Payment => ({ id: rid(6), label: t.label, pct: t.pct, amount: t.amount, trigger: t.trigger, status: "belum", ...(i === 0 ? {} : {}) }));
  await save(p);
  await log("client", `${who} menyetujui proposal ${p.number}`, p.id, "Termin 1 menunggu kamu untuk ditagih");
  await notifyRheva(s, `Proposal disetujui: ${p.title}`, `${who} menyetujui proposal ${p.number}.`, p, base);
}

export async function clientRevise(token: string, text: string, base: string) {
  const s = await store().getSettings();
  const p = await mustToken(token);
  const en = p.brief.lang === "en";
  if (p.stage !== "proposal") throw new OpError(en ? "This proposal can’t be changed any more." : "Proposal ini sudah tidak bisa diubah.");
  const t = text.trim().slice(0, 3000);
  if (!t) throw new OpError(en ? "Tell me what you’d like changed." : "Tulis apa yang ingin diubah.");
  p.revisionNote = { at: iso(), text: t };
  p.stage = "revisi";
  await save(p);
  await log("client", `${p.client.name} meminta perubahan proposal`, p.id);
  await notifyRheva(s, `Client minta perubahan: ${p.title}`, `${p.client.name} menulis: "${t}"`, p, base);
}

// ---------- Project berjalan ----------

export async function startProject(id: string, invoiceFirst: boolean, base: string) {
  const p = await must(id);
  if (p.stage !== "disetujui") throw new OpError("Project ini belum disetujui atau sudah berjalan");
  p.stage = "berjalan";
  p.startedAt = iso();
  if (p.milestones[0]) {
    p.milestones[0].status = "jalan";
    p.milestones[0].startedAt = p.startedAt;
  }
  await save(p);
  await log("rheva", `Memulai project ${p.title}`, p.id);
  if (invoiceFirst && p.payments[0]) await sendInvoice(id, p.payments[0].id, base);
}

const terminOf = (p: Project, x: Payment) => p.payments.indexOf(x) + 1;

/** Nomor invoice dari buku nomor (Pengaturan > Penomoran), diberikan sekali dan tidak berubah lagi. */
async function ensureInvoiceNo(p: Project, x: Payment) {
  if (x.invoiceNo) return;
  x.invoiceNo = await issueNumber("invoice", { p, ke: terminOf(p, x), title: `${p.title}, ${x.label.split(",")[0].toLowerCase()}` });
}

/** Nomor kuitansi, diberikan saat pembayaran dicatat lunas. */
async function ensureReceiptNo(p: Project, x: Payment) {
  if (x.receiptNo) return;
  x.receiptNo = await issueNumber("kuitansi", { p, ke: terminOf(p, x), title: `${p.title}, ${x.label.split(",")[0].toLowerCase()}` });
}

export async function addExpense(id: string, label: string, amount: number, day: string, category: string) {
  const p = await must(id);
  const lbl = label.trim().slice(0, 160);
  const amt = Math.round(Number(amount));
  if (!lbl) throw new OpError("Tulis dulu untuk apa pengeluarannya");
  if (!(amt > 0)) throw new OpError("Jumlahnya harus lebih dari nol");
  (p.expenses ??= []).unshift({ id: rid(8), at: day ? new Date(day + "T12:00:00+07:00").toISOString() : iso(), label: lbl, amount: amt, category: category.trim().slice(0, 40) || undefined });
  await save(p);
  await log("rheva", `Mencatat pengeluaran "${lbl}" untuk ${p.title}`, p.id);
}

export async function deleteExpense(id: string, expenseId: string) {
  const p = await must(id);
  p.expenses = (p.expenses ?? []).filter((e) => e.id !== expenseId);
  await save(p);
}

export async function sendInvoice(id: string, paymentId: string, base: string) {
  const s = await store().getSettings();
  const p = await must(id);
  const x = p.payments.find((y) => y.id === paymentId);
  if (!x) throw new OpError("Termin tidak ditemukan");
  if (x.status === "lunas") throw new OpError("Termin ini sudah lunas");
  x.status = "ditagih";
  x.invoicedAt = iso();
  await ensureInvoiceNo(p, x);
  x.dueAt = new Date(Date.now() + (s.invoiceDueDays || 7) * 86400000).toISOString();
  await save(p);
  await sendEmail({ to: p.client.email, ...M.invoiceMail(p, x, s, base), kind: "tagihan", projectId: p.id });
  await log("rheva", `Mengirim tagihan ${x.label.split(",")[0].toLowerCase()} ke ${p.client.name}`, p.id);
}

export async function clientMarkTransferred(token: string, paymentId: string, note: string, base: string) {
  const s = await store().getSettings();
  const p = await mustToken(token);
  const x = p.payments.find((y) => y.id === paymentId);
  if (!x || x.status !== "ditagih") throw new OpError(p.brief.lang === "en" ? "This instalment isn’t waiting for payment." : "Termin ini tidak sedang ditagih.");
  x.clientMarkedAt = iso();
  x.clientNote = note.trim().slice(0, 500) || undefined;
  await save(p);
  await log("client", `${p.client.name} memberi tahu sudah transfer ${x.label.split(",")[0].toLowerCase()}`, p.id, "Cek mutasi rekening");
  await notifyRheva(s, `Client sudah transfer: ${p.title}`, `${p.client.name} bilang sudah transfer ${x.label.split(",")[0].toLowerCase()}.`, p, base);
}

export async function recordPayment(id: string, paymentId: string, amount: number, paidAt: string, receipt: boolean, base: string) {
  const p = await must(id);
  const x = p.payments.find((y) => y.id === paymentId);
  if (!x) throw new OpError("Termin tidak ditemukan");
  x.status = "lunas";
  x.paidAmount = Math.round(amount) || x.amount;
  x.paidAt = paidAt ? new Date(paidAt + "T12:00:00+07:00").toISOString() : iso();
  if (!x.invoicedAt) x.invoicedAt = x.paidAt;
  await ensureInvoiceNo(p, x);
  await ensureReceiptNo(p, x);
  await save(p);
  await log("rheva", `Mencatat pembayaran ${x.label.split(",")[0].toLowerCase()} dari ${p.client.org || p.client.name}`, p.id);
  if (receipt) {
    await sendEmail({ to: p.client.email, ...M.receiptMail(await store().getSettings(), p, x, base), kind: "kuitansi", projectId: p.id });
    await log("ai", `Mengirim tanda terima pembayaran ke ${p.client.name}`, p.id);
  }
}

export async function undoPayment(id: string, paymentId: string) {
  const p = await must(id);
  const x = p.payments.find((y) => y.id === paymentId);
  if (!x || x.status !== "lunas") return;
  x.status = x.invoicedAt ? "ditagih" : "belum";
  x.paidAt = undefined;
  x.paidAmount = undefined;
  await save(p);
  await log("rheva", `Membatalkan catatan pembayaran ${x.label.split(",")[0].toLowerCase()}`, p.id);
}

export async function draftMilestone(id: string, msId: string, kind: "mulai" | "selesai", notes: string) {
  const p = await must(id);
  const m = p.milestones.find((x) => x.id === msId);
  if (!m) throw new OpError("Tahap tidak ditemukan");
  const text = await draftUpdate(p, m, kind, notes);
  await logAgent("progres", `Menyiapkan draf kabar "${m.title}" untuk ${p.client.name}`, p.id, "Menunggu kamu kirim");
  return text;
}

export async function setMilestone(
  id: string,
  msId: string,
  status: Milestone["status"],
  opts: { text?: string; email?: boolean; startNext?: boolean },
  base: string,
) {
  const p = await must(id);
  const i = p.milestones.findIndex((x) => x.id === msId);
  if (i < 0) throw new OpError("Tahap tidak ditemukan");
  const m = p.milestones[i];
  const now = iso();
  m.status = status;
  if (status === "jalan") m.startedAt ??= now;
  if (status === "selesai") m.doneAt = now;
  if (status !== "selesai") m.doneAt = undefined;
  if (status === "selesai" && opts.startNext && p.milestones[i + 1]?.status === "belum") {
    p.milestones[i + 1].status = "jalan";
    p.milestones[i + 1].startedAt = now;
  }
  const text = opts.text?.trim();
  if (text) p.updates.unshift({ id: rid(6), at: now, milestoneId: m.id, text: text.slice(0, 3000), emailed: Boolean(opts.email) });
  await save(p);
  await log("rheva", `${status === "selesai" ? "Menyelesaikan" : status === "jalan" ? "Memulai" : "Mengembalikan"} tahap "${m.title}" di ${p.title}`, p.id);
  if (text && opts.email) {
    await sendEmail({ to: p.client.email, ...M.updateMail(await store().getSettings(), p, text, base), kind: "kabar", projectId: p.id });
    await log("ai", `Mengirim kabar "${m.title}" ke ${p.client.name}`, p.id);
  }
}

export async function postUpdate(id: string, text: string, email: boolean, base: string) {
  const p = await must(id);
  const t = text.trim();
  if (!t) throw new OpError("Tulis kabarnya dulu");
  p.updates.unshift({ id: rid(6), at: iso(), text: t.slice(0, 3000), emailed: email });
  await save(p);
  if (email) await sendEmail({ to: p.client.email, ...M.updateMail(await store().getSettings(), p, t, base), kind: "kabar", projectId: p.id });
  await log("rheva", `Menulis kabar untuk ${p.client.name}`, p.id);
}

export async function logHours(id: string, hours: number, note: string, msId?: string, day?: string) {
  const p = await must(id);
  const h = Math.round(Number(hours) * 4) / 4;
  if (!h || h <= 0 || h > 24) throw new OpError("Jumlah jam tidak valid");
  p.hours.unshift({ id: rid(6), at: day ? new Date(day + "T17:00:00+07:00").toISOString() : iso(), hours: h, note: note.trim().slice(0, 300) || undefined, milestoneId: msId || undefined });
  await save(p);
}

export async function deleteHours(id: string, entryId: string) {
  const p = await must(id);
  p.hours = p.hours.filter((h) => h.id !== entryId);
  await save(p);
}

export async function completeProject(id: string) {
  const p = await must(id);
  if (p.stage !== "berjalan") throw new OpError("Project ini tidak sedang berjalan");
  const now = iso();
  for (const m of p.milestones) if (m.status !== "selesai") {
    m.status = "selesai";
    m.doneAt = now;
  }
  p.stage = "selesai";
  p.finishedAt = now;
  await save(p);
  await log("rheva", `Menandai ${p.title} selesai dan diserahterimakan`, p.id);
}

// ---------- Permintaan perubahan ----------

export async function clientSubmitChange(token: string, text: string, base: string) {
  const s = await store().getSettings();
  const p = await mustToken(token);
  const t = text.trim().slice(0, 3000);
  if (!["disetujui", "berjalan"].includes(p.stage)) throw new OpError(p.brief.lang === "en" ? "Changes can only be requested while the project is running." : "Perubahan hanya bisa diajukan saat project berjalan.");
  if (t.length < 8) throw new OpError(p.brief.lang === "en" ? "Describe the change first." : "Tulis perubahannya dulu.");
  const c: ChangeRequest = { id: rid(6), at: iso(), text: t, status: "baru" };
  p.changes.unshift(c);
  await save(p);
  await log("client", `${p.client.name} mengajukan perubahan`, p.id);
  await notifyRheva(s, `Permintaan perubahan: ${p.title}`, `${p.client.name} menulis: "${t}"`, p, base);
  return c.id;
}

export async function clientSubmitRevision(token: string, milestoneId: string, text: string, base: string) {
  const s = await store().getSettings();
  const p = await mustToken(token);
  const en = p.brief.lang === "en";
  const t = text.trim().slice(0, 3000);
  if (!["berjalan", "selesai"].includes(p.stage)) throw new OpError(en ? "Revisions can be requested once work has started." : "Revisi bisa diajukan setelah pekerjaan dimulai.");
  const m = p.milestones.find((x) => x.id === milestoneId);
  if (!m) throw new OpError(en ? "Pick which stage the revision is for." : "Pilih dulu revisi ini untuk tahap yang mana.");
  if (m.status === "belum") throw new OpError(en ? "That stage hasn’t started yet. You can ask for a revision once I’ve worked on it." : "Tahap itu belum dimulai. Revisi bisa diajukan setelah tahap itu saya kerjakan.");
  if (t.length < 8) throw new OpError(en ? "Describe what should be revised first." : "Tulis dulu bagian yang ingin direvisi.");
  const used = (p.revisions ?? []).filter((r) => r.milestoneId === m.id).length;
  const limit = s.revisionLimit ?? 0;
  if (limit > 0 && used >= limit)
    throw new OpError(
      en
        ? `This stage has used its ${limit} free revisions. For anything more, please use the Changes form below so I can price it.`
        : `Revisi gratis untuk tahap ini sudah terpakai ${limit} kali. Untuk yang berikutnya, pakai form Perubahan di bawah supaya bisa saya hitung.`,
    );
  (p.revisions ??= []).unshift({ id: rid(6), at: iso(), milestoneId: m.id, text: t, status: "baru" });
  await save(p);
  await log("client", `${p.client.name} meminta revisi tahap "${m.title}"`, p.id);
  await notifyRheva(s, `Permintaan revisi: ${p.title}`, `${p.client.name} meminta revisi untuk tahap "${m.title}" (revisi ke-${used + 1}${limit > 0 ? ` dari ${limit}` : ""}): "${t}"`, p, base);
  return p.revisions![0].id;
}

export async function setRevisionStatus(id: string, revisionId: string, status: RevisionStatus) {
  const p = await must(id);
  const r = p.revisions?.find((x) => x.id === revisionId);
  if (!r) throw new OpError("Revisi tidak ditemukan");
  r.status = status;
  r.doneAt = status === "selesai" ? iso() : undefined;
  await save(p);
  const m = p.milestones.find((x) => x.id === r.milestoneId);
  await log("rheva", `Revisi tahap "${m?.title ?? ""}" ditandai ${status}`, p.id);
}

export async function estimateChangeOp(id: string, changeId: string) {
  const s = await store().getSettings();
  const p = await must(id);
  const c = p.changes.find((x) => x.id === changeId);
  if (!c) return;
  const e = await estimateChange(p, c.text);
  const pr = p.pricing;
  c.title = e.title;
  c.hours = e.hours;
  c.aiHours = e.hours;
  c.aiNote = e.note;
  c.amount = changePrice(e.hours, pr?.rate ?? s.rate, pr?.contingencyPct ?? s.contingencyPct, pr?.ppnPct ?? s.ppnPct).total;
  c.status = "dihitung";
  await save(p);
  await logAgent("perubahan", `Menghitung perubahan "${c.title}" di ${p.title}: ${c.hours} jam`, p.id, "Harga menunggu kamu");
}

export async function priceChange(id: string, changeId: string, title: string, hours: number) {
  const s = await store().getSettings();
  const p = await must(id);
  const c = p.changes.find((x) => x.id === changeId);
  if (!c) throw new OpError("Perubahan tidak ditemukan");
  if (!["baru", "dihitung", "dikirim"].includes(c.status)) throw new OpError("Perubahan ini sudah diputuskan");
  const pr = p.pricing;
  c.title = title.trim().slice(0, 120) || c.title || "Perubahan";
  c.hours = Math.max(0, Number(hours) || 0);
  c.amount = changePrice(c.hours, pr?.rate ?? s.rate, pr?.contingencyPct ?? s.contingencyPct, pr?.ppnPct ?? s.ppnPct).total;
  if (c.status === "baru") c.status = "dihitung";
  await save(p);
}

export async function sendChangeQuote(id: string, changeId: string, base: string) {
  const p = await must(id);
  const c = p.changes.find((x) => x.id === changeId);
  if (!c || c.hours == null || c.amount == null) throw new OpError("Hitung harganya dulu");
  c.status = "dikirim";
  c.sentAt = iso();
  await save(p);
  await sendEmail({ to: p.client.email, ...M.changeQuoteMail(await store().getSettings(), p, c.title ?? "Perubahan", c.hours, c.amount, base), kind: "perubahan", projectId: p.id });
  await log("rheva", `Mengirim harga perubahan "${c.title}" ke ${p.client.name}`, p.id);
}

export async function cancelChange(id: string, changeId: string) {
  const p = await must(id);
  const c = p.changes.find((x) => x.id === changeId);
  if (!c) return;
  c.status = "dibatalkan";
  c.decidedAt = iso();
  await save(p);
  await log("rheva", `Tidak melanjutkan perubahan "${c.title ?? "tanpa judul"}"`, p.id);
}

export async function clientDecideChange(token: string, changeId: string, approve: boolean, base: string) {
  const s = await store().getSettings();
  const p = await mustToken(token);
  const c = p.changes.find((x) => x.id === changeId);
  if (!c || c.status !== "dikirim") throw new OpError(p.brief.lang === "en" ? "This change isn’t waiting for your answer." : "Perubahan ini tidak sedang menunggu jawaban Anda.");
  c.decidedAt = iso();
  c.status = approve ? "disetujui" : "ditolak_client";
  if (approve) {
    const title = c.title ?? "Perubahan";
    const ms: Milestone = { id: rid(6), title: (p.brief.lang === "en" ? "Change: " : "Perubahan: ") + title, status: "belum", estHours: c.hours ?? 0 };
    // Sisipkan sebelum tahap terakhir (biasanya uji coba dan serah terima)
    const at = Math.max(0, p.milestones.length - 1);
    p.milestones.splice(at, 0, ms);
    // Trigger termin yang menunjuk ke tahap terakhir ikut bergeser
    for (const x of p.payments) if (x.trigger !== null && x.trigger >= at) x.trigger += 1;
    if (p.pricing) {
      p.pricing.milestones.splice(at, 0, { id: ms.id, title: ms.title });
      for (const it of p.pricing.items) if (it.milestone >= at) it.milestone += 1;
      p.pricing.items.push({ id: rid(6), title, detail: c.text.slice(0, 200), hours: c.hours ?? 0, milestone: at, extra: true });
    }
    p.payments.push({
      id: rid(6),
      label: (p.brief.lang === "en" ? "Additional: " : "Tambahan: ") + title,
      pct: 0,
      amount: c.amount ?? 0,
      trigger: null,
      changeId: c.id,
      status: "belum",
    });
  }
  await save(p);
  await log("client", `${p.client.name} ${approve ? "menyetujui" : "menolak"} harga perubahan "${c.title}"`, p.id, approve ? "Tagihan tambahan menunggu kamu" : undefined);
  await notifyRheva(s, `Perubahan ${approve ? "disetujui" : "ditolak"}: ${p.title}`, `${p.client.name} ${approve ? "menyetujui" : "menolak"} perubahan "${c.title}".`, p, base);
}

// ---------- Pengaturan ----------

export async function saveSettings(next: Settings) {
  const cur = await store().getSettings();
  const plans = next.plans
    .map((pl) => ({ ...pl, splits: pl.splits.map((x) => Math.max(0, Math.round(Number(x) || 0))).filter((x) => x > 0) }))
    .filter((pl) => pl.splits.length && pl.splits.reduce((a, b) => a + b, 0) === 100);
  if (!plans.length) throw new OpError("Minimal satu skema termin yang jumlahnya 100%");
  const s: Settings = {
    ...cur,
    rate: Math.max(0, Math.round(Number(next.rate) || 0)),
    contingencyPct: Math.max(0, Number(next.contingencyPct) || 0),
    ppnPct: Math.max(0, Number(next.ppnPct) || 0),
    weeklyCapacity: Math.max(1, Number(next.weeklyCapacity) || 30),
    monthlyTarget: Math.max(0, Math.round(Number(next.monthlyTarget) || 0)),
    proposalValidDays: Math.max(1, Math.round(Number(next.proposalValidDays) || 14)),
    invoiceDueDays: Math.max(1, Math.round(Number(next.invoiceDueDays) || 7)),
    revisionLimit: Math.max(0, Math.round(Number(next.revisionLimit) || 0)),
    plans,
    defaultPlanId: plans.some((p) => p.id === next.defaultPlanId) ? next.defaultPlanId : plans[0].id,
    bank: { name: next.bank.name.trim(), account: next.bank.account.trim(), holder: next.bank.holder.trim() },
    notifyEmail: next.notifyEmail.trim(),
    // catatan, pengaturan tiap AI, dan hasil kerja AI diubah dari tempatnya sendiri, jangan tertimpa data lama dari form ini
    ai: { ...cur.ai, ...next.ai, notes: cur.ai.notes, agents: cur.ai.agents, runs: cur.ai.runs },
  };
  await store().saveSettings(s);
  await log("rheva", "Mengubah pengaturan");
}

// Isi yang diatur dari Pengaturan: email, ketentuan proposal, instruksi AI, identitas usaha, situs, penerimaan.
export type ContentSection =
  | { section: "email"; emails: Settings["content"]["emails"] }
  | { section: "ketentuan"; clauses: Settings["content"]["clauses"] }
  | { section: "ai"; notes: string; agents?: Record<string, { on: boolean; instruction: string }> }
  | { section: "usaha"; business: Settings["business"] }
  | { section: "katalog"; catalog: Settings["content"]["catalog"] }
  | { section: "situs"; site: Settings["site"]; intake: Settings["intake"] };

export async function saveContent(input: ContentSection) {
  const cur = await store().getSettings();
  const s: Settings = structuredClone(cur);
  const str = (v: unknown, max = 8000) => String(v ?? "").slice(0, max);
  switch (input.section) {
    case "katalog": {
      const slug = (v: string, i: number) => (/^[a-z0-9_-]{1,20}$/i.test(v) ? v : `x${Date.now().toString(36)}${i}`);
      const items = (list: Settings["content"]["catalog"]["services"], withHint: boolean) => {
        const seen = new Set<string>();
        return list
          .map((x, i) => ({ k: slug(x.k, i), id: str(x.id, 80).trim(), en: str(x.en, 80).trim(), ...(withHint ? { hid: str(x.hid, 160).trim(), hen: str(x.hen, 160).trim() } : {}) }))
          .filter((x) => (x.id || x.en) && !seen.has(x.k) && seen.add(x.k))
          .map((x) => ({ ...x, id: x.id || x.en, en: x.en || x.id }));
      };
      const budgets = input.catalog.budgets
        .map((b) => ({ min: Math.max(0, Math.round(Number(b.min) || 0)), max: Math.max(0, Math.round(Number(b.max) || 0)) }))
        .filter((b) => !(b.min === 0 && b.max === 0) && (b.max === 0 || b.max > b.min));
      s.content.catalog = { services: items(input.catalog.services, true), features: items(input.catalog.features, false), budgets };
      break;
    }
    case "email": {
      const out: Settings["content"]["emails"] = {};
      for (const [k, v] of Object.entries(input.emails)) {
        const subject = str(v.subject, 300).trim();
        const text = str(v.text).trim();
        if (subject || text) out[k] = { subject, text };
      }
      s.content.emails = out;
      break;
    }
    case "ketentuan": {
      const clean = (list: Settings["content"]["clauses"]["id"]) =>
        list.map((c) => ({ title: str(c.title, 120).trim(), body: str(c.body, 2000).trim() })).filter((c) => c.title || c.body);
      s.content.clauses = { id: clean(input.clauses.id), en: clean(input.clauses.en) };
      break;
    }
    case "ai":
      s.ai.notes = str(input.notes, 4000).trim();
      if (input.agents) {
        const ids = ["harga", "proposal", "konsultan", "keuangan", "penagih", "progres", "perubahan"];
        s.ai.agents = Object.fromEntries(ids.map((k) => [k, { on: input.agents![k]?.on !== false, instruction: str(input.agents![k]?.instruction, 3000).trim() }]));
      }
      break;
    case "usaha": {
      const b = input.business;
      s.business = { name: str(b.name, 120).trim(), address: str(b.address, 400).trim(), npwp: str(b.npwp, 40).trim(), phone: str(b.phone, 40).trim(), signoff: str(b.signoff, 200).trim() };
      break;
    }
    case "situs": {
      const wa = str(input.site.whatsapp, 30).replace(/\D/g, "").replace(/^0/, "62");
      const tiers = input.site.tiers.map((t, i) => ({
        id: t.id || `t${i + 1}`,
        name: { id: str(t.name.id, 80).trim(), en: str(t.name.en, 80).trim() },
        desc: { id: str(t.desc.id, 240).trim(), en: str(t.desc.en, 240).trim() },
        from: Math.max(0, Math.round(Number(t.from) || 0)),
        to: Math.max(0, Math.round(Number(t.to) || 0)),
      }));
      s.site = { whatsapp: wa, priceShow: Boolean(input.site.priceShow), priceNote: { id: str(input.site.priceNote.id, 300).trim(), en: str(input.site.priceNote.en, 300).trim() }, tiers };
      s.intake = { open: Boolean(input.intake.open), closedNote: { id: str(input.intake.closedNote.id, 300).trim(), en: str(input.intake.closedNote.en, 300).trim() } };
      break;
    }
  }
  await store().saveSettings(s);
  await log("rheva", `Mengubah pengaturan: ${input.section}`);
}

export { termLabel };

export interface CustomInvoiceInput {
  id?: string;
  number?: string;
  lang: Lang;
  clientName: string;
  clientOrg?: string;
  clientAddress?: string;
  clientNpwp?: string;
  title: string;
  items: CustomInvoiceItem[];
  ppnPct: number;
  status: "ditagih" | "lunas";
  issuedAt: string;
  dueAt?: string;
  paidAt?: string;
  note?: string;
}

export async function saveCustomInvoice(input: CustomInvoiceInput): Promise<CustomInvoice> {
  const clip = (v: unknown, max: number) => String(v ?? "").slice(0, max).trim();
  const clientName = clip(input.clientName, 120);
  const title = clip(input.title, 180);
  if (!clientName || !title) throw new OpError("Nama client dan judul pekerjaan wajib diisi.");
  const items = (input.items ?? [])
    .map((it) => ({
      title: clip(it.title, 200),
      detail: clip(it.detail ?? "", 300) || undefined,
      amount: Math.max(0, Math.round(Number(it.amount) || 0)),
    }))
    .filter((it) => it.title && it.amount > 0);
  if (!items.length) throw new OpError("Tambahkan minimal satu rincian pekerjaan dengan nominal lebih dari 0.");

  const ppnPct = Math.max(0, Math.min(100, Number(input.ppnPct) || 0));
  const subtotal = items.reduce((a, b) => a + b.amount, 0);
  const ppn = Math.round((subtotal * ppnPct) / 100);
  const total = subtotal + ppn;
  const now = iso();
  const existing = input.id ? await store().getCustomInvoice(input.id) : null;
  const issuedAt = clip(input.issuedAt, 32) || now.slice(0, 10);
  const status: "ditagih" | "lunas" = input.status === "lunas" ? "lunas" : "ditagih";
  const number = clip(input.number ?? "", 60) || existing?.number || (await issueNumber("custom", { clientName: input.clientOrg || clientName, title: `Custom invoice ${input.clientOrg || clientName}` }));

  const inv: CustomInvoice = {
    id: existing?.id ?? rid(10),
    token: existing?.token ?? clientToken(input.clientOrg, clientName),
    number,
    lang: input.lang === "en" ? "en" : "id",
    clientName,
    clientOrg: clip(input.clientOrg ?? "", 160) || undefined,
    clientAddress: clip(input.clientAddress ?? "", 300) || undefined,
    clientNpwp: clip(input.clientNpwp ?? "", 40) || undefined,
    title,
    items,
    ppnPct,
    subtotal,
    ppn,
    total,
    status,
    issuedAt,
    dueAt: clip(input.dueAt ?? "", 32) || undefined,
    paidAt: status === "lunas" ? clip(input.paidAt ?? "", 32) || issuedAt : undefined,
    note: clip(input.note ?? "", 600) || undefined,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await store().saveCustomInvoice(inv);
  await log("rheva", `${existing ? "Memperbarui" : "Membuat"} custom invoice ${inv.number} untuk ${inv.clientOrg || inv.clientName}`);
  return inv;
}

export async function markCustomInvoicePaid(id: string): Promise<CustomInvoice> {
  const inv = await store().getCustomInvoice(id);
  if (!inv) throw new OpError("Invoice tidak ditemukan.");
  const next: CustomInvoice = {
    ...inv,
    status: "lunas",
    paidAt: inv.paidAt || new Date().toISOString().slice(0, 10),
    updatedAt: iso(),
  };
  await store().saveCustomInvoice(next);
  await log("rheva", `Menandai lunas custom invoice ${inv.number}`);
  return next;
}

export async function deleteCustomInvoice(id: string): Promise<void> {
  const inv = await store().getCustomInvoice(id);
  if (!inv) return;
  await store().deleteCustomInvoice(id);
  await log("rheva", `Menghapus custom invoice ${inv.number}`);
}

// ---------- Hapus data (Pengaturan > Hapus data) ----------

/** Teks yang harus diketik persis untuk menghapus data. Diperiksa lagi di server, bukan hanya di tombol. */
export const WIPE_PHRASE = "HAPUS DATA";

/**
 * Menghapus data uji supaya database tidak penuh. Project ikut membawa aktivitas, email terkirim, pembayaran,
 * revisi, dan kabarnya. Pengaturan, harga, template, dan nomor urut proposal tidak disentuh.
 */
export async function wipeData(
  input: { projectIds: string[]; invoiceIds: string[]; loose: boolean; allActivity?: boolean; allOutbox?: boolean },
  phrase: string,
) {
  if (phrase.trim() !== WIPE_PHRASE) throw new OpError(`Ketik ${WIPE_PHRASE} persis buat lanjut`);
  const [projects, invoices] = await Promise.all([store().listProjects(), store().listCustomInvoices()]);
  const pids = projects.filter((p) => input.projectIds.includes(p.id)).map((p) => p.id);
  const iids = invoices.filter((x) => input.invoiceIds.includes(x.id)).map((x) => x.id);
  const allActivity = Boolean(input.allActivity);
  const allOutbox = Boolean(input.allOutbox);
  if (!pids.length && !iids.length && !input.loose && !allActivity && !allOutbox) throw new OpError("Belum ada yang dipilih buat dihapus");
  if (pids.length) await store().deleteProjects(pids);
  for (const iid of iids) await store().deleteCustomInvoice(iid);
  if (input.loose) await store().deleteLooseRecords();
  if (allActivity || allOutbox) await store().clearLogs({ activity: allActivity, outbox: allOutbox });
  // Kalau riwayat aktivitas dikosongkan, jangan langsung diisi lagi dengan catatan penghapusan ini.
  if (!allActivity) {
    const parts = [
      pids.length ? `${pids.length} project` : "",
      iids.length ? `${iids.length} custom invoice` : "",
      input.loose ? "catatan aktivitas umum" : "",
      allOutbox ? "arsip email terkirim" : "",
    ].filter(Boolean);
    await log("rheva", `Menghapus data: ${parts.join(", ")}`);
  }
  return { projects: pids.length, invoices: iids.length };
}

// ---------- Penomoran (Pengaturan > Penomoran) ----------

export async function saveNumbering(n: Partial<Numbering>) {
  const s = await store().getSettings();
  s.numbering = normalizeNumbering(n);
  await store().saveSettings(s);
  await log("rheva", "Mengubah pengaturan: penomoran");
}

/** Mengatur nomor berikutnya satu seri pada periode berjalan. Nomor di atasnya dibebaskan dari buku nomor. */
export async function setCounterNext(series: string, period: string, next: number) {
  const n = Math.round(Number(next));
  if (!(n >= 1 && n <= 999999)) throw new OpError("Nomor berikutnya harus angka 1 sampai 999999");
  await store().setSeqNext(series, period, n);
  await log("rheva", `Mengatur nomor berikutnya ${series} (${period}) jadi ${n}`);
}

export async function voidNumber(series: string, period: string, n: number, voided: boolean) {
  await store().voidSeq(series, period, n, voided);
  await log("rheva", `${voided ? "Menandai batal" : "Membatalkan tanda batal"} nomor urut ${n} (${series}, ${period})`);
}

/** Dokumen yang formatnya memakai {NO} diberi nomor saat Rheva menerbitkannya dari tab Dokumen. */
export async function issueDocNumber(id: string, kind: Exclude<NumKind, "proposal" | "invoice" | "kuitansi" | "custom">, changeIndex?: number) {
  const p = await must(id);
  if (isProvisional(p.number)) throw new OpError("Kirim proposalnya dulu, nomor dokumen ikut nomor project");
  const key = kind === "addendum" ? `addendum-${(changeIndex ?? 0) + 1}` : kind;
  const cur = p.docs?.[key];
  if (cur?.no?.trim()) return cur.no;
  const ke = kind === "addendum" ? (changeIndex ?? 0) + 1 : undefined;
  const no = await issueNumber(kind, { p, ke });
  (p.docs ??= {})[key] = { ...cur, no };
  await save(p);
  await log("rheva", `Menerbitkan nomor ${no} untuk ${p.title}`, p.id);
  return no;
}
