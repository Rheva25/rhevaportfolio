"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import type { Milestone, Pricing, Settings } from "@/lib/types";
import type { Numbering } from "@/lib/numfmt";
import { randomBytes } from "crypto";
import { COOKIE, SESSION_MAX_AGE, authMode, authSecret, bumpPending2faTries, clearAttempts, clearPending2faCookie, email2faActive, founderOtpEmail, getLockRemainingMs, makeLocalSession, passwordOk, readPending2faCookie, recordFailedAttempt, requireFounder, setPending2faCookie, setSessionCookie } from "@/lib/auth";
import { generateOtpCode, hashOtp, verifyOtpHash } from "@/lib/otp";
import { sendEmail } from "@/lib/email";
import { appUrl } from "@/lib/url";
import * as ops from "@/lib/ops";
import { seedSample, clearSample } from "@/lib/sample";
import { allow, clientIp, reset } from "@/lib/throttle";

export type Result<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

async function run<T>(fn: () => Promise<T>, message?: string): Promise<Result<T>> {
  await requireFounder();
  try {
    const data = await fn();
    revalidatePath("/", "layout");
    return { ok: true, data, message };
  } catch (e) {
    if (e instanceof ops.OpError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Ada yang gagal di server. Coba lagi, atau cek log terminal." };
  }
}

// ---------- Login ----------

function maskEmail(e: string): string {
  const [user, dom] = e.split("@");
  if (!user || !dom) return e;
  return `${user.slice(0, 2)}${"*".repeat(Math.max(2, user.length - 2))}@${dom}`;
}

export async function loginPassword(_: unknown, fd: FormData): Promise<Result<{ step?: "email"; maskedEmail?: string }>> {
  if (authMode() !== "password") return { ok: false, error: "Login dengan password tidak aktif" };
  if (String(fd.get("website") ?? "").trim()) {
    await new Promise((r) => setTimeout(r, 800));
    return { ok: false, error: "Password salah" };
  }
  const lockMs = await getLockRemainingMs();
  const ipKey = `login:${await clientIp()}`;
  if (lockMs > 0 || !allow(ipKey, 8, 15 * 60 * 1000)) {
    const mins = Math.max(1, Math.ceil((lockMs || 15 * 60 * 1000) / 60000));
    return { ok: false, error: `Terlalu banyak percobaan. Coba lagi ${mins} menit lagi.` };
  }
  if (!passwordOk(String(fd.get("password") ?? ""))) {
    const res = await recordFailedAttempt();
    await new Promise((r) => setTimeout(r, 700));
    return {
      ok: false,
      error: res.locked
        ? `Terlalu banyak percobaan gagal. Dikunci selama ${res.lockMinutes} menit.`
        : `Password salah (sisa ${res.remainingTries} percobaan)`,
    };
  }
  reset(ipKey);
  await clearAttempts();

  if (email2faActive()) {
    const to = founderOtpEmail();
    const code = generateOtpCode();
    const salt = randomBytes(12).toString("base64url");
    const otpHash = hashOtp(code, salt, authSecret());
    await setPending2faCookie(otpHash, salt);
    const entry = await sendEmail({
      to,
      subject: `Kode Masuk Dashboard: ${code}`,
      text: `Kode verifikasi 2FA untuk masuk ke dashboard Studio Iqbalabs:\n\n${code}\n\nBerlaku selama 5 menit. Jika bukan kamu yang mencoba masuk, segera ganti FOUNDER_PASSWORD.`,
      kind: "login_otp",
    });
    if (entry.status !== "terkirim") {
      await clearPending2faCookie();
      return { ok: false, error: "Password benar, tetapi gagal mengirim kode OTP ke email. Cek Resend." };
    }
    return { ok: true, data: { step: "email", maskedEmail: maskEmail(to) } };
  }

  await setSessionCookie(makeLocalSession());
  redirect("/dashboard");
}

export async function verifyEmailOtpAction(_: unknown, fd: FormData): Promise<Result> {
  if (authMode() !== "password") return { ok: false, error: "Login dengan password tidak aktif" };
  const pending = await readPending2faCookie();
  if (!pending) return { ok: false, error: "Sesi verifikasi kedaluwarsa. Masukkan password lagi." };
  if (pending.tries >= 5) {
    await clearPending2faCookie();
    return { ok: false, error: "Terlalu banyak kode salah. Masukkan password lagi." };
  }
  const code = String(fd.get("code") ?? "").trim();
  if (!verifyOtpHash(code, pending.salt, authSecret(), pending.otpHash)) {
    await bumpPending2faTries(pending);
    await new Promise((r) => setTimeout(r, 500));
    const left = Math.max(0, 4 - pending.tries);
    return { ok: false, error: left > 0 ? `Kode OTP salah (sisa ${left} percobaan)` : "Kode OTP salah. Masukkan password lagi." };
  }
  await clearPending2faCookie();
  await setSessionCookie(makeLocalSession());
  redirect("/dashboard");
}

export async function cancel2faAction(): Promise<void> {
  await clearPending2faCookie();
}

export async function loginLocal(): Promise<void> {
  if (authMode() !== "lokal") redirect("/masuk");
  await setSessionCookie(makeLocalSession());
  redirect("/dashboard");
}

export async function loginFirebase(idToken: string): Promise<Result> {
  if (authMode() !== "firebase") return { ok: false, error: "Login Google tidak aktif" };
  try {
    const { getAuth } = await import("firebase-admin/auth");
    const { firebaseAdminApp } = await import("@/lib/store/firestore");
    const auth = getAuth(firebaseAdminApp());
    const decoded = await auth.verifyIdToken(idToken);
    if (decoded.email?.toLowerCase() !== process.env.FOUNDER_EMAIL!.toLowerCase()) return { ok: false, error: "Akun ini tidak punya akses ke dashboard" };
    const cookie = await auth.createSessionCookie(idToken, { expiresIn: SESSION_MAX_AGE * 1000 });
    await setSessionCookie(cookie);
    return { ok: true };
  } catch {
    return { ok: false, error: "Login gagal. Coba lagi." };
  }
}

export async function logout() {
  (await cookies()).delete(COOKIE);
  redirect("/masuk");
}

// ---------- Request dan proposal ----------

export async function runAnalysisAction(id: string) {
  return run(async () => {
    await ops.analyze(id);
  }, "Analisis selesai");
}

export async function savePricingAction(id: string, pricing: Pricing) {
  return run(async () => {
    await ops.savePricing(id, pricing);
  }, "Harga tersimpan");
}

export async function sendProposalAction(id: string, pricing: Pricing, note: string) {
  const base = await appUrl();
  return run(async () => {
    await ops.savePricing(id, pricing);
    await ops.sendProposal(id, base, note);
  }, "Proposal terkirim ke email client");
}

export async function askQuestionsAction(id: string, questions: string[]) {
  const base = await appUrl();
  return run(() => ops.askQuestions(id, questions, base), "Pertanyaan terkirim");
}

export async function continueToPricingAction(id: string) {
  return run(() => ops.continueToPricing(id));
}

export async function rejectAction(id: string, reason: string, notify: boolean) {
  return run(() => ops.rejectRequest(id, reason, notify), "Request ditutup");
}

export async function reopenAction(id: string) {
  return run(() => ops.reopenRequest(id));
}

// ---------- Project ----------

export async function startProjectAction(id: string, invoiceFirst: boolean) {
  const base = await appUrl();
  return run(() => ops.startProject(id, invoiceFirst, base), invoiceFirst ? "Project dimulai dan tagihan termin 1 terkirim" : "Project dimulai");
}

export async function sendInvoiceAction(id: string, paymentId: string) {
  const base = await appUrl();
  return run(() => ops.sendInvoice(id, paymentId, base), "Tagihan terkirim");
}

export async function recordPaymentAction(id: string, paymentId: string, amount: number, paidAt: string, receipt: boolean) {
  const base = await appUrl();
  return run(() => ops.recordPayment(id, paymentId, amount, paidAt, receipt, base), "Pembayaran tercatat");
}

export async function addExpenseAction(id: string, label: string, amount: number, day: string, category: string) {
  return run(() => ops.addExpense(id, label, amount, day, category));
}

export async function deleteExpenseAction(id: string, expenseId: string) {
  return run(() => ops.deleteExpense(id, expenseId));
}

export async function undoPaymentAction(id: string, paymentId: string) {
  return run(() => ops.undoPayment(id, paymentId));
}

export async function draftMilestoneAction(id: string, msId: string, kind: "mulai" | "selesai", notes: string) {
  return run(() => ops.draftMilestone(id, msId, kind, notes));
}

export async function setMilestoneAction(id: string, msId: string, status: Milestone["status"], text: string, email: boolean, startNext: boolean) {
  const base = await appUrl();
  return run(() => ops.setMilestone(id, msId, status, { text, email, startNext }, base), "Tahap diperbarui");
}

export async function postUpdateAction(id: string, text: string, email: boolean) {
  const base = await appUrl();
  return run(() => ops.postUpdate(id, text, email, base), email ? "Kabar terkirim" : "Kabar tersimpan");
}

export async function logHoursAction(id: string, hours: number, note: string, msId: string, day: string) {
  return run(() => ops.logHours(id, hours, note, msId, day), "Jam tercatat");
}

export async function deleteHoursAction(id: string, entryId: string) {
  return run(() => ops.deleteHours(id, entryId));
}

export async function completeProjectAction(id: string) {
  return run(() => ops.completeProject(id), "Project selesai");
}

export async function estimateChangeAction(id: string, changeId: string) {
  return run(() => ops.estimateChangeOp(id, changeId), "Perubahan dihitung ulang");
}

export async function priceChangeAction(id: string, changeId: string, title: string, hours: number) {
  return run(() => ops.priceChange(id, changeId, title, hours), "Harga perubahan tersimpan");
}

export async function sendChangeAction(id: string, changeId: string, title: string, hours: number) {
  const base = await appUrl();
  return run(async () => {
    await ops.priceChange(id, changeId, title, hours);
    await ops.sendChangeQuote(id, changeId, base);
  }, "Harga perubahan terkirim ke client");
}

export async function cancelChangeAction(id: string, changeId: string) {
  return run(() => ops.cancelChange(id, changeId));
}

// ---------- Pengaturan dan data contoh ----------

export async function saveSettingsAction(s: Settings) {
  return run(() => ops.saveSettings(s), "Pengaturan tersimpan");
}

export async function saveContentAction(input: ops.ContentSection) {
  return run(() => ops.saveContent(input), "Tersimpan");
}

export async function createManualAction(raw: Record<string, string>, ack: boolean) {
  const base = await appUrl();
  const r = await run(() => ops.createManualRequest(raw, ack, base));
  return r.ok ? ({ ok: true, data: { id: r.data!.id } } as Result<{ id: string }>) : r;
}

export async function saveDocRecordAction(id: string, key: string, rec: { no: string; date: string; note: string }) {
  return run(() => ops.saveDocRecord(id, key, rec), "Tercatat");
}

export async function saveClientDocAction(id: string, d: { org: string; npwp: string; address: string; signer: string; signerTitle: string }) {
  return run(() => ops.saveClientDoc(id, d), "Data client untuk dokumen tersimpan");
}

export async function saveNotesAction(id: string, text: string) {
  return run(() => ops.saveNotes(id, text), "Catatan tersimpan");
}

export async function addTodoAction(text: string, due: string, projectId: string) {
  return run(() => ops.addTodo(text, due, projectId));
}

export async function toggleTodoAction(id: string) {
  return run(() => ops.toggleTodo(id));
}

export async function deleteTodoAction(id: string) {
  return run(() => ops.deleteTodo(id));
}

export async function seedSampleAction() {
  return run(() => seedSample(), "Data contoh sudah diisi");
}

export async function clearSampleAction() {
  return run(() => clearSample(), "Data contoh sudah dihapus");
}

export async function wipeDataAction(input: { projectIds: string[]; invoiceIds: string[]; loose: boolean; allActivity: boolean; allOutbox: boolean }, phrase: string) {
  return run(() => ops.wipeData(input, phrase), "Data terpilih sudah dihapus");
}

/** Dipakai tombol "analisis di belakang layar" supaya halaman tidak menunggu. */
export async function analyzeLaterAction(id: string) {
  await requireFounder();
  after(() => ops.analyze(id));
  return { ok: true } as Result;
}

export async function saveAiAction(ai: Settings["ai"]) {
  return run(async () => {
    const { getStore } = await import("@/lib/store");
    const s = await getStore().getSettings();
    // notes diatur dari Pengaturan > Instruksi AI, jangan tertimpa data lama
    const { notes: _notes, agents: _agents, runs: _runs, ...flags } = ai;
    void _notes;
    void _agents;
    void _runs;
    await ops.saveSettings({ ...s, ai: { ...s.ai, ...flags } });
  });
}

export async function setRevisionStatusAction(id: string, revisionId: string, status: "baru" | "dikerjakan" | "selesai") {
  return run(() => ops.setRevisionStatus(id, revisionId, status));
}

export async function saveCustomInvoiceAction(input: ops.CustomInvoiceInput) {
  return run(() => ops.saveCustomInvoice(input), "Custom invoice tersimpan");
}

export async function markCustomInvoicePaidAction(id: string) {
  return run(() => ops.markCustomInvoicePaid(id), "Ditandai lunas");
}

export async function deleteCustomInvoiceAction(id: string) {
  return run(() => ops.deleteCustomInvoice(id), "Custom invoice dihapus");
}

// ---------- Penomoran ----------

export async function saveNumberingAction(n: Numbering) {
  return run(() => ops.saveNumbering(n), "Penomoran tersimpan. Berlaku untuk nomor berikutnya.");
}

export async function setCounterNextAction(series: string, period: string, next: number) {
  return run(() => ops.setCounterNext(series, period, next), "Nomor berikutnya sudah diatur");
}

export async function voidNumberAction(series: string, period: string, n: number, voided: boolean) {
  return run(() => ops.voidNumber(series, period, n, voided), voided ? "Nomor ditandai batal" : "Tanda batal dihapus");
}

export async function issueDocNumberAction(id: string, kind: Parameters<typeof ops.issueDocNumber>[1], changeIndex?: number) {
  return run(() => ops.issueDocNumber(id, kind, changeIndex), "Nomor diterbitkan");
}
