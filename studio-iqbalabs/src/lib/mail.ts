// Isi email. Teksnya ada di templates.ts dan bisa diubah Rheva dari dashboard.
// Di sini hanya mengisi kata kunci ({nama}, {link}, dst) dari data project.
import type { Lang, Payment, Project, Settings } from "./types";
import { date, rp } from "./format";
import { renderMail, type MailKind } from "./templates";

function first(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}

function link(base: string, p: Project) {
  return `${base}/p/${p.token}`;
}

/** Penutup email: "Salam," lalu nama dari Pengaturan > Identitas usaha. */
export function salam(s: Settings, lang: Lang) {
  return `${lang === "en" ? "Best," : "Salam,"}\n${s.business.signoff.trim() || "Rheva\nIqbalabs"}`;
}

type Mail = { subject: string; text: string };

function build(s: Settings, kind: MailKind, p: Project, base: string, extra: Record<string, string> = {}): Mail {
  const L = p.brief.lang;
  return renderMail(kind, L, { nama: first(p.client.name), judul: p.title, link: link(base, p), salam: salam(s, L), ...extra }, s.content.emails);
}

export function ackMail(s: Settings, p: Project, base: string): Mail {
  return build(s, "ack", p, base);
}

export function notifyNewMail(p: Project, base: string): Mail {
  return {
    subject: `Request baru: ${p.title} (${p.client.org || p.client.name})`,
    text: `Ada request baru dari ${p.client.name}${p.client.org ? `, ${p.client.org}` : ""} (${p.client.email}).\n\n"${p.brief.what}"\n\nBuka di dashboard: ${base}/dashboard/p/${p.id}`,
  };
}

export function questionsMail(s: Settings, p: Project, base: string, questions: string[]): Mail {
  return build(s, "questions", p, base, { daftar: questions.map((q, i) => `${i + 1}. ${q}`).join("\n") });
}

export function proposalMail(s: Settings, p: Project, base: string): Mail {
  const pr = p.proposal!;
  const L = p.brief.lang;
  const revised = pr.version > 1;
  const n = pr.terms.length;
  const pembuka =
    L === "en"
      ? revised
        ? "Here’s the revised proposal, with the changes you asked for."
        : `Here’s the proposal for ${p.title}.`
      : revised
        ? "Ini proposal yang udah saya ubah sesuai permintaan kamu."
        : `Ini proposal buat ${p.title}.`;
  const m = build(s, "proposal", p, base, {
    nomor: pr.number,
    total: rp(pr.total, L),
    termin: L === "en" ? `${n} instalment${n > 1 ? "s" : ""}` : `${n} termin`,
    berlaku: date(pr.validUntil, L),
    pembuka,
  });
  if (revised && !s.content.emails[`proposal.${L}`]?.subject?.trim()) m.subject = `${L === "en" ? "Revised proposal" : "Proposal revisi"} ${pr.number}: ${p.title}`;
  return m;
}

export function rejectionMail(s: Settings, p: Project, reason: string): Mail {
  return build(s, "rejection", p, "", { alasan: reason ? `\n\n${reason}` : "" });
}

export function invoiceMail(p: Project, x: Payment, s: Settings, base: string): Mail {
  const L = p.brief.lang;
  const bank = s.bank.account ? `${s.bank.name} ${s.bank.account} a.n. ${s.bank.holder}` : "(rekening belum diatur)";
  const short = x.label.split(",")[0];
  return build(s, "invoice", p, base, {
    termin: short,
    keterangan: L === "en" ? x.label : x.label.toLowerCase(),
    jumlah: rp(x.amount, L),
    rekening: bank,
    dokumen: `${link(base, p)}/dok/invoice?pay=${x.id}`,
  });
}

export function receiptMail(s: Settings, p: Project, x: Payment, base: string): Mail {
  const L = p.brief.lang;
  const short = x.label.split(",")[0];
  return build(s, "receipt", p, base, { termin: L === "en" ? short.toLowerCase() : short, jumlah: rp(x.paidAmount ?? x.amount, L), dokumen: `${link(base, p)}/dok/kuitansi?pay=${x.id}` });
}

export function updateMail(s: Settings, p: Project, text: string, base: string): Mail {
  return build(s, "update", p, base, { kabar: text });
}

export function changeQuoteMail(s: Settings, p: Project, title: string, hours: number, amount: number, base: string): Mail {
  return build(s, "change", p, base, { perubahan: title, jam: String(hours), jumlah: rp(amount, p.brief.lang) });
}

export function notifyMail(subject: string, line: string, p: Project, base: string): Mail {
  return { subject, text: `${line}\n\nBuka di dashboard: ${base}/dashboard/p/${p.id}` };
}
