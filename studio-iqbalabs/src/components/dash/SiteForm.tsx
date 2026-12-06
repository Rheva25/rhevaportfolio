"use client";
import { useState } from "react";
import type { Settings, PriceTier } from "@/lib/types";
import { saveContentAction } from "@/app/actions/founder";
import { Msg, useRun } from "./ui";

export default function SiteForm({ site: s0, intake: i0 }: { site: Settings["site"]; intake: Settings["intake"] }) {
  const [site, setSite] = useState(s0);
  const [intake, setIntake] = useState(i0);
  const { pending, msg, run } = useRun();
  const tier = (i: number, patch: Partial<PriceTier>) => setSite((x) => ({ ...x, tiers: x.tiers.map((t, j) => (j === i ? { ...t, ...patch } : t)) }));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveContentAction({ section: "situs", site, intake }));
      }}
    >
      <div className="bn">
        <div className="t s12">
          <h2>Menerima project</h2>
          <div className="tg">
            <label className="tgl">
              <input type="checkbox" checked={intake.open} onChange={(e) => setIntake({ ...intake, open: e.target.checked })} />
              <span>
                <b>{intake.open ? "Form kebutuhan dibuka" : "Form kebutuhan ditutup"}</b>
                <small>Saat ditutup, client tidak bisa mengirim kebutuhan baru dan landing menampilkan pesan di bawah.</small>
              </span>
            </label>
          </div>
          {!intake.open && (
            <div className="ctl col2">
              <label>
                Pesan saat ditutup (Indonesia)
                <input className="cell" value={intake.closedNote.id} onChange={(e) => setIntake({ ...intake, closedNote: { ...intake.closedNote, id: e.target.value } })} placeholder="Jadwal saya penuh sampai Januari. Silakan kembali lagi." />
              </label>
              <label>
                Pesan saat ditutup (English)
                <input className="cell" value={intake.closedNote.en} onChange={(e) => setIntake({ ...intake, closedNote: { ...intake.closedNote, en: e.target.value } })} placeholder="My schedule is full until January. Please check back later." />
              </label>
            </div>
          )}
        </div>
        <div className="t s6">
          <h2>WhatsApp</h2>
          <p className="sm mut" style={{ marginBottom: 8 }}>
            Nomor untuk tombol chat di landing. Cukup ketik nomornya, awalan 0 otomatis jadi 62. Kosongkan untuk menyembunyikan tombolnya.
          </p>
          <input className="cell" inputMode="tel" aria-label="Nomor WhatsApp" value={site.whatsapp} onChange={(e) => setSite({ ...site, whatsapp: e.target.value })} placeholder="0812xxxxxxxx" />
        </div>
        <div className="t s6">
          <h2>Gambaran harga di landing</h2>
          <label className="chk" style={{ marginBottom: 8 }}>
            <input type="checkbox" checked={site.priceShow} onChange={(e) => setSite({ ...site, priceShow: e.target.checked })} /> Tampilkan kisaran harga
          </label>
          <label className="fld" style={{ marginTop: 0 }}>
            Catatan di bawah kisaran (Indonesia)
            <input className="cell" value={site.priceNote.id} onChange={(e) => setSite({ ...site, priceNote: { ...site.priceNote, id: e.target.value } })} placeholder="Harga pastinya ada di proposal, dihitung dari pekerjaannya." />
          </label>
          <label className="fld">
            Catatan di bawah kisaran (English)
            <input className="cell" value={site.priceNote.en} onChange={(e) => setSite({ ...site, priceNote: { ...site.priceNote, en: e.target.value } })} />
          </label>
        </div>
        <div className="t s12">
          <h2>Kisaran per jenis pekerjaan</h2>
          <p className="sm mut" style={{ marginBottom: 8 }}>
            Isi batas bawah dan atas dalam rupiah. Batas atas 0 tampil sebagai &ldquo;dan seterusnya&rdquo;.
          </p>
          {site.tiers.length === 0 && <p className="sm mut">Belum ada. Tambahkan satu untuk mulai.</p>}
          {site.tiers.map((t, i) => (
            <div key={t.id} className="cc-tier">
              <div className="cc-names">
                <input className="cell" aria-label="Nama (Indonesia)" placeholder="Nama, Indonesia" value={t.name.id} onChange={(e) => tier(i, { name: { ...t.name, id: e.target.value } })} />
                <input className="cell" aria-label="Nama (English)" placeholder="Name, English" value={t.name.en} onChange={(e) => tier(i, { name: { ...t.name, en: e.target.value } })} />
                <input className="cell" aria-label="Keterangan (Indonesia)" placeholder="Keterangan, Indonesia" value={t.desc.id} onChange={(e) => tier(i, { desc: { ...t.desc, id: e.target.value } })} />
                <input className="cell" aria-label="Keterangan (English)" placeholder="Description, English" value={t.desc.en} onChange={(e) => tier(i, { desc: { ...t.desc, en: e.target.value } })} />
              </div>
              <div className="cc-range">
                <label>
                  Dari (Rp)
                  <input className="cell num" type="number" value={t.from} step={500000} onChange={(e) => tier(i, { from: Number(e.target.value) })} />
                </label>
                <label>
                  Sampai (Rp)
                  <input className="cell num" type="number" value={t.to} step={500000} onChange={(e) => tier(i, { to: Number(e.target.value) })} />
                </label>
                <button type="button" className="x" aria-label="Hapus kisaran" onClick={() => setSite({ ...site, tiers: site.tiers.filter((_, j) => j !== i) })}>
                  ×
                </button>
              </div>
            </div>
          ))}
          <button type="button" className="lnk" onClick={() => setSite({ ...site, tiers: [...site.tiers, { id: Math.random().toString(36).slice(2, 8), name: { id: "", en: "" }, desc: { id: "", en: "" }, from: 0, to: 0 }] })}>
            + Tambah kisaran
          </button>
        </div>
      </div>
      <div className="acts savebar">
        <button className="btn" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan"}
        </button>
        <Msg m={msg} />
      </div>
    </form>
  );
}
