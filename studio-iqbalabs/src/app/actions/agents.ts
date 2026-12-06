"use server";
import { revalidatePath } from "next/cache";
import { requireFounder } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { appUrl } from "@/lib/url";
import { sendEmail } from "@/lib/email";
import { log } from "@/lib/log";
import { salam } from "@/lib/mail";
import * as ops from "@/lib/ops";
import * as ag from "@/lib/agents";
import type { Pricing } from "@/lib/types";

// Aksi untuk tujuh AI pembantu administrasi (Ruang rancang ada di actions/rancang.ts). Semuanya hanya menyusun saran atau draf;
// satu-satunya yang mengirim sesuatu ke client adalah sendReminderAction, dan itu menunggu kamu menekan tombolnya.

export type AgentResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

async function run<T>(fn: () => Promise<T>, message?: string): Promise<AgentResult<T>> {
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

export async function priceAdviceAction(id: string, pricing: Pricing) {
  return run(() => ag.priceAdvice(id, pricing));
}

export async function writeProposalAction(id: string, pricing: Pricing) {
  return run(() => ag.writeProposal(id, pricing));
}

export async function consultAction(id: string) {
  return run(() => ag.consult(id), "Konsultan selesai menilai");
}

export async function financeAction() {
  return run(() => ag.financeReview(), "Analisis keuangan diperbarui");
}

export async function progressAction() {
  return run(() => ag.progressWatch(), "Pemeriksaan project selesai");
}

export async function scopeAction(id: string, kind: "revisi" | "perubahan", refId: string) {
  return run(() => ag.scopeCheck(id, kind, refId));
}

export async function reminderDraftAction(id: string, paymentId: string) {
  const base = await appUrl();
  return run(() => ag.draftReminder(id, paymentId, base));
}

/** Mengirim pengingat yang sudah kamu baca dan ubah. Tidak ada AI yang mengirim ini sendiri. */
export async function sendReminderAction(id: string, paymentId: string, subject: string, body: string) {
  return run(async () => {
    const [p, s] = await Promise.all([getStore().getProject(id), getStore().getSettings()]);
    if (!p) throw new ops.OpError("Project tidak ditemukan");
    const x = p.payments.find((y) => y.id === paymentId);
    if (!x) throw new ops.OpError("Termin tidak ditemukan");
    if (!subject.trim() || !body.trim()) throw new ops.OpError("Judul dan isi email tidak boleh kosong");
    if (!p.client.email) throw new ops.OpError("Client ini belum punya email");
    await sendEmail({ to: p.client.email, subject: subject.trim(), text: `${body.trim()}\n\n${salam(s, p.brief.lang)}`, kind: "pengingat", projectId: p.id });
    await log("rheva", `Mengirim pengingat ${x.label.split(",")[0].toLowerCase()} ke ${p.client.name}`, p.id);
  }, "Pengingat terkirim");
}

export async function setAgentOnAction(agentId: string, on: boolean) {
  return run(async () => {
    const s = await getStore().getSettings();
    const cur = s.ai.agents?.[agentId];
    s.ai.agents = { ...(s.ai.agents ?? {}), [agentId]: { on, instruction: cur?.instruction ?? "" } };
    await getStore().saveSettings(s);
  });
}
