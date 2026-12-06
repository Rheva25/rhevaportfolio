"use client";
import { useState } from "react";
import type { DesignFile } from "@/lib/rancang/types";

const when = (iso: string) => new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

/** Berkas final dari Penyusun akhir: pratinjau, salin, unduh per berkas atau sekaligus. Versi lama hanya bisa dilihat. */
export default function FilesPanel({ id, files, versions }: { id: string; files?: { at: string; list: DesignFile[] }; versions: { at: string; list: DesignFile[] }[] }) {
  const [ver, setVer] = useState(-1); // -1 = terbaru
  const [pick, setPick] = useState("AGENTS.md");
  const [copied, setCopied] = useState(false);
  if (!files)
    return (
      <section className="t rr-files">
        <h2>Berkas prompt</h2>
        <p className="sm mut">Muncul setelah Penyusun akhir selesai: AGENTS.md, CLAUDE.md, dan satu prompt per tahap kerja.</p>
      </section>
    );
  const cur = ver < 0 ? files : versions[ver] ?? files;
  const f = cur.list.find((x) => x.name === pick) ?? cur.list[0];
  const copy = async () => {
    await navigator.clipboard.writeText(f.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  const base = `/dashboard/p/${id}/rancang/unduh`;
  return (
    <section className="t rr-files">
      <h2>
        Berkas prompt <span>{when(cur.at)}</span>
      </h2>
      <div className="acts">
        {ver < 0 ? (
          <a className="btn sm" href={base}>
            Unduh semua (.zip)
          </a>
        ) : (
          <span className="rr-note">Ini versi lama, cuma buat dilihat.</span>
        )}
        {versions.length ? (
          <label className="rr-ver">
            <span className="xs mut">Versi</span>
            <select className="cell" value={ver} onChange={(e) => setVer(Number(e.target.value))}>
              <option value={-1}>Terbaru</option>
              {versions.map((v, i) => (
                <option key={v.at} value={i}>
                  {when(v.at)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      <div className="rr-tabs" role="tablist" aria-label="Berkas">
        {cur.list.map((x) => (
          <button key={x.name} type="button" role="tab" aria-selected={x.name === f.name} onClick={() => setPick(x.name)}>
            {x.name}
          </button>
        ))}
      </div>
      <div className="acts">
        <button type="button" className="btn sec sm" onClick={copy}>
          {copied ? "Tersalin" : `Salin ${f.name}`}
        </button>
        {ver < 0 ? (
          <a className="lnk" href={`${base}?f=${encodeURIComponent(f.name)}`}>
            Unduh {f.name}
          </a>
        ) : null}
        <span className="xs mut">{f.content.length.toLocaleString("id-ID")} karakter</span>
      </div>
      <pre className="rr-out rr-file" role="tabpanel">
        {f.content}
      </pre>
    </section>
  );
}
