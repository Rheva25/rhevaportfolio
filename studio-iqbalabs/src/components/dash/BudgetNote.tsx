import { budgetFit, budgetLabel, budgetOf } from "@/lib/budget";

const rp = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");

/** Satu baris: anggaran client dibanding harga (termasuk PPN). Bisa dipakai di server maupun client component. */
export default function BudgetNote({ total, budget }: { total: number; budget: string }) {
  const label = budgetLabel(budget);
  if (!budgetOf(budget)) return <p className="bnote">Anggaran client: <b>{label}</b></p>;
  const f = budgetFit(total, budget);
  if (!f) return null;
  return (
    <p className={`bnote ${f.fit === "di_atas" ? "over" : f.fit === "masuk" ? "in" : ""}`}>
      Anggaran client <b>{label}</b>.{" "}
      {f.fit === "masuk"
        ? "Harga ini masih masuk."
        : f.fit === "di_atas"
          ? `Harga ini ${rp(f.gap)} di atas batas atasnya. Pertimbangkan memangkas cakupan, membagi jadi dua tahap, atau tetap kirim dengan penjelasan.`
          : `Harga ini ${rp(f.gap)} di bawah kisaran client. Cek lagi apakah ada pekerjaan yang terlewat.`}
    </p>
  );
}
