"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { appUrl } from "@/lib/url";
import { getStore } from "@/lib/store";
import * as ops from "@/lib/ops";
import { resolveCatalog } from "@/lib/catalog";
import { allow, clientIp } from "@/lib/throttle";

export type ClientResult = { ok: true; message?: string; data?: Record<string, string> } | { ok: false; error: string };

async function run(token: string, fn: () => Promise<unknown>, message?: string): Promise<ClientResult> {
  try {
    await fn();
    revalidatePath(`/p/${token}`);
    revalidatePath("/dashboard", "layout");
    return { ok: true, message };
  } catch (e) {
    if (e instanceof ops.OpError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Something went wrong. Please try again. / Ada yang gagal, silakan coba lagi." };
  }
}

/** Form kebutuhan di landing page. */
export async function submitIntake(_: unknown, fd: FormData): Promise<ClientResult> {
  const raw: Record<string, unknown> = { ...Object.fromEntries(fd.entries()), features: fd.getAll("features") };
  // Kolom jebakan untuk bot. Manusia tidak melihat kolom ini.
  if (String(raw.website ?? "").trim()) return { ok: true, data: { token: "", name: String(raw.name ?? ""), email: String(raw.email ?? "") } };
  if (!allow(`intake:${await clientIp()}`, 5, 60 * 60 * 1000)) return { ok: false, error: "Terlalu banyak pengiriman dari jaringan ini. Coba lagi satu jam lagi. / Too many submissions, please try again in an hour." };
  const st = await getStore().getSettings();
  if (!st.intake.open) return { ok: false, error: "Form kebutuhan sedang ditutup. / The request form is currently closed." };
  const v = ops.validateIntake(raw, resolveCatalog(st));
  if ("error" in v) return { ok: false, error: v.error };
  const base = await appUrl();
  try {
    const p = await ops.createRequest(v);
    after(() => ops.afterNewRequest(p.id, base).catch((e) => console.error("afterNewRequest", e)));
    revalidatePath("/dashboard", "layout");
    return { ok: true, data: { token: p.token, name: p.client.name, email: p.client.email, url: `${base}/p/${p.token}` } };
  } catch (e) {
    console.error(e);
    return { ok: false, error: v.lang === "en" ? "Sorry, it didn’t go through. Please try again." : "Maaf, belum terkirim. Silakan coba lagi." };
  }
}

export async function approveAction(token: string, name: string) {
  const base = await appUrl();
  return run(token, () => ops.clientApprove(token, name, base));
}

export async function reviseAction(token: string, text: string) {
  const base = await appUrl();
  return run(token, () => ops.clientRevise(token, text, base));
}

export async function answerAction(token: string, answers: Record<string, string>) {
  const base = await appUrl();
  return run(token, () => ops.clientAnswer(token, answers, base));
}

export async function transferredAction(token: string, paymentId: string, note: string) {
  const base = await appUrl();
  return run(token, () => ops.clientMarkTransferred(token, paymentId, note, base));
}

export async function changeRequestAction(token: string, text: string) {
  const base = await appUrl();
  return run(token, async () => {
    await ops.clientSubmitChange(token, text, base);
    const s = await getStore().getSettings();
    const p = await getStore().getProjectByToken(token);
    const c = p?.changes[0];
    if (p && c && s.ai.autoEstimateChanges) after(() => ops.estimateChangeOp(p.id, c.id).catch((e) => console.error(e)));
  });
}

export async function decideChangeAction(token: string, changeId: string, approve: boolean) {
  const base = await appUrl();
  return run(token, () => ops.clientDecideChange(token, changeId, approve, base));
}

export async function revisionAction(token: string, milestoneId: string, text: string) {
  const base = await appUrl();
  return run(token, () => ops.clientSubmitRevision(token, milestoneId, text, base));
}
