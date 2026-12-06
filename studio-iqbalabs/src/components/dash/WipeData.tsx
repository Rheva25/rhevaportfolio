"use client";
import { useRef, useState } from "react";
import { wipeDataAction } from "@/app/actions/founder";
import { Msg, useRun } from "./ui";

// Harus sama dengan WIPE_PHRASE di lib/ops.ts (server memeriksanya lagi).
const PHRASE = "HAPUS DATA";

type Row = { id: string; title: string; sub: string };

/** Pengaturan > Hapus data: pilih yang mau dihapus, lalu konfirmasi dengan mengetik HAPUS DATA. */
export default function WipeData({ projects, invoices, logs }: { projects: Row[]; invoices: Row[]; logs: { activity: string; outbox: string } }) {
  const [pick, setPick] = useState<Set<string>>(() => new Set(projects.map((p) => p.id)));
  const [inv, setInv] = useState<Set<string>>(() => new Set(invoices.map((x) => x.id)));
  const [loose, setLoose] = useState(true);
  const [allActivity, setAllActivity] = useState(false);
  const [allOutbox, setAllOutbox] = useState(false);
  const [typed, setTyped] = useState("");
  const [dlgOpen, setDlgOpen] = useState(false);
  const dlg = useRef<HTMLDialogElement>(null);
  const r = useRun();

  const toggle = (set: Set<string>, id: string, put: (s: Set<string>) => void) => {
    const n = new Set(set);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    put(n);
  };
  // Dihitung dari daftar terbaru: project yang baru masuk (halaman ikut update sendiri) tidak otomatis ikut terpilih,
  // dan yang sudah terhapus tidak terhitung lagi.
  const pids = projects.filter((p) => pick.has(p.id)).map((p) => p.id);
  const iids = invoices.filter((x) => inv.has(x.id)).map((x) => x.id);
  const nothing = pids.length === 0 && iids.length === 0 && !loose && !allActivity && !allOutbox;
  const kept = projects.length - pids.length;
  const open = () => {
    setTyped("");
    r.setMsg(null);
    dlg.current?.showModal();
    setDlgOpen(true);
  };
  const close = () => dlg.current?.close();
  const go = () =>
    r.run(
      () => wipeDataAction({ projectIds: pids, invoiceIds: iids, loose: loose || allActivity, allActivity, allOutbox }, typed),
      () => {
        close();
        setTyped("");
      },
    );

  return (
    <div className="t wipe">
      <p className="sm">
        Buat bersihin data uji supaya database nggak penuh. Yang dicentang dihapus permanen beserta aktivitas, email terkirim, pembayaran, revisi, dan kabarnya. Pengaturan, harga, template email, dan buku nomor nggak ikut kehapus, jadi nomor yang udah pernah keluar nggak bakal kepakai lagi.
      </p>

      <fieldset className="wipe-group">
        <legend>
          Project <span>{pids.length} dari {projects.length} dipilih</span>
        </legend>
        {projects.length ? (
          <>
            <div className="acts">
              <button type="button" className="lnk" onClick={() => setPick(new Set(projects.map((p) => p.id)))}>
                Pilih semua
              </button>
              <button type="button" className="lnk" onClick={() => setPick(new Set())}>
                Kosongkan
              </button>
            </div>
            <ul className="wipe-list">
              {projects.map((p) => (
                <li key={p.id}>
                  <label className="chk">
                    <input type="checkbox" checked={pick.has(p.id)} onChange={() => toggle(pick, p.id, setPick)} />
                    <span>
                      <b>{p.title}</b>
                      <small>{p.sub}</small>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            {kept > 0 ? <p className="xs mut">{kept} project yang nggak dicentang tetap disimpan.</p> : null}
          </>
        ) : (
          <p className="sm mut">Belum ada project.</p>
        )}
      </fieldset>

      {invoices.length ? (
        <fieldset className="wipe-group">
          <legend>
            Custom invoice <span>{iids.length} dari {invoices.length} dipilih</span>
          </legend>
          <ul className="wipe-list">
            {invoices.map((x) => (
              <li key={x.id}>
                <label className="chk">
                  <input type="checkbox" checked={inv.has(x.id)} onChange={() => toggle(inv, x.id, setInv)} />
                  <span>
                    <b>{x.title}</b>
                    <small>{x.sub}</small>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      ) : null}

      <fieldset className="wipe-group">
        <legend>Log dan arsip</legend>
        <label className="chk">
          <input type="checkbox" checked={loose || allActivity} disabled={allActivity} onChange={(e) => setLoose(e.target.checked)} />
          <span>
            <b>Catatan aktivitas umum</b>
            <small>Yang nggak terkait project, misalnya &ldquo;Mengubah pengaturan&rdquo;.</small>
          </span>
        </label>
        <label className="chk">
          <input type="checkbox" checked={allActivity} onChange={(e) => setAllActivity(e.target.checked)} />
          <span>
            <b>Semua riwayat aktivitas ({logs.activity} baris)</b>
            <small>Termasuk punya project yang disimpan. Feed di dashboard dan hitungan kerja di Staf AI mulai dari nol lagi.</small>
          </span>
        </label>
        <label className="chk">
          <input type="checkbox" checked={allOutbox} onChange={(e) => setAllOutbox(e.target.checked)} />
          <span>
            <b>Semua arsip email terkirim ({logs.outbox} email)</b>
            <small>Salinan di Kotak keluar dan Analitik. Email yang udah sampai ke client nggak ikut kehapus.</small>
          </span>
        </label>
      </fieldset>

      <div className="acts">
        <button type="button" className="btn danger" disabled={nothing} onClick={open}>
          Hapus data terpilih
        </button>
        {nothing ? <span className="xs mut">Centang dulu yang mau dihapus.</span> : null}
      </div>
      {!dlgOpen ? <Msg m={r.msg} /> : null}

      <dialog ref={dlg} className="wipe-dlg" aria-labelledby="wipe-t" onClose={() => (setTyped(""), setDlgOpen(false))}>
        <form
          method="dialog"
          onSubmit={(e) => {
            e.preventDefault();
            if (typed.trim() === PHRASE && !r.pending) go();
          }}
        >
          <h2 id="wipe-t">Hapus permanen?</h2>
          <ul className="wipe-sum">
            {pids.length ? <li>{pids.length} project, beserta aktivitas, email, dan pembayarannya</li> : null}
            {iids.length ? <li>{iids.length} custom invoice</li> : null}
            {allActivity ? <li>Semua riwayat aktivitas</li> : loose ? <li>Catatan aktivitas umum</li> : null}
            {allOutbox ? <li>Semua arsip email terkirim</li> : null}
          </ul>
          <p className="warnbox">
            Ini nggak bisa dibatalin. Link halaman project yang udah dikirim ke client bakal jadi &ldquo;halaman nggak ketemu&rdquo;.
          </p>
          <label className="fld">
            <span>
              Ketik <b>{PHRASE}</b> buat lanjut
            </span>
            <input className="cell" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} autoFocus />
          </label>
          <div className="acts">
            <button type="submit" className="btn danger" disabled={typed.trim() !== PHRASE || r.pending}>
              {r.pending ? "Menghapus..." : "Hapus permanen"}
            </button>
            <button type="button" className="btn sec" onClick={close} disabled={r.pending}>
              Batal
            </button>
          </div>
          <Msg m={r.msg} />
        </form>
      </dialog>
    </div>
  );
}
