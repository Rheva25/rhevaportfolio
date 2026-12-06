import type { ReactNode } from "react";
import type { Payment, Project, ProposalSnapshot, Settings } from "@/lib/types";
import { DOC_TITLE, docNo, type DocKind } from "@/lib/docs";
import { planOf, progress } from "@/lib/flow";
import { snapshot } from "@/lib/pricing";
import { addDays, rp } from "@/lib/format";
import { terbilang } from "@/lib/terbilang";
import { Round, Sign } from "./parts";
import DocSheetEn from "./DocSheetEn";
import { makeProjectTte } from "@/lib/tte";

// Dokumen resmi siap cetak, berbahasa Indonesia. Hanya data yang memang boleh dilihat client
// yang dicetak di sini (tanpa jam kerja, tarif per jam, atau catatan pribadi).

let LOC = "id-ID";
const longDate = (d: Date | string | undefined) =>
  new Date(d ?? Date.now()).toLocaleDateString(LOC, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
const plain = (d?: string) => (d ? new Date(d.length === 10 ? d + "T12:00:00+07:00" : d).toLocaleDateString(LOC, { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }) : "");

function proposalOf(p: Project, s: Settings): ProposalSnapshot | null {
  if (p.proposal) return p.proposal;
  if (!p.pricing) return null;
  const now = new Date().toISOString();
  return snapshot(p.pricing, planOf(p, s), { version: 1, number: p.number, sentAt: now, validUntil: addDays(now, s.proposalValidDays), title: p.title }, "id");
}

export default function DocSheet(props: { p: Project; s: Settings; kind: DocKind; pay?: Payment; changeId?: string; baseUrl?: string }) {
  if (props.p.brief.lang === "en") return <DocSheetEn {...props} />;
  LOC = "id-ID";
  const { p, s, kind, pay, changeId, baseUrl } = props;
  const b = s.business;
  const c = p.client;
  const org = c.org || c.name;
  const pr = proposalOf(p, s);
  const rec = p.docs?.[kind];
  const when = rec?.date ?? undefined;
  const ci = p.changes.findIndex((x) => x.id === changeId);
  const change = ci >= 0 ? p.changes[ci] : undefined;
  const no = docNo(p, kind, pay, ci >= 0 ? ci : undefined, s.numbering);
  const contract = p.docs?.kontrak;
  const me = b.name || "Iqbalabs";
  const subId = kind === "invoice" || kind === "kuitansi" ? pay?.id : kind === "addendum" ? change?.id : undefined;
  const tteDate = plain(pay?.paidAt ?? pay?.invoicedAt ?? when ?? p.createdAt);
  const tte = makeProjectTte(baseUrl || process.env.APP_URL || "https://studio.iqbalabs.id", { projectId: p.id, kind, subId, date: tteDate });

  const head = (
    <header className="dk-head">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Iqbalabs.id" width={168} height={54} />
      <div className="kop">
        <b>{me}</b>
        {b.address ? <span>{b.address}</span> : null}
        {b.npwp ? <span>NPWP {b.npwp}</span> : null}
        {b.phone ? <span>{b.phone}</span> : null}
        <span>studio.iqbalabs.id</span>
      </div>
    </header>
  );
  const to = (
    <p className="to">
      {c.signer ? <>{c.signer}<br /></> : null}
      {c.signerTitle ? <>{c.signerTitle}<br /></> : null}
      <b>{org}</b>
      {c.address ? <><br />{c.address}</> : null}
      {c.npwp ? <><br />NPWP {c.npwp}</> : null}
    </p>
  );
  const parties = (
    <>
      <p>
        Pada hari ini, {longDate(when)}, yang bertanda tangan di bawah ini:
      </p>
      <table className="dk-kv">
        <tbody>
          <tr><td>1. Nama</td><td>: {c.signer || "..............................."}</td></tr>
          <tr><td>&nbsp;&nbsp;&nbsp;Jabatan</td><td>: {c.signerTitle || "..............................."}</td></tr>
          <tr><td>&nbsp;&nbsp;&nbsp;Instansi</td><td>: {org}</td></tr>
          <tr><td>&nbsp;&nbsp;&nbsp;Selanjutnya disebut</td><td>: <b>PIHAK PERTAMA</b></td></tr>
          <tr><td>2. Nama</td><td>: Rheva Iqbal</td></tr>
          <tr><td>&nbsp;&nbsp;&nbsp;Jabatan</td><td>: Penyedia jasa, {me}</td></tr>
          <tr><td>&nbsp;&nbsp;&nbsp;Selanjutnya disebut</td><td>: <b>PIHAK KEDUA</b></td></tr>
        </tbody>
      </table>
    </>
  );
  const ref = contract?.no ? `sesuai ${contract.no}${contract.date ? ` tanggal ${plain(contract.date)}` : ""}` : "";
  const itemsTable = pr ? (
    <table className="dk-tb">
      <thead><tr><th>No</th><th>Pekerjaan</th><th className="r">Biaya</th></tr></thead>
      <tbody>
        {pr.items.map((i, k) => (
          <tr key={k}><td>{k + 1}</td><td>{i.title}{i.detail ? <small>{i.detail}</small> : null}</td><td className="r">{rp(i.price)}</td></tr>
        ))}
        <tr className="dk-sub"><td /><td>Subtotal</td><td className="r">{rp(pr.subtotal)}</td></tr>
        <tr className="dk-sub"><td /><td>PPN {pr.ppnPct}%</td><td className="r">{rp(pr.ppn)}</td></tr>
        <tr className="dk-tot"><td /><td>Total</td><td className="r">{rp(pr.total)}</td></tr>
      </tbody>
    </table>
  ) : null;
  const deliver = pr ? (
    <ol className="lst">
      {pr.items.map((i, k) => (
        <li key={k}>{i.title}</li>
      ))}
    </ol>
  ) : null;

  let body: ReactNode;
  if (kind === "penawaran") {
    body = (
      <>
        <table className="dk-kv dk-top">
          <tbody>
            <tr><td>Nomor</td><td>: {no}</td></tr>
            <tr><td>Lampiran</td><td>: 1 (satu) berkas proposal</td></tr>
            <tr><td>Perihal</td><td>: <b>Penawaran {p.title}</b></td></tr>
          </tbody>
        </table>
        <p className="to-l">Kepada Yth.</p>
        {to}
        <p>Dengan hormat,</p>
        <p>Sehubungan dengan kebutuhan {org} akan pekerjaan <b>{p.title}</b>, bersama ini kami sampaikan penawaran dengan rincian sebagai berikut.</p>
        {itemsTable}
        {pr ? <p className="terb">Terbilang: <i>{terbilang(pr.total)}</i></p> : null}
        {pr ? (
          <>
            <p><b>Pembayaran</b> dibagi dalam {pr.terms.length} termin: {pr.terms.map((t) => `${t.label.split(",")[0]} ${t.pct}% (${rp(t.amount)})`).join("; ")}.</p>
            <p><b>Jangka waktu</b> pengerjaan sekitar {pr.weeks ?? "..."} minggu sejak pekerjaan dimulai. Penawaran ini berlaku sampai {plain(pr.validUntil)}.</p>
          </>
        ) : <p className="warn">Harga belum disusun, jadi rincian penawaran belum bisa dicetak.</p>}
        <p>Demikian penawaran ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.</p>
        <div className="sigs one"><Sign who="Hormat kami," title={me} name="Rheva Iqbal" tte={tte} /></div>
      </>
    );
  } else if (kind === "negosiasi") {
    body = (
      <>
        <h2>BERITA ACARA KLARIFIKASI DAN NEGOSIASI</h2>
        <p className="ctr">Nomor: {no}</p>
        <p className="ctr"><b>{p.title}</b></p>
        {parties}
        <p>telah melakukan klarifikasi dan negosiasi atas penawaran pekerjaan <b>{p.title}</b> {ref} dengan hasil sebagai berikut:</p>
        <table className="dk-tb">
          <tbody>
            <tr><td>Harga penawaran awal</td><td className="r">{pr ? rp(pr.total) : "Rp ..............................."}</td></tr>
            <tr><td>Harga hasil negosiasi (termasuk PPN)</td><td className="r">Rp ...............................</td></tr>
            <tr><td>Jangka waktu pelaksanaan</td><td className="r">{pr?.weeks ? `${pr.weeks} minggu` : "..............................."}</td></tr>
          </tbody>
        </table>
        <p><b>Hal-hal yang disepakati:</b></p>
        <ol className="lst blank"><li>&nbsp;</li><li>&nbsp;</li><li>&nbsp;</li></ol>
        <p>Demikian berita acara ini dibuat dalam rangkap 2 (dua) bermaterai cukup, dan mempunyai kekuatan hukum yang sama.</p>
        <div className="sigs"><Sign who="PIHAK PERTAMA" title={org} name={c.signer ?? ""} note={c.signerTitle} /><Sign who="PIHAK KEDUA" title={me} name="Rheva Iqbal" tte={tte} /></div>
      </>
    );
  } else if (kind === "laporan") {
    const done = p.milestones.filter((m) => m.status === "selesai").length;
    body = (
      <>
        <h2>LAPORAN KEMAJUAN PEKERJAAN</h2>
        <p className="ctr">Nomor: {no}</p>
        <table className="dk-kv dk-top">
          <tbody>
            <tr><td>Pekerjaan</td><td>: <b>{p.title}</b></td></tr>
            <tr><td>Pemberi tugas</td><td>: {org}</td></tr>
            {contract?.no ? <tr><td>Kontrak</td><td>: {contract.no}{contract.date ? `, ${plain(contract.date)}` : ""}</td></tr> : null}
            <tr><td>Per tanggal</td><td>: {plain(new Date().toISOString())}</td></tr>
            <tr><td>Kemajuan</td><td>: <b>{Math.round(progress(p) * 100)}%</b> ({done} dari {p.milestones.length} tahap selesai)</td></tr>
          </tbody>
        </table>
        <table className="dk-tb">
          <thead><tr><th>No</th><th>Tahap pekerjaan</th><th>Status</th><th>Selesai</th></tr></thead>
          <tbody>
            {p.milestones.map((m, k) => (
              <tr key={m.id}><td>{k + 1}</td><td>{m.title}</td><td>{m.status === "selesai" ? "Selesai" : m.status === "jalan" ? "Dikerjakan" : "Belum mulai"}</td><td>{plain(m.doneAt)}</td></tr>
            ))}
          </tbody>
        </table>
        {p.updates.length ? (
          <>
            <p><b>Catatan perkembangan</b></p>
            <ul className="lst">{p.updates.slice(0, 5).map((u) => <li key={u.id}><small>{plain(u.at)}</small> {u.text}</li>)}</ul>
          </>
        ) : null}
        <div className="sigs one"><Sign who="Dibuat oleh," title={me} name="Rheva Iqbal" tte={tte} /></div>
      </>
    );
  } else if (kind === "addendum") {
    const prev = pr?.total ?? 0;
    const extra = change?.amount ?? 0;
    body = (
      <>
        <h2>ADDENDUM PERUBAHAN PEKERJAAN</h2>
        <p className="ctr">Nomor: {no}</p>
        {parties}
        <p>sepakat mengubah ruang lingkup pekerjaan <b>{p.title}</b> {ref} sebagai berikut:</p>
        {change ? (
          <>
            <table className="dk-tb">
              <tbody>
                <tr><td>Perubahan</td><td>{change.title ?? "Perubahan pekerjaan"}</td></tr>
                <tr><td>Uraian</td><td>{change.text}</td></tr>
                <tr><td>Tambahan biaya (termasuk PPN)</td><td className="r">{rp(extra)}</td></tr>
                {pr ? <tr><td>Nilai kontrak semula</td><td className="r">{rp(prev)}</td></tr> : null}
                {pr ? <tr className="dk-tot"><td>Nilai kontrak setelah perubahan</td><td className="r">{rp(prev + extra)}</td></tr> : null}
              </tbody>
            </table>
            <p className="terb">Terbilang tambahan biaya: <i>{terbilang(extra)}</i></p>
          </>
        ) : <p className="warn">Pilih satu permintaan perubahan dari halaman Dokumen untuk mencetak addendum.</p>}
        <p>Ketentuan lain dalam kontrak semula tetap berlaku.</p>
        <div className="sigs"><Sign who="PIHAK PERTAMA" title={org} name={c.signer ?? ""} note={c.signerTitle} /><Sign who="PIHAK KEDUA" title={me} name="Rheva Iqbal" tte={tte} /></div>
      </>
    );
  } else if (kind === "bap" || kind === "bast") {
    const isBast = kind === "bast";
    body = (
      <>
        <h2>{isBast ? "BERITA ACARA SERAH TERIMA PEKERJAAN" : "BERITA ACARA PEMERIKSAAN PEKERJAAN"}</h2>
        <p className="ctr">Nomor: {no}</p>
        <p className="ctr"><b>{p.title}</b></p>
        {parties}
        <p>
          {isBast
            ? <>PIHAK KEDUA menyerahkan, dan PIHAK PERTAMA menerima, hasil pekerjaan <b>{p.title}</b> {ref} berupa:</>
            : <>PIHAK PERTAMA telah memeriksa hasil pekerjaan <b>{p.title}</b> {ref} yang dikerjakan PIHAK KEDUA, dengan rincian:</>}
        </p>
        {deliver}
        <p>
          {isBast
            ? "Sejak penandatanganan berita acara ini, hasil pekerjaan menjadi tanggung jawab PIHAK PERTAMA. Perbaikan kesalahan pekerjaan dilayani PIHAK KEDUA sesuai ketentuan masa pemeliharaan dalam kontrak."
            : "Hasil pemeriksaan: pekerjaan telah dilaksanakan dan sesuai dengan kontrak, kecuali catatan berikut (kosongkan bila tidak ada):"}
        </p>
        {!isBast ? <ol className="lst blank"><li>&nbsp;</li><li>&nbsp;</li></ol> : null}
        <p>Demikian berita acara ini dibuat dalam rangkap 2 (dua) bermaterai cukup, dan mempunyai kekuatan hukum yang sama.</p>
        <div className="sigs"><Sign who="PIHAK PERTAMA" title={org} name={c.signer ?? ""} note={c.signerTitle} /><Sign who="PIHAK KEDUA" title={me} name="Rheva Iqbal" tte={tte} /></div>
      </>
    );
  } else if (kind === "invoice" && pay) {
    const base = pay.amount / (1 + (pr?.ppnPct ?? s.ppnPct) / 100);
    const ppn = pay.amount - base;
    const lunas = pay.status === "lunas";
    body = (
      <div className="inv4">
        <div className="no">{no}</div>
        <div className="cards">
          <div className="big">
            <small>{lunas ? "Total dibayar" : "Total yang harus dibayar"}</small>
            <b>{rp(pay.amount)}</b>
            {lunas ? <Round day={plain(pay.paidAt)} /> : null}
          </div>
          <div><small>Jatuh tempo</small><b>{plain(pay.dueAt) || "-"}</b>Terbit {plain(pay.invoicedAt) || "-"}</div>
        </div>
        <div className="cards two">
          <div><small>Kepada</small><b>{org}</b>{c.signer || c.name}{c.address ? <><br />{c.address}</> : null}{c.npwp ? <><br />NPWP {c.npwp}</> : null}</div>
          <div><small>Transfer ke</small><b>{s.bank.account ? `${s.bank.name} ${s.bank.account}` : "(rekening belum diatur)"}</b>{s.bank.holder ? `a.n. ${s.bank.holder}` : "Isi di Pengaturan"}</div>
        </div>
        <table className="dk-tb">
          <thead><tr><th>Rincian</th><th className="r">Jumlah</th></tr></thead>
          <tbody>
            <tr><td>{p.title}<small>{pay.label}</small></td><td className="r">{rp(base)}</td></tr>
            <tr><td>PPN {pr?.ppnPct ?? s.ppnPct}%</td><td className="r">{rp(ppn)}</td></tr>
            <tr className="dk-tot"><td>Total</td><td className="r">{rp(pay.amount)}</td></tr>
          </tbody>
        </table>
        <p className="terb">Terbilang: <i>{terbilang(pay.amount)}</i></p>
        <p className="payb">Mohon cantumkan nomor invoice pada berita transfer. {contract?.no ? `Sesuai ${contract.no}.` : `Sesuai proposal ${pr?.number ?? p.number}.`}</p>
        <div className="sigs one"><Sign who="Hormat kami," title={me} name="Rheva Iqbal" tte={tte} /></div>
      </div>
    );
  } else if (kind === "kuitansi" && pay) {
    const amt = pay.paidAmount ?? pay.amount;
    body = (
      <div className="kw">
        <aside className="rib" aria-hidden="true">KUITANSI</aside>
        <h2 className="inv">Kuitansi</h2>
        <p className="ctr">No. {no}</p>
        <dl>
          <dt>Telah terima dari</dt><dd>{org}</dd>
          <dt>Uang sejumlah</dt><dd className="terb"><i>{terbilang(amt)}</i></dd>
          <dt>Untuk pembayaran</dt><dd>{p.title}, {pay.label}{pay.invoiceNo ? `, sesuai invoice ${pay.invoiceNo}` : ""}</dd>
        </dl>
        <div className="dk-foot">
          <div className="amt"><b>{rp(amt)}</b></div>
          <Sign who={plain(pay.paidAt ?? new Date().toISOString())} title={me} name="Rheva Iqbal" tte={tte} />
          {pay.status === "lunas" ? <Round day={plain(pay.paidAt)} /> : null}
        </div>
      </div>
    );
  } else {
    body = <p className="warn">Dokumen ini membutuhkan pilihan termin atau perubahan yang belum diberikan.</p>;
  }

  return (
    <article className={`dk dk-${kind}`} aria-label={DOC_TITLE[kind]}>
      {head}
      {body}
    </article>
  );
}
