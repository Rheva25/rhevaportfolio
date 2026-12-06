"use client";
import { useState } from "react";
import Link from "next/link";
import { DOC_STAGES, PENDING_NO, type DocKind, type DocRow } from "@/lib/docs";
import type { DocRecord } from "@/lib/types";
import { issueDocNumberAction, saveClientDocAction, saveDocRecordAction } from "@/app/actions/founder";
import { Msg, useRun } from "./ui";

export interface DocsPanelProps {
  id: string;
  lang: "id" | "en";
  client: { org: string; npwp: string; address: string; signer: string; signerTitle: string };
  docs: Record<string, DocRecord>;
  payments: { id: string; label: string; status: string; invoiced: boolean }[];
  changes: { id: string; title: string; ci: number; no: string }[];
  /** Nomor dokumen sekarang (Pengaturan > Penomoran), per jenis dokumen. */
  nums: Record<string, string>;
  /** Proposal belum dikirim, jadi nomor project belum ada. */
  provisional: boolean;
}

type IssuableKind = "penawaran" | "negosiasi" | "laporan" | "addendum" | "bap" | "bast";

/** Nomor dokumen, atau tombol untuk menerbitkannya kalau formatnya memakai nomor urut dan belum terbit. */
function DocNumber({ id, kind, no, ci, provisional }: { id: string; kind: IssuableKind; no: string; ci?: number; provisional: boolean }) {
  const r = useRun();
  if (no !== PENDING_NO) return <code className="docs-no">{no}</code>;
  if (provisional) return <span className="xs mut">Nomor terbit setelah proposal dikirim</span>;
  return (
    <span className="docs-issue">
      <button type="button" className="btn sec sm" disabled={r.pending} onClick={() => r.run(() => issueDocNumberAction(id, kind, ci))}>
        {r.pending ? "Menerbitkan..." : "Terbitkan nomor"}
      </button>
      <Msg m={r.msg} />
    </span>
  );
}

function ClientForm({ id, lang, client }: { id: string; lang: "id" | "en"; client: DocsPanelProps["client"] }) {
  const [v, setV] = useState(client);
  const { pending, msg, run } = useRun();
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });
  const en = lang === "en";
  return (
    <details className="docs-client">
      <summary>{en ? "Client details printed on documents" : "Data client yang dicetak di dokumen"}</summary>
      <div className="docs-grid">
        <label>{en ? "Organisation" : "Instansi atau perusahaan"}<input value={v.org} onChange={set("org")} /></label>
        <label>{en ? "Tax ID (optional)" : "NPWP"}<input value={v.npwp} onChange={set("npwp")} /></label>
        <label className="wide">{en ? "Address" : "Alamat"}<input value={v.address} onChange={set("address")} /></label>
        <label>{en ? "Signatory" : "Nama penandatangan"}<input value={v.signer} onChange={set("signer")} /></label>
        <label>{en ? "Signatory's title" : "Jabatan penandatangan"}<input value={v.signerTitle} onChange={set("signerTitle")} /></label>
      </div>
      <div className="acts">
        <button type="button" className="btn sm" disabled={pending} onClick={() => run(() => saveClientDocAction(id, v))}>{pending ? "Menyimpan..." : "Simpan"}</button>
        <Msg m={msg} />
      </div>
    </details>
  );
}

function Record({ id, k, rec }: { id: string; k: string; rec?: DocRecord }) {
  const [v, setV] = useState({ no: rec?.no ?? "", date: rec?.date ?? "", note: rec?.note ?? "" });
  const { pending, msg, run } = useRun();
  return (
    <div className="docs-rec">
      <input aria-label="Nomor dokumen" placeholder="Nomor" value={v.no} onChange={(e) => setV({ ...v, no: e.target.value })} />
      <input aria-label="Tanggal dokumen" type="date" value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} />
      <input aria-label="Catatan" placeholder="Catatan" value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} />
      <button type="button" className="btn sm" disabled={pending} onClick={() => run(() => saveDocRecordAction(id, k, v))}>{pending ? "..." : "Simpan"}</button>
      <Msg m={msg} />
    </div>
  );
}

export default function DocsPanel(p: DocsPanelProps) {
  const base = `/dashboard/p/${p.id}/dok`;
  const links = (row: DocRow) => {
    const out: { href: string; label: string }[] = [];
    for (const g of row.gen ?? []) {
      if (g === "invoice") p.payments.filter((x) => x.invoiced).forEach((x) => out.push({ href: `${base}/invoice?pay=${x.id}`, label: x.label.split(",")[0] }));
      else if (g === "kuitansi") p.payments.filter((x) => x.status === "lunas").forEach((x) => out.push({ href: `${base}/kuitansi?pay=${x.id}`, label: x.label.split(",")[0] }));
      else if (g === "addendum") p.changes.forEach((c) => out.push({ href: `${base}/addendum?ch=${c.id}`, label: c.title }));
      else out.push({ href: `${base}/${g satisfies DocKind}`, label: "Buka dan cetak" });
    }
    return out;
  };
  return (
    <div className="docs">
      <p className="docs-lead">
        {p.lang === "en"
          ? "This client is in English, so documents print in English: no stamp duty, VAT only if the price has it, international bank transfer."
          : "Dokumen dicetak dalam bahasa Indonesia. Untuk client luar negeri, set bahasa brief ke English dan dokumen otomatis berbahasa Inggris."}
      </p>
      <ClientForm id={p.id} lang={p.lang} client={p.client} />
      <div className="docs-cols">
      {DOC_STAGES.map((st) => (
        <div key={st.n} className="docs-stage">
          <h3><span>{st.n}</span>{st.title}</h3>
          {st.rows.map((row) => {
            const rec = row.rec ? p.docs[row.rec] : undefined;
            const ls = links(row);
            return (
              <div key={row.key} className="docs-row">
                <div className="docs-top">
                  <b>{row.label}</b>
                  <span className={`pill ${row.who === "kamu" ? "me" : "org"}`}>{row.who === "kamu" ? "Kamu yang buat" : "Dari instansi"}</span>
                  {rec?.no ? <span className="done">{rec.no}</span> : null}
                </div>
                <small>{row.note}</small>
                {(row.gen ?? []).filter((g): g is Exclude<IssuableKind, "addendum"> => g in p.nums).map((g) => (
                  <DocNumber key={g} id={p.id} kind={g} no={p.nums[g]} provisional={p.provisional} />
                ))}
                {(row.gen ?? []).includes("addendum")
                  ? p.changes.map((c) => (
                      <span key={c.id} className="docs-add">
                        <small>{c.title}</small>
                        <DocNumber id={p.id} kind="addendum" ci={c.ci} no={c.no} provisional={p.provisional} />
                      </span>
                    ))
                  : null}
                {(row.gen ?? []).length ? (
                  <div className="docs-links">
                    {ls.length ? ls.map((l) => <Link key={l.href} href={l.href} target="_blank">{l.label}</Link>) : <span className="mut">Belum ada yang bisa dicetak</span>}
                  </div>
                ) : null}
                {row.rec ? (
                  <details className="docs-more">
                    <summary>{rec?.no ? "Ubah nomor dan tanggal" : "Catat nomor dan tanggal"}</summary>
                    <Record key={row.rec + (rec?.no ?? "")} id={p.id} k={row.rec} rec={rec} />
                  </details>
                ) : null}
              </div>
            );
          })}
        </div>
      ))}
      </div>
    </div>
  );
}
