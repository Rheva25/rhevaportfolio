import crypto from "crypto";
import { DOC_TITLE, DOC_TITLE_EN, docNo, isDocKind, type DocKind } from "./docs";
import { planOf } from "./flow";
import { addDays } from "./format";
import { snapshot } from "./pricing";
import { getStore } from "./store";

export interface TteInfo {
  code: string;
  url: string;
  date: string;
}

export interface TteVerification {
  valid: boolean;
  code: string;
  reason?: "format" | "signature" | "not_found";
  signerName?: string;
  businessName?: string;
  docTitle?: string;
  docNo?: string;
  issuedAt?: string;
  clientName?: string;
  projectTitle?: string;
  amount?: number;
  statusLabel?: string;
  isPaid?: boolean;
  lang?: "id" | "en";
  fingerprint?: string;
}

function secret(): string {
  return process.env.SESSION_SECRET || process.env.GEMINI_API_KEY || "iqbalabs-studio-tte-v1";
}

function signPayload(body: string): string {
  return crypto.createHmac("sha256", secret()).update(body).digest("base64url").slice(0, 12);
}

function shaShort(data: unknown): string {
  return crypto.createHash("sha256").update(JSON.stringify(data)).digest("hex").slice(0, 16).toUpperCase();
}

export function makeProjectTte(baseUrl: string, opts: { projectId: string; kind: DocKind; subId?: string; date?: string }): TteInfo {
  const payload = Buffer.from([opts.projectId, opts.kind, opts.subId ?? ""].join("|"), "utf8").toString("base64url");
  const body = `P.${payload}`;
  const code = `${body}.${signPayload(body)}`;
  const cleanBase = baseUrl.replace(/\/$/, "");
  return { code, url: `${cleanBase}/tte/${code}`, date: opts.date ?? "" };
}

export function makeCustomInvoiceTte(baseUrl: string, opts: { invoiceId: string; date?: string }): TteInfo {
  const payload = Buffer.from(opts.invoiceId, "utf8").toString("base64url");
  const body = `C.${payload}`;
  const code = `${body}.${signPayload(body)}`;
  const cleanBase = baseUrl.replace(/\/$/, "");
  return { code, url: `${cleanBase}/tte/${code}`, date: opts.date ?? "" };
}

export async function verifyTteCode(rawCode: string): Promise<TteVerification> {
  const code = decodeURIComponent(rawCode).trim();
  const parts = code.split(".");
  if (parts.length !== 3) return { valid: false, code, reason: "format" };

  const [prefix, payloadB64, sig] = parts;
  if ((prefix !== "P" && prefix !== "C") || !payloadB64 || !sig) {
    return { valid: false, code, reason: "format" };
  }

  const expected = signPayload(`${prefix}.${payloadB64}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, code, reason: "signature" };
  }

  const store = getStore();
  const s = await store.getSettings();
  const businessName = s.business.name || "Iqbalabs";

  if (prefix === "C") {
    const invId = Buffer.from(payloadB64, "base64url").toString("utf8");
    const inv = await store.getCustomInvoice(invId);
    if (!inv) return { valid: false, code, reason: "not_found" };
    const en = inv.lang === "en";
    const client = inv.clientOrg ? `${inv.clientName} (${inv.clientOrg})` : inv.clientName;
    const paid = inv.status === "lunas";
    return {
      valid: true,
      code,
      signerName: "Rheva Iqbal",
      businessName,
      docTitle: en ? "Invoice" : "Invoice",
      docNo: inv.number,
      issuedAt: inv.issuedAt,
      clientName: client,
      projectTitle: inv.title,
      amount: inv.total,
      isPaid: paid,
      statusLabel: paid ? (en ? "Paid" : "Lunas") : (en ? "Awaiting payment" : "Menunggu pembayaran"),
      lang: inv.lang,
      fingerprint: shaShort({ id: inv.id, no: inv.number, total: inv.total, issuedAt: inv.issuedAt }),
    };
  }

  const decoded = Buffer.from(payloadB64, "base64url").toString("utf8");
  const [projectId, kind, subId] = decoded.split("|");
  if (!projectId || !kind || !isDocKind(kind)) return { valid: false, code, reason: "format" };

  const p = await store.getProject(projectId);
  if (!p) return { valid: false, code, reason: "not_found" };

  const en = p.brief.lang === "en";
  const pay = subId ? p.payments.find((x) => x.id === subId) : undefined;
  const ci = subId ? p.changes.findIndex((x) => x.id === subId) : -1;
  if ((kind === "invoice" || kind === "kuitansi") && !pay) return { valid: false, code, reason: "not_found" };
  if (kind === "invoice" && pay?.status === "belum") return { valid: false, code, reason: "not_found" };
  if (kind === "kuitansi" && pay?.status !== "lunas") return { valid: false, code, reason: "not_found" };

  const no = docNo(p, kind, pay, ci >= 0 ? ci : undefined, s.numbering);
  const pr = p.proposal ?? (p.pricing ? snapshot(p.pricing, planOf(p, s), { version: 1, number: p.number, sentAt: p.createdAt, validUntil: addDays(p.createdAt, s.proposalValidDays), title: p.title }, p.brief.lang) : null);
  const issuedAt = pay?.paidAt ?? pay?.invoicedAt ?? p.docs?.[kind]?.date ?? p.createdAt;
  const client = p.client.org ? `${p.client.name} (${p.client.org})` : p.client.name;
  const amount = pay ? (kind === "kuitansi" ? (pay.paidAmount ?? pay.amount) : pay.amount) : pr?.total;
  const paid = pay ? pay.status === "lunas" : undefined;

  return {
    valid: true,
    code,
    signerName: "Rheva Iqbal",
    businessName,
    docTitle: en ? DOC_TITLE_EN[kind] : DOC_TITLE[kind],
    docNo: no,
    issuedAt,
    clientName: client,
    projectTitle: p.title,
    amount,
    isPaid: paid,
    statusLabel: pay ? (paid ? (en ? "Paid" : "Lunas") : (en ? "Awaiting payment" : "Menunggu pembayaran")) : undefined,
    lang: p.brief.lang,
    fingerprint: shaShort({ id: p.id, kind, no, amount, issuedAt }),
  };
}
