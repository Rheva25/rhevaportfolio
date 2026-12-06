// Perkiraan kasar biaya dan waktu di form kebutuhan. Angka dalam juta rupiah.
// Bobot ini ditulis tetap di sini, tidak mengikuti tarif di dashboard, jadi tampil sebagai "perkiraan kasar".
import type { BudgetRange } from "@/lib/budget";

const SVC: Record<string, { min: number; max: number; wMin: number; wMax: number }> = {
  website: { min: 8, max: 16, wMin: 2, wMax: 3 },
  webapp: { min: 18, max: 35, wMin: 4, wMax: 7 },
  internal: { min: 22, max: 45, wMin: 5, wMax: 8 },
  mobile: { min: 25, max: 50, wMin: 6, wMax: 10 },
  integration: { min: 10, max: 25, wMin: 2, wMax: 5 },
  other: { min: 12, max: 28, wMin: 3, wMax: 6 },
};
const SVC_FALLBACK = { min: 14, max: 30, wMin: 3, wMax: 6 };

const FEAT: Record<string, { min: number; max: number; w: number }> = {
  login: { min: 3, max: 5, w: 0.5 },
  admin: { min: 5, max: 8, w: 1 },
  forms: { min: 4, max: 7, w: 1 },
  payment: { min: 4, max: 8, w: 1 },
  reports: { min: 3, max: 6, w: 0.5 },
  notify: { min: 2, max: 5, w: 0.5 },
  multilang: { min: 3, max: 5, w: 0.5 },
  integrate: { min: 5, max: 10, w: 1 },
};
const FEAT_FALLBACK = { min: 3, max: 6, w: 0.5 };

export const svcWeight = (k: string) => SVC[k] ?? SVC_FALLBACK;
export const featWeight = (k: string) => FEAT[k] ?? FEAT_FALLBACK;

export interface Estimate {
  min: number;
  max: number;
  wMin: number;
  wMax: number;
  /** 3 termin (30/40/30) untuk project besar, 2 termin (50/50) untuk yang kecil. */
  terms: 2 | 3;
}

export function estimate(service: string, features: string[]): Estimate | null {
  if (!service) return null;
  const s = svcWeight(service);
  const f = features.reduce((a, k) => {
    const w = featWeight(k);
    return { min: a.min + w.min, max: a.max + w.max, w: a.w + w.w };
  }, { min: 0, max: 0, w: 0 });
  const min = s.min + f.min;
  return { min, max: s.max + f.max, wMin: Math.round(s.wMin + f.w), wMax: Math.round(s.wMax + f.w * 1.3), terms: min >= 20 ? 3 : 2 };
}

export type Fit = "under" | "within" | "over";

/** Posisi kisaran anggaran client terhadap perkiraan. */
export function budgetFitEstimate(b: BudgetRange, e: Estimate): Fit {
  const lo = e.min * 1e6;
  const hi = e.max * 1e6;
  if (b.max != null && b.max < lo) return "under";
  if (b.min > hi) return "over";
  return "within";
}
