// Kisaran anggaran yang bisa dipilih client di form.
// Yang disimpan di project hanya key-nya (brief.budget), label dan batasnya dari sini.

export interface BudgetRange {
  key: string;
  id: string;
  en: string;
  min: number;
  max: number | null; // null: tanpa batas atas
}

const JT = 1_000_000;

/** Kunci kisaran dibentuk dari batasnya (dalam juta), jadi label dan batas bisa dibaca ulang tanpa daftar. */
export function rangeKey(minJt: number, maxJt: number): string {
  const a = Math.max(0, Math.round(minJt));
  const z = Math.max(0, Math.round(maxJt));
  if (a === 0 && z > 0) return `lt${z}`;
  if (z === 0) return `gt${a}`;
  return `${a}-${z}`;
}

/** Membaca kunci seperti "lt15", "15-30", "gt100" menjadi kisaran lengkap dengan label. */
export function budgetFromKey(key: string | undefined): BudgetRange | null {
  if (!key) return null;
  let m = /^lt(\d+)$/.exec(key);
  if (m) {
    const z = Number(m[1]);
    return { key, id: `Di bawah Rp ${z} juta`, en: `Under Rp ${z} million`, min: 0, max: z * JT };
  }
  m = /^gt(\d+)$/.exec(key);
  if (m) {
    const a = Number(m[1]);
    return { key, id: `Di atas Rp ${a} juta`, en: `Over Rp ${a} million`, min: a * JT, max: null };
  }
  m = /^(\d+)-(\d+)$/.exec(key);
  if (m) {
    const a = Number(m[1]);
    const z = Number(m[2]);
    return { key, id: `Rp ${a}–${z} juta`, en: `Rp ${a}–${z} million`, min: a * JT, max: z * JT };
  }
  return null;
}

/** Kisaran bawaan. Daftar yang tampil di form berasal dari Pengaturan (lib/catalog.ts). */
export const BUDGETS: BudgetRange[] = ["lt15", "15-30", "30-60", "60-100", "gt100"].map((k) => budgetFromKey(k)!);

export const BUDGET_UNSURE = "belum-tahu";

export function budgetOf(key?: string): BudgetRange | null {
  return budgetFromKey(key);
}

/** Label untuk ditampilkan. Nilai lama yang bukan key ditampilkan apa adanya. */
export function budgetLabel(key: string | undefined, lang: "id" | "en" = "id"): string {
  if (!key) return "";
  if (key === BUDGET_UNSURE) return lang === "en" ? "Not sure yet" : "Belum tahu";
  const b = budgetOf(key);
  return b ? b[lang] : key;
}

export type BudgetFit = "di_bawah" | "masuk" | "di_atas";

/** Posisi harga (termasuk PPN) terhadap kisaran anggaran client. */
export function budgetFit(total: number, key?: string): { fit: BudgetFit; gap: number } | null {
  const b = budgetOf(key);
  if (!b || total <= 0) return null;
  if (b.max != null && total > b.max) return { fit: "di_atas", gap: total - b.max };
  if (total < b.min) return { fit: "di_bawah", gap: b.min - total };
  return { fit: "masuk", gap: 0 };
}

export function isBudgetKey(v: string): boolean {
  return v === BUDGET_UNSURE || budgetFromKey(v) !== null;
}
