// Data yang boleh dilihat client lewat link pribadinya.
// Catatan internal (analisis AI, jam kerja, tarif per jam) tidak ikut dikirim ke browser client.
import type { Lang, Project, Settings, Stage } from "./types";

export interface PublicProject {
  token: string;
  number: string;
  title: string;
  stage: Stage;
  lang: Lang;
  createdAt: string;
  client: { name: string; org?: string; email: string };
  brief: { what: string; deadline?: string; budget?: string };
  questions: { id: string; text: string; answer?: string; answeredAt?: string }[];
  proposal?: Project["proposal"];
  revisionNote?: Project["revisionNote"];
  approval?: Project["approval"];
  rejection?: { at: string; reason: string };
  milestones: { id: string; title: string; status: string; startedAt?: string; doneAt?: string }[];
  updates: { id: string; at: string; text: string; milestoneId?: string }[];
  payments: { id: string; label: string; amount: number; status: string; invoicedAt?: string; paidAt?: string; paidAmount?: number; clientMarkedAt?: string; extra: boolean }[];
  changes: { id: string; at: string; text: string; title?: string; status: string; hours?: number; amount?: number }[];
  revisionLimit: number;
  revisions: { id: string; at: string; milestoneId: string; text: string; status: string; doneAt?: string }[];
  bank?: Settings["bank"];
  startedAt?: string;
  finishedAt?: string;
}

export function toPublic(p: Project, s: Settings): PublicProject {
  const needsBank = p.payments.some((x) => x.status === "ditagih");
  return {
    token: p.token,
    number: p.number,
    title: p.title,
    stage: p.stage,
    lang: p.brief.lang,
    createdAt: p.createdAt,
    client: { name: p.client.name, org: p.client.org, email: p.client.email },
    brief: { what: p.brief.what, deadline: p.brief.deadline, budget: p.brief.budget },
    questions: p.questions.map((q) => ({ id: q.id, text: q.text, answer: q.answer, answeredAt: q.answeredAt })),
    proposal: p.proposal,
    revisionNote: p.revisionNote,
    approval: p.approval,
    rejection: p.rejection,
    milestones: p.milestones.map((m) => ({ id: m.id, title: m.title, status: m.status, startedAt: m.startedAt, doneAt: m.doneAt })),
    updates: p.updates.map((u) => ({ id: u.id, at: u.at, text: u.text, milestoneId: u.milestoneId })),
    payments: p.payments.map((x) => ({
      id: x.id,
      label: x.label,
      amount: x.amount,
      status: x.status,
      invoicedAt: x.invoicedAt,
      paidAt: x.paidAt,
      paidAmount: x.paidAmount,
      clientMarkedAt: x.clientMarkedAt,
      extra: Boolean(x.changeId),
    })),
    changes: p.changes
      .filter((c) => c.status !== "dibatalkan")
      .map((c) => ({ id: c.id, at: c.at, text: c.text, title: c.title, status: c.status, hours: ["dikirim", "disetujui", "ditolak_client"].includes(c.status) ? c.hours : undefined, amount: ["dikirim", "disetujui", "ditolak_client"].includes(c.status) ? c.amount : undefined })),
    revisionLimit: s.revisionLimit ?? 0,
    revisions: (p.revisions ?? []).map((r) => ({ id: r.id, at: r.at, milestoneId: r.milestoneId, text: r.text, status: r.status, doneAt: r.doneAt })),
    bank: needsBank && s.bank.account ? s.bank : undefined,
    startedAt: p.startedAt,
    finishedAt: p.finishedAt,
  };
}
