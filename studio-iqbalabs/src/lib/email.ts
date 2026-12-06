import "server-only";
import type { OutboxEmail } from "./types";
import { getStore } from "./store";
import { rid } from "./ids";
import { emailHtml } from "./emailHtml";

// Pengiriman email. Kalau RESEND_API_KEY dan EMAIL_FROM diatur, email dikirim lewat Resend.
// Kalau belum, email hanya disimpan di kotak keluar (halaman Staf AI) supaya alurnya tetap bisa dicoba.

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(input: { to: string; subject: string; text: string; kind: string; projectId?: string }) {
  const entry: OutboxEmail = {
    id: rid(12),
    at: new Date().toISOString(),
    to: input.to,
    subject: input.subject,
    text: input.text,
    kind: input.kind,
    projectId: input.projectId,
    status: "lokal",
  };
  if (input.to && emailConfigured()) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM,
          to: [input.to],
          reply_to: process.env.EMAIL_REPLY_TO || undefined,
          subject: input.subject,
          text: input.text,
          html: emailHtml(input.text, { subject: input.subject, base: process.env.APP_URL }),
        }),
      });
      if (res.ok) entry.status = "terkirim";
      else {
        entry.status = "gagal";
        entry.error = `${res.status} ${(await res.text()).slice(0, 300)}`;
      }
    } catch (e) {
      entry.status = "gagal";
      entry.error = String(e).slice(0, 300);
    }
  }
  await getStore().addOutbox(entry);
  return entry;
}
