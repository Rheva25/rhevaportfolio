"use client";
import { useState } from "react";
import type { Settings } from "@/lib/types";
import { saveContentAction } from "@/app/actions/founder";
import { AGENTS } from "@/lib/agentMeta";
import { Msg, useRun } from "./ui";

export function AiNotes({ initial, agents }: { initial: string; agents?: Settings["ai"]["agents"] }) {
  const [v, setV] = useState(initial);
  const [ag, setAg] = useState<Record<string, { on: boolean; instruction: string }>>(() => Object.fromEntries(AGENTS.map((a) => [a.id, { on: agents?.[a.id]?.on !== false, instruction: agents?.[a.id]?.instruction ?? "" }])));
  const { pending, msg, run } = useRun();
  return (
    <div className="t">
      <h2>Catatan untuk semua AI</h2>
      <p className="sm mut" style={{ marginBottom: 10 }}>
        Ditambahkan ke instruksi setiap AI pembantu. Cocok untuk kebiasaanmu sendiri, misalnya &ldquo;proyek sekolah biasanya butuh dua hari pelatihan&rdquo; atau &ldquo;jangan menyarankan aplikasi mobile kalau web cukup&rdquo;. AI tetap tidak menentukan harga.
      </p>
      <textarea className="draft" style={{ minHeight: 140 }} aria-label="Catatan untuk semua AI" value={v} onChange={(e) => setV(e.target.value)} placeholder="Satu aturan per baris." />
      <h2 style={{ marginTop: 22 }}>Instruksi tiap AI</h2>
      <p className="sm mut" style={{ marginBottom: 8 }}>
        Tambahan khusus untuk satu AI. Aturan bawaan tetap berlaku, ini hanya ditambahkan di bawahnya. Aktif atau tidaknya tiap AI diatur di halaman Staf AI.
      </p>
      {AGENTS.map((a) => (
        <details className="aix-set" key={a.id}>
          <summary>
            <b>{a.name}</b>
            <span className="xs mut">{ag[a.id].instruction.trim() ? "ada tambahan" : "bawaan"}</span>
          </summary>
          <p className="xs mut">{a.job}</p>
          <textarea
            className="draft"
            style={{ minHeight: 90 }}
            aria-label={`Instruksi tambahan ${a.name}`}
            value={ag[a.id].instruction}
            onChange={(e) => setAg((x) => ({ ...x, [a.id]: { ...x[a.id], instruction: e.target.value } }))}
            placeholder="Kosongkan untuk memakai aturan bawaan."
          />
        </details>
      ))}
      <div className="acts" style={{ marginTop: 12 }}>
        <button type="button" className="btn" disabled={pending} onClick={() => run(() => saveContentAction({ section: "ai", notes: v, agents: ag }))}>
          {pending ? "Menyimpan..." : "Simpan"}
        </button>
        <Msg m={msg} />
      </div>
    </div>
  );
}

export function BusinessForm({ initial }: { initial: Settings["business"] }) {
  const [b, setB] = useState(initial);
  const { pending, msg, run } = useRun();
  const set = (k: keyof Settings["business"], v: string) => setB((x) => ({ ...x, [k]: v }));
  return (
    <div className="t">
      <h2>Identitas usaha</h2>
      <p className="sm mut" style={{ marginBottom: 10 }}>Dipakai di penutup email dan, nanti, di invoice dan kuitansi.</p>
      <div className="ctl col2">
        <label>
          Nama usaha
          <input className="cell" value={b.name} onChange={(e) => set("name", e.target.value)} />
        </label>
        <label>
          Telepon
          <input className="cell" value={b.phone} onChange={(e) => set("phone", e.target.value)} />
        </label>
        <label>
          NPWP
          <input className="cell" value={b.npwp} onChange={(e) => set("npwp", e.target.value)} placeholder="Kosongkan kalau belum ada" />
        </label>
        <label>
          Alamat
          <input className="cell" value={b.address} onChange={(e) => set("address", e.target.value)} />
        </label>
      </div>
      <label className="fld">
        Penutup email (setelah &ldquo;Salam,&rdquo;)
        <textarea className="draft" style={{ minHeight: 70 }} value={b.signoff} onChange={(e) => set("signoff", e.target.value)} />
      </label>
      <div className="acts" style={{ marginTop: 12 }}>
        <button type="button" className="btn" disabled={pending} onClick={() => run(() => saveContentAction({ section: "usaha", business: b }))}>
          {pending ? "Menyimpan..." : "Simpan identitas"}
        </button>
        <Msg m={msg} />
      </div>
    </div>
  );
}
