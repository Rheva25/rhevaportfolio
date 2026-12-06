"use client";
import { useState } from "react";
import type { Clause, Lang, Settings } from "@/lib/types";
import { defaultClauses } from "@/lib/terms";
import { saveContentAction } from "@/app/actions/founder";
import { Msg, useRun } from "./ui";

export default function ClauseEditor({ initial }: { initial: Settings["content"]["clauses"] }) {
  const [all, setAll] = useState(initial);
  const [lang, setLang] = useState<Lang>("id");
  const { pending, msg, run } = useRun();
  const custom = all[lang].length > 0;
  const list: Clause[] = custom ? all[lang] : defaultClauses(lang);
  const put = (next: Clause[]) => setAll((x) => ({ ...x, [lang]: next }));
  const edit = (i: number, patch: Partial<Clause>) => put(list.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  return (
    <div className="t">
      <div className="cc-head">
        <div>
          <h2>Ketentuan bawaan proposal</h2>
          <p className="sm mut">Dipakai di setiap proposal baru. Proposal yang sudah ada tidak berubah, dan tiap proposal masih bisa kamu ubah sendiri di editor harga.</p>
        </div>
        <div className="seg" role="group" aria-label="Bahasa ketentuan">
          {(["id", "en"] as Lang[]).map((l) => (
            <button type="button" key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>
              {l === "id" ? "Indonesia" : "English"}
            </button>
          ))}
        </div>
      </div>
      {!custom && <p className="sm" style={{ margin: "10px 0" }}>Sekarang memakai teks bawaan aplikasi. Ubah salah satu pasal di bawah untuk mulai memakai versimu sendiri.</p>}
      {list.map((k, i) => (
        <div className="cc-clause" key={i}>
          <input className="cell b" aria-label={`Judul pasal ${i + 1}`} value={k.title} onChange={(e) => edit(i, { title: e.target.value })} />
          <textarea className="draft" style={{ minHeight: 70 }} aria-label={`Isi pasal ${i + 1}`} value={k.body} onChange={(e) => edit(i, { body: e.target.value })} />
          <button type="button" className="x" aria-label="Hapus pasal" onClick={() => put(list.filter((_, j) => j !== i))}>
            ×
          </button>
        </div>
      ))}
      <div className="acts" style={{ marginTop: 10 }}>
        <button type="button" className="lnk" onClick={() => put([...list, { title: "", body: "" }])}>
          + Tambah pasal
        </button>
      </div>
      <div className="acts" style={{ marginTop: 12 }}>
        <button type="button" className="btn" disabled={pending} onClick={() => run(() => saveContentAction({ section: "ketentuan", clauses: { ...all, [lang]: list } }))}>
          {pending ? "Menyimpan..." : "Simpan ketentuan"}
        </button>
        {custom && (
          <button type="button" className="btn sec" onClick={() => put([])}>
            Kembalikan ke bawaan
          </button>
        )}
        <Msg m={msg} />
      </div>
    </div>
  );
}
