"use client";
import { useState } from "react";
import type { CatalogItem, Settings } from "@/lib/types";
import { DEFAULT_BUDGET_PAIRS, DEFAULT_FEATURES, DEFAULT_SERVICES } from "@/lib/catalog";
import { budgetFromKey, rangeKey } from "@/lib/budget";
import { saveContentAction } from "@/app/actions/founder";
import { Msg, useRun } from "./ui";

type Cat = Settings["content"]["catalog"];
const newKey = () => "x" + Math.random().toString(36).slice(2, 8);

function move<T>(list: T[], i: number, d: -1 | 1): T[] {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const n = [...list];
  [n[i], n[j]] = [n[j], n[i]];
  return n;
}

export default function CatalogEditor({ initial }: { initial: Cat }) {
  const [c, setC] = useState<Cat>({
    services: initial.services.length ? initial.services : DEFAULT_SERVICES,
    features: initial.features.length ? initial.features : DEFAULT_FEATURES,
    budgets: initial.budgets.length ? initial.budgets : DEFAULT_BUDGET_PAIRS,
  });
  const { pending, msg, run } = useRun();
  const edited = initial.services.length > 0 || initial.features.length > 0 || initial.budgets.length > 0;
  const upd = (kind: "services" | "features", i: number, patch: Partial<CatalogItem>) => setC((x) => ({ ...x, [kind]: x[kind].map((it, j) => (j === i ? { ...it, ...patch } : it)) }));

  const list = (kind: "services" | "features", title: string, hint: string, withHint: boolean) => (
    <div className="t s12">
      <h2>{title}</h2>
      <p className="sm mut" style={{ marginBottom: 8 }}>{hint}</p>
      {c[kind].map((it, i) => (
        <div className="cc-cat" key={it.k}>
          <div className="cc-names">
            <input className="cell" aria-label="Nama (Indonesia)" placeholder="Nama, Indonesia" value={it.id} onChange={(e) => upd(kind, i, { id: e.target.value })} />
            <input className="cell" aria-label="Nama (English)" placeholder="Name, English" value={it.en} onChange={(e) => upd(kind, i, { en: e.target.value })} />
            {withHint && (
              <>
                <input className="cell" aria-label="Keterangan (Indonesia)" placeholder="Keterangan, Indonesia" value={it.hid ?? ""} onChange={(e) => upd(kind, i, { hid: e.target.value })} />
                <input className="cell" aria-label="Keterangan (English)" placeholder="Description, English" value={it.hen ?? ""} onChange={(e) => upd(kind, i, { hen: e.target.value })} />
              </>
            )}
          </div>
          <div className="cc-mv">
            <button type="button" aria-label="Naikkan" disabled={i === 0} onClick={() => setC((x) => ({ ...x, [kind]: move(x[kind], i, -1) }))}>↑</button>
            <button type="button" aria-label="Turunkan" disabled={i === c[kind].length - 1} onClick={() => setC((x) => ({ ...x, [kind]: move(x[kind], i, 1) }))}>↓</button>
            <button type="button" className="x" aria-label="Hapus" onClick={() => setC((x) => ({ ...x, [kind]: x[kind].filter((_, j) => j !== i) }))}>×</button>
          </div>
        </div>
      ))}
      <button type="button" className="lnk" onClick={() => setC((x) => ({ ...x, [kind]: [...x[kind], { k: newKey(), id: "", en: "", ...(withHint ? { hid: "", hen: "" } : {}) }] }))}>
        + Tambah
      </button>
    </div>
  );

  return (
    <div>
      <div className="bn">
        {list("services", "Jenis layanan", "Pilihan di langkah 1 form client. Urutannya sama seperti di sini.", true)}
        {list("features", "Fitur yang bisa dicentang", "Pilihan di langkah 3 form client.", false)}
        <div className="t s12">
          <h2>Kisaran anggaran</h2>
          <p className="sm mut" style={{ marginBottom: 8 }}>
            Dalam juta rupiah. Kosongkan &ldquo;dari&rdquo; untuk &ldquo;di bawah ...&rdquo;, kosongkan &ldquo;sampai&rdquo; untuk &ldquo;di atas ...&rdquo;. Pilihan &ldquo;Belum tahu&rdquo; selalu ada.
          </p>
          {c.budgets.map((b, i) => (
            <div className="cc-bud" key={i}>
              <label>
                Dari (juta)
                <input className="cell num" type="number" min={0} value={b.min || ""} onChange={(e) => setC((x) => ({ ...x, budgets: x.budgets.map((y, j) => (j === i ? { ...y, min: Number(e.target.value) } : y)) }))} />
              </label>
              <label>
                Sampai (juta)
                <input className="cell num" type="number" min={0} value={b.max || ""} onChange={(e) => setC((x) => ({ ...x, budgets: x.budgets.map((y, j) => (j === i ? { ...y, max: Number(e.target.value) } : y)) }))} />
              </label>
              <span className="pillx">{budgetFromKey(rangeKey(b.min, b.max))?.id ?? ""}</span>
              <button type="button" className="x" aria-label="Hapus kisaran" onClick={() => setC((x) => ({ ...x, budgets: x.budgets.filter((_, j) => j !== i) }))}>×</button>
            </div>
          ))}
          <button type="button" className="lnk" onClick={() => setC((x) => ({ ...x, budgets: [...x.budgets, { min: 0, max: 0 }] }))}>
            + Tambah kisaran
          </button>
        </div>
      </div>
      <div className="acts savebar">
        <button type="button" className="btn" disabled={pending} onClick={() => run(() => saveContentAction({ section: "katalog", catalog: c }))}>
          {pending ? "Menyimpan..." : "Simpan pilihan form"}
        </button>
        {edited && (
          <button type="button" className="btn sec" disabled={pending} onClick={() => run(() => saveContentAction({ section: "katalog", catalog: { services: [], features: [], budgets: [] } }), () => setC({ services: DEFAULT_SERVICES, features: DEFAULT_FEATURES, budgets: DEFAULT_BUDGET_PAIRS }))}>
            Kembalikan semua ke bawaan
          </button>
        )}
        <Msg m={msg} />
      </div>
    </div>
  );
}
