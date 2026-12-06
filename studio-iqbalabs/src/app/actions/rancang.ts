"use server";
import { revalidatePath } from "next/cache";
import { requireFounder } from "@/lib/auth";
import * as ops from "@/lib/ops";
import * as rr from "@/lib/rancang/server";
import type { DesignBrief, DesignState, MemberId, MemberRun } from "@/lib/rancang/types";

// Aksi Ruang rancang. Hanya Rheva (dashboard). Tidak ada yang dikirim ke client.

export type RancangResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

async function run<T>(fn: () => Promise<T>, message?: string): Promise<RancangResult<T>> {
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

export async function pmSendAction(id: string, text: string) {
  return run<DesignState>(() => rr.pmTurn(id, text));
}

export async function saveBriefAction(id: string, brief: DesignBrief) {
  return run(() => rr.saveBrief(id, brief), "Rangkuman tersimpan");
}

export async function applyBriefAction(id: string, mode: "ganti" | "tambah") {
  return run(() => rr.applyBrief(id, mode), mode === "ganti" ? "Daftar pekerjaan diganti dari rangkuman" : "Pekerjaan dari rangkuman ditambahkan");
}

export async function runMemberAction(id: string, m: MemberId) {
  return run<MemberRun>(() => rr.runMember(id, m));
}

export async function saveMemberEditAction(id: string, m: MemberId, markdown: string) {
  return run(() => rr.saveMemberEdit(id, m, markdown), "Ubahan tersimpan");
}

export async function saveAnswersAction(id: string, answers: Record<string, string>) {
  return run(() => rr.saveAnswers(id, answers), "Jawaban tersimpan");
}
