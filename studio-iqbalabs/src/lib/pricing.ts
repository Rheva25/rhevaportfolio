// Mesin harga. AI hanya memberi estimasi jam; angka rupiah selalu dihitung di sini,
// dan Rheva yang memutuskan angka akhirnya.
import { defaultClauses } from "./terms";
import type { PaymentPlan, Pricing, ProposalSnapshot, WorkItem } from "./types";

export interface PriceBreakdown {
  hours: number;
  base: number;
  contingency: number;
  itemPrices: number[];
  adjustment: number;
  subtotal: number;
  ppn: number;
  total: number;
  effRate: number; // tarif efektif per jam sebelum PPN
  terms: { label: string; pct: number; amount: number; trigger: number | null }[];
}

export function itemPrice(hours: number, rate: number, contingencyPct: number): number {
  return Math.round(hours * rate * (1 + contingencyPct / 100));
}

export function splitAmounts(total: number, splits: number[]): number[] {
  const out = splits.map((p) => Math.round((total * p) / 100));
  const diff = total - out.reduce((a, b) => a + b, 0);
  out[out.length - 1] += diff;
  return out;
}

export function defaultTriggers(nTerms: number, nMilestones: number): (number | null)[] {
  if (nTerms <= 1) return [null];
  const out: (number | null)[] = [null];
  for (let i = 1; i < nTerms; i++) {
    if (i === nTerms - 1) out.push(Math.max(0, nMilestones - 1));
    else out.push(Math.max(0, Math.min(nMilestones - 1, Math.round((i * nMilestones) / (nTerms - 1)) - 1)));
  }
  return out;
}

export function termLabel(i: number, n: number, trigger: number | null, milestones: { title: string }[], lang: "id" | "en" = "id"): string {
  const t = lang === "id" ? "Termin" : "Instalment";
  if (trigger === null) return lang === "id" ? `${t} ${i + 1}, saat proposal disetujui` : `${t} ${i + 1}, when the proposal is approved`;
  if (i === n - 1 && trigger === milestones.length - 1)
    return lang === "id" ? `${t} ${i + 1}, saat serah terima` : `${t} ${i + 1}, at handover`;
  const m = milestones[trigger]?.title ?? "";
  return lang === "id" ? `${t} ${i + 1}, setelah ${lowerFirst(m)} selesai` : `${t} ${i + 1}, after ${lowerFirst(m)} is finished`;
}

function lowerFirst(s: string) {
  return s ? s[0].toLowerCase() + s.slice(1) : s;
}

export function calc(p: Pricing, plan: PaymentPlan | undefined, lang: "id" | "en" = "id"): PriceBreakdown {
  const hours = p.items.reduce((a, it) => a + (Number(it.hours) || 0), 0);
  const base = Math.round(hours * p.rate);
  const itemPrices = p.items.map((it) => itemPrice(Number(it.hours) || 0, p.rate, p.contingencyPct));
  const itemsTotal = itemPrices.reduce((a, b) => a + b, 0);
  const contingency = itemsTotal - base;
  const adjustment = Math.round(Number(p.adjustment) || 0);
  const subtotal = itemsTotal + adjustment;
  const ppn = Math.round((subtotal * p.ppnPct) / 100);
  const total = subtotal + ppn;
  const splits = plan?.splits ?? [100];
  const amounts = splitAmounts(total, splits);
  const triggers = p.termTriggers.length === splits.length ? p.termTriggers : defaultTriggers(splits.length, p.milestones.length);
  const terms = splits.map((pct, i) => ({
    label: termLabel(i, splits.length, triggers[i], p.milestones, lang),
    pct,
    amount: amounts[i],
    trigger: triggers[i],
  }));
  return { hours, base, contingency, itemPrices, adjustment, subtotal, ppn, total, effRate: hours ? subtotal / hours : 0, terms };
}

/** Harga sebuah perubahan (tambahan pekerjaan), sudah termasuk cadangan dan PPN. */
export function changePrice(hours: number, rate: number, contingencyPct: number, ppnPct: number) {
  const sub = itemPrice(hours, rate, contingencyPct);
  const ppn = Math.round((sub * ppnPct) / 100);
  return { subtotal: sub, ppn, total: sub + ppn };
}

export function snapshot(
  p: Pricing,
  plan: PaymentPlan | undefined,
  meta: { version: number; number: string; sentAt: string; validUntil: string; title: string; note?: string },
  lang: "id" | "en" = "id",
): ProposalSnapshot {
  const b = calc(p, plan, lang);
  // Penyesuaian harga dibagi rata ke setiap pekerjaan supaya rincian di proposal tetap
  // sama dengan subtotal.
  const items = distributeAdjustment(p.items, b.itemPrices, b.adjustment);
  return {
    ...meta,
    summary: p.summary,
    items,
    milestones: p.milestones.map((m) => m.title),
    outOfScope: p.outOfScope.filter((x) => x.trim()),
    subtotal: b.subtotal,
    ppn: b.ppn,
    ppnPct: p.ppnPct,
    total: b.total,
    terms: b.terms,
    weeks: p.weeks,
    clauses: (p.clauses?.length ? p.clauses : defaultClauses(lang)).filter((c) => c.title.trim() || c.body.trim()),
  };
}

function distributeAdjustment(items: WorkItem[], prices: number[], adj: number) {
  const sum = prices.reduce((a, b) => a + b, 0) || 1;
  let left = adj;
  return items.map((it, i) => {
    const share = i === items.length - 1 ? left : Math.round((adj * prices[i]) / sum);
    left -= share;
    return { title: it.title, detail: it.detail, hours: it.hours, price: prices[i] + share };
  });
}
