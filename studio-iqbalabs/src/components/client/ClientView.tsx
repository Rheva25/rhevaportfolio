"use client";
import { budgetLabel } from "@/lib/budget";
import { useState, useTransition } from "react";
import type { PublicProject } from "@/lib/public";
import { answerAction, approveAction, changeRequestAction, decideChangeAction, reviseAction, revisionAction, transferredAction } from "@/app/actions/client";

type L = "id" | "en";

const C = {
  id: {
    page: "Halaman project",
    nowL: "Yang lagi terjadi",
    askL: "Yang perlu kamu lakukan",
    nowT: {
      masuk: "Saya lagi baca kebutuhan kamu.",
      review: "Saya lagi baca kebutuhan kamu dan ngitung pekerjaannya.",
      tanya: "Saya nunggu jawaban kamu.",
      revisi: "Saya lagi ngubah proposal sesuai permintaan kamu.",
      proposal: "Proposalnya udah siap.",
      disetujui: "Proposal udah disetujui. Saya lagi nyiapin pekerjaannya.",
      berjalan: "Project kamu lagi saya kerjain.",
      selesai: "Project ini udah selesai.",
    } as Record<string, string>,
    nowWorking: (t: string) => `Saya lagi ngerjain tahap “${t}”.`,
    askNone: "Belum ada. Santai aja dulu.",
    askT: {
      tanya: "Jawab pertanyaan saya di bawah.",
      proposal: "Baca proposalnya, terus setujui atau minta perubahan.",
      disetujui: "Tagihan termin pertama saya kirim ke email kamu.",
      selesai: "Kalau masih ada yang perlu disesuaikan, ajukan revisi di bawah.",
    } as Record<string, string>,
    askPay: "Ada tagihan yang nunggu dibayar.",
    askChange: "Ada harga perubahan yang nunggu persetujuan kamu.",
    tlStep: [
      "Kebutuhan kamu masuk dan tercatat.",
      "Saya baca kebutuhannya, ngitung pekerjaan dan biayanya, dan nanya kalau ada yang belum jelas.",
      "Proposal lengkap sama harga dan terminnya saya kirim ke email kamu.",
      "Kamu setujui proposalnya, termin pertama ditagih.",
      "Saya kerjain tahap demi tahap, kemajuannya dicatat di sini.",
      "Hasil kerja diserahterimakan.",
    ],
    tlIn: "Kebutuhan masuk",
    tlOk: (n: string) => `Disetujui oleh ${n}`,
    tlOkT: "Proposal disetujui",
    tlHand: "Serah terima",
    tlHandD: "Hasil kerja diserahterimakan dan termin terakhir ditagih.",
    tlSince: (d: string) => `Dikerjain sejak ${d}`,
    tlDone: (d: string) => `Selesai ${d}`,
    tlWait: "Belum mulai",
    tlRev: (n: number) => `${n} revisi`,
    revT: "Revisi",
    revLead: (n: number) => `Ada bagian dari tahap yang udah saya kerjain yang perlu disesuaikan? Tulis di sini.${n > 0 ? ` Tiap tahap bisa direvisi ${n} kali tanpa biaya tambahan.` : ""} Kalau yang kamu minta nambah pekerjaan baru, pakai form Perubahan di bawah.`,
    revStage: "Tahap yang direvisi",
    revPh: "Misalnya: warna tombol di halaman daftar diganti, kolom “Guru” diubah jadi “Pengawas”.",
    revGo: "Kirim revisi",
    revLeft: (n: number, t: number) => `Sisa ${n} dari ${t} revisi gratis buat tahap ini`,
    revSt: { baru: "Udah saya terima", dikerjakan: "Lagi saya kerjain", selesai: "Selesai" } as Record<string, string>,
    steps: ["Kebutuhan masuk", "Ditinjau", "Proposal dikirim", "Disetujui", "Dikerjain", "Selesai"],
    tag: { masuk: "Lagi ditinjau", review: "Lagi ditinjau", tanya: "Nunggu jawaban kamu", proposal: "Nunggu persetujuan kamu", revisi: "Proposal lagi diubah", disetujui: "Disetujui", berjalan: "Lagi dikerjain", selesai: "Selesai", ditolak: "Nggak dilanjutkan" } as Record<string, string>,
    received: (d: string, e: string) => `Kebutuhan kamu udah saya terima tanggal ${d}. Sekarang saya baca dan susun proposalnya. Kalau udah jadi, saya kirim ke ${e} dan bakal muncul juga di halaman ini.`,
    yourReq: "Kebutuhan yang kamu kirim",
    budget: "Kisaran anggaran",
    deadline: "Dibutuhkan",
    qTitle: "Ada yang mau saya tanyain dulu",
    qLead: "Sebelum nyusun proposal, saya butuh beberapa jawaban biar harganya pas. Tulis sebisanya aja.",
    qSend: "Kirim jawaban",
    qDone: "Makasih, jawabannya udah saya terima. Proposalnya lagi saya susun.",
    no: "Nomor",
    date: "Tanggal",
    valid: "Berlaku sampai",
    forL: (n: string) => `Untuk ${n}`,
    sum: "Ringkasan",
    work: "Pekerjaan dan biaya",
    thW: "Pekerjaan",
    thC: "Biaya",
    sub: "Subtotal",
    ppn: (p: number) => `PPN ${p}%`,
    tot: "Total",
    pay: (n: number) => `Pembayaran dalam ${n} termin`,
    out: "Belum termasuk",
    note: "Catatan dari saya",
    approve: "Setujui proposal",
    revise: "Minta perubahan",
    approveLead: "Ketik nama kamu sebagai tanda setuju. Habis itu saya mulai nyiapin pekerjaan dan kirim tagihan termin pertama ke email kamu.",
    approveName: "Nama kamu",
    approveGo: "Saya setuju",
    cancel: "Batal",
    reviseLead: "Tulis apa yang mau diubah. Proposal barunya saya kirim ke email kamu.",
    reviseGo: "Kirim permintaan perubahan",
    expired: "Masa berlaku proposal ini udah lewat. Balas email saya, nanti saya kirim yang baru.",
    revised: "Permintaan perubahan kamu udah saya terima. Proposal barunya saya kirim ke email kamu.",
    yourNote: "Yang kamu minta",
    rejected: "Maaf, project ini belum bisa saya ambil.",
    approved: (d: string, n: string) => `Proposal udah disetujui ${n} tanggal ${d}. Saya segera mulai, dan tagihan termin pertama saya kirim ke email kamu.`,
    ms: "Tahap pekerjaan",
    msSt: { belum: "Belum mulai", jalan: "Dikerjain", selesai: "Selesai" } as Record<string, string>,
    msNone: "Belum ada catatan buat tahap ini.",
    updates: "Kabar terbaru",
    pays: "Pembayaran",
    paid: (d: string) => `Diterima ${d}`,
    checking: "Lagi saya cek",
    notYet: "Belum ditagih",
    billed: (d: string) => `Ditagih ${d}`,
    transferred: "Saya udah transfer",
    transferLead: "Makasih. Kalau bisa, tulis dari rekening mana atau tanggal berapa, biar gampang saya cek.",
    transferNote: "Catatan (boleh kosong)",
    transferGo: "Kirim",
    bank: "Transfer ke",
    chg: "Perubahan",
    chgLead: "Kalau ada yang mau ditambah atau diubah, tulis di sini. Kalau perubahannya nambah pekerjaan, harganya saya kirim dulu buat kamu setujui.",
    chgPh: "Misalnya: tambah pengingat jadwal kontrol lewat WhatsApp buat pasien.",
    chgGo: "Kirim permintaan",
    chgSt: { baru: "Lagi saya hitung", dihitung: "Lagi saya hitung", dikirim: "Nunggu persetujuan kamu", disetujui: "Disetujui", ditolak_client: "Nggak jadi" } as Record<string, string>,
    chgCost: (h: number, a: string) => `Tambahan sekitar ${h} jam kerja. Biayanya ${a}, udah termasuk PPN.`,
    chgYes: "Setujui perubahan",
    chgNo: "Nggak jadi",
    seeProposal: "Lihat proposal yang disetujui",
    help: "Halaman ini update sendiri, nggak perlu di-refresh. Ada yang mau ditanyain? Balas aja email dari saya.",
    done: (d: string) => `Project ini udah selesai dan diserahterimakan tanggal ${d}. Makasih udah kerja bareng saya.`,
  },
  en: {
    page: "Project page",
    nowL: "What’s happening now",
    askL: "What I need from you",
    nowT: {
      masuk: "I’m reading your request.",
      review: "I’m reading your request and working out the scope.",
      tanya: "I’m waiting for your answers.",
      revisi: "I’m changing the proposal as you asked.",
      proposal: "The proposal is ready.",
      disetujui: "The proposal is approved. I’m getting the work ready.",
      berjalan: "I’m working on your project.",
      selesai: "This project is finished.",
    } as Record<string, string>,
    nowWorking: (t: string) => `I’m working on the stage “${t}”.`,
    askNone: "There’s nothing you need to do right now.",
    askT: {
      tanya: "Please answer my questions below.",
      proposal: "Read the proposal, then approve it or ask for changes.",
      disetujui: "I’ll send the first instalment invoice to your email.",
      selesai: "If anything still needs adjusting, send a revision below.",
    } as Record<string, string>,
    askPay: "An invoice is waiting for your payment.",
    askChange: "A change quote is waiting for your approval.",
    tlStep: [
      "Your request came in and is recorded.",
      "I read it, work out the scope and cost, and ask if anything is unclear.",
      "I send the full proposal with price and instalments to your email.",
      "You approve the proposal and the first instalment is invoiced.",
      "I build it stage by stage and note the progress here.",
      "The finished work is handed over.",
    ],
    tlIn: "Request received",
    tlOk: (n: string) => `Approved by ${n}`,
    tlOkT: "Proposal approved",
    tlHand: "Handover",
    tlHandD: "The finished work is handed over and the last instalment is invoiced.",
    tlSince: (d: string) => `In progress since ${d}`,
    tlDone: (d: string) => `Finished ${d}`,
    tlWait: "Not started",
    tlRev: (n: number) => `${n} revision${n > 1 ? "s" : ""}`,
    revT: "Revisions",
    revLead: (n: number) => `Something in a stage I’ve worked on needs adjusting? Write it here.${n > 0 ? ` Each stage can be revised ${n} times at no extra cost.` : ""} If what you’re asking adds new work, use the Changes form below.`,
    revStage: "Stage to revise",
    revPh: "For example: change the button colour on the sign-up page, and rename the “Teacher” column to “Supervisor”.",
    revGo: "Send revision",
    revLeft: (n: number, t: number) => `${n} of ${t} free revisions left for this stage`,
    revSt: { baru: "I’ve received it", dikerjakan: "I’m working on it", selesai: "Done" } as Record<string, string>,
    steps: ["Request received", "Reviewed", "Proposal sent", "Approved", "In progress", "Done"],
    tag: { masuk: "Under review", review: "Under review", tanya: "Waiting for your answer", proposal: "Waiting for your approval", revisi: "Proposal being revised", disetujui: "Approved", berjalan: "In progress", selesai: "Done", ditolak: "Not going ahead" } as Record<string, string>,
    received: (d: string, e: string) => `I received your request on ${d}. I’m reading it and putting the proposal together. When it’s ready I’ll send it to ${e}, and it will also appear on this page.`,
    yourReq: "What you sent me",
    budget: "Rough budget",
    deadline: "Needed by",
    qTitle: "A few questions first",
    qLead: "Before I write the proposal, I need a few answers so the price is accurate. Write as much as you can.",
    qSend: "Send answers",
    qDone: "Thank you, I’ve received your answers. I’m writing the proposal now.",
    no: "No.",
    date: "Date",
    valid: "Valid until",
    forL: (n: string) => `For ${n}`,
    sum: "Summary",
    work: "Work and cost",
    thW: "Work",
    thC: "Cost",
    sub: "Subtotal",
    ppn: (p: number) => `VAT (PPN) ${p}%`,
    tot: "Total",
    pay: (n: number) => `Payment in ${n} instalment${n > 1 ? "s" : ""}`,
    out: "Not included",
    note: "A note from me",
    approve: "Approve proposal",
    revise: "Ask for changes",
    approveLead: "Type your name to approve. I’ll then get the work ready and send the first instalment invoice to your email.",
    approveName: "Your name",
    approveGo: "I approve",
    cancel: "Cancel",
    reviseLead: "Tell me what you’d like changed. I’ll send the revised proposal to your email.",
    reviseGo: "Send change request",
    expired: "This proposal has expired. Reply to my email and I’ll send an updated one.",
    revised: "I’ve received your change request. I’ll send the revised proposal to your email.",
    yourNote: "What you asked for",
    rejected: "I’m sorry, I can’t take this project on.",
    approved: (d: string, n: string) => `The proposal was approved by ${n} on ${d}. I’ll start shortly, and I’ll send the first instalment invoice to your email.`,
    ms: "Stages of work",
    msSt: { belum: "Not started", jalan: "In progress", selesai: "Done" } as Record<string, string>,
    msNone: "No notes for this stage yet.",
    updates: "Latest updates",
    pays: "Payments",
    paid: (d: string) => `Received ${d}`,
    checking: "I’m checking it",
    notYet: "Not billed yet",
    billed: (d: string) => `Invoiced ${d}`,
    transferred: "I’ve transferred",
    transferLead: "Thank you. If you can, tell me which account it came from or the date, so it’s easy to check.",
    transferNote: "Note (optional)",
    transferGo: "Send",
    bank: "Transfer to",
    chg: "Changes",
    chgLead: "If you’d like something added or changed, write it here. If it adds work, I’ll send you the price to approve first.",
    chgPh: "For example: add a WhatsApp reminder for patients’ follow-up appointments.",
    chgGo: "Send request",
    chgSt: { baru: "I’m pricing it", dihitung: "I’m pricing it", dikirim: "Waiting for your approval", disetujui: "Approved", ditolak_client: "Declined" } as Record<string, string>,
    chgCost: (h: number, a: string) => `About ${h} extra hours of work. The cost is ${a} including VAT.`,
    chgYes: "Approve change",
    chgNo: "Decline",
    seeProposal: "See the approved proposal",
    help: "This page updates by itself, no need to refresh. Any questions? Just reply to one of my emails.",
    done: (d: string) => `This project was finished and handed over on ${d}. Thank you for working with me.`,
  },
};

function Logo({ h = 30 }: { h?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt="Iqbalabs" src="/logo.png" width={Math.round(h * 3.12)} height={h} style={{ height: h, width: "auto" }} />;
}

const STEP: Record<string, number> = { masuk: 0, review: 1, tanya: 1, revisi: 1, proposal: 2, disetujui: 3, berjalan: 4, selesai: 5, ditolak: 1 };

export default function ClientView({ p, url }: { p: PublicProject; url: string }) {
  const [L, setL] = useState<L>(p.lang);
  const d = C[L];
  const rp = (n: number) => "Rp " + Math.round(n).toLocaleString(L === "id" ? "id-ID" : "en-US");
  const fd = (iso?: string, short = false) =>
    iso ? new Date(iso).toLocaleDateString(L === "id" ? "id-ID" : "en-GB", { day: "numeric", month: short ? "short" : "long", year: "numeric", timeZone: "Asia/Jakarta" }) : "";
  const step = STEP[p.stage] ?? 0;
  const isProject = ["disetujui", "berjalan", "selesai"].includes(p.stage);
  const tagTone = p.stage === "selesai" ? "paid" : p.stage === "ditolak" ? "" : p.stage === "tanya" || p.stage === "proposal" ? "act" : "blue";

  return (
    <div className="lp cp cp4">
      <header className="top">
        <div className="w bar">
          <a className="logo" href="/" aria-label="Iqbalabs">
            <Logo h={40} />
          </a>
          <span className="cpl">{d.page}</span>
          <span className="sp" />
          <div className="lang" role="group" aria-label="Bahasa / Language">
            {(["id", "en"] as L[]).map((l) => (
              <button key={l} type="button" aria-pressed={L === l} onClick={() => setL(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>
      <main className="w cpw">
        <div className="cp4-head">
          <span className={`tag ${tagTone}`}>{d.tag[p.stage]}</span>
          <h1 className="cph">{p.title}</h1>
          <p className="url">{url.replace(/^https?:\/\//, "")}</p>
        </div>
        <div className="cp4-grid">
        <article className="sheet tk">
          {p.stage !== "ditolak" ? <Tracker p={p} d={d} fd={fd} step={step} part="now" /> : null}

          {p.stage === "tanya" && <Questions p={p} d={d} />}

          {p.stage === "revisi" && p.revisionNote ? (
            <>
              <p className="lead2">{d.revised}</p>
              <h4>{d.yourNote}</h4>
              <blockquote className="q">{p.revisionNote.text}</blockquote>
            </>
          ) : null}

          {p.stage === "ditolak" ? (
            <>
              <p className="lead2">{d.rejected}</p>
              {p.rejection?.reason ? <blockquote className="q">{p.rejection.reason}</blockquote> : null}
            </>
          ) : null}

          {p.stage === "proposal" && p.proposal ? <Proposal p={p} d={d} L={L} rp={rp} fd={fd} actions /> : null}

          {isProject && p.payments.length ? <Payments p={p} d={d} rp={rp} fd={fd} /> : null}
          {(p.stage === "berjalan" || p.stage === "selesai") && p.milestones.length ? <Revisions p={p} d={d} fd={fd} /> : null}
          {(p.stage === "berjalan" || p.stage === "disetujui" || p.changes.length > 0) && isProject ? <Changes p={p} d={d} rp={rp} fd={fd} /> : null}

          {isProject && p.proposal ? (
            <details className="more2">
              <summary>{d.seeProposal}</summary>
              <Proposal p={p} d={d} L={L} rp={rp} fd={fd} />
            </details>
          ) : null}

          {!isProject ? (
            <details className="more2" open={p.stage === "masuk" || p.stage === "review"}>
              <summary>{d.yourReq}</summary>
              <blockquote className="q">{p.brief.what}</blockquote>
              {p.brief.budget || p.brief.deadline ? (
                <p className="sm mut" style={{ marginTop: 10 }}>
                  {[p.brief.budget ? `${d.budget}: ${budgetLabel(p.brief.budget, L)}` : "", p.brief.deadline ? `${d.deadline}: ${p.brief.deadline}` : ""].filter(Boolean).join(" · ")}
                </p>
              ) : null}
            </details>
          ) : null}
        </article>
        {p.stage !== "ditolak" ? (
          <aside className="cp4-side" aria-label={d.ms}>
            <Tracker p={p} d={d} fd={fd} step={step} part="timeline" />
          </aside>
        ) : null}
        </div>
        <p className="help">{d.help}</p>
      </main>
    </div>
  );
}

type D = (typeof C)["id"];

function useAct() {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setErr(null);
      const r = await fn();
      if (!r.ok) setErr(r.error ?? "Error");
      else after?.();
    });
  return { pending, err, run };
}

function Err({ e }: { e: string | null }) {
  return e ? (
    <p className="ok show err" role="alert">
      {e}
    </p>
  ) : null;
}

function Questions({ p, d }: { p: PublicProject; d: D }) {
  const open = p.questions.filter((q) => !q.answer);
  const [ans, setAns] = useState<Record<string, string>>({});
  const { pending, err, run } = useAct();
  if (!open.length)
    return (
      <>
        <p className="lead2">{d.qDone}</p>
        <ol className="qa">
          {p.questions.map((q) => (
            <li key={q.id}>
              <b>{q.text}</b>
              <p>{q.answer}</p>
            </li>
          ))}
        </ol>
      </>
    );
  return (
    <form
      className="cf"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => answerAction(p.token, ans));
      }}
    >
      <h4>{d.qTitle}</h4>
      <p>{d.qLead}</p>
      {open.map((q, i) => (
        <div className="fl" key={q.id}>
          <label htmlFor={`q${i}`}>{q.text}</label>
          <textarea id={`q${i}`} value={ans[q.id] ?? ""} onChange={(e) => setAns({ ...ans, [q.id]: e.target.value })} style={{ minHeight: 90 }} />
        </div>
      ))}
      <div>
        <button className="btn" disabled={pending}>
          {d.qSend}
        </button>
      </div>
      <Err e={err} />
    </form>
  );
}

function Proposal({ p, d, rp, fd, actions }: { p: PublicProject; d: D; L: L; rp: (n: number) => string; fd: (s?: string) => string; actions?: boolean }) {
  const pr = p.proposal!;
  const [mode, setMode] = useState<"" | "ok" | "rev">("");
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const { pending, err, run } = useAct();
  const expired = new Date(pr.validUntil) < new Date();
  return (
    <div className="prop">
      <div className="lh lh2">
        <Logo h={30} />
        <dl>
          <dt>{d.no}</dt>
          <dd className="num">{pr.number}</dd>
          <dt>{d.date}</dt>
          <dd>{fd(pr.sentAt)}</dd>
          <dt>{d.valid}</dt>
          <dd>{fd(pr.validUntil)}</dd>
        </dl>
      </div>
      <p className="sm" style={{ marginBottom: 14 }}>
        <a className="tl" href={`/p/${p.token}/proposal`}>
          {p.lang === "en" ? "Open the full proposal, with terms and PDF" : "Buka proposal lengkap, ada ketentuan dan PDF-nya"}
        </a>
      </p>
      <h3 className="t">{pr.title}</h3>
      <p className="sm">{d.forL(p.client.org ? `${p.client.name}, ${p.client.org}` : p.client.name)}</p>
      <h4>{d.sum}</h4>
      <p>{pr.summary}</p>
      <h4>{d.work}</h4>
      <table className="num">
        <thead>
          <tr>
            <th>{d.thW}</th>
            <th className="r">{d.thC}</th>
          </tr>
        </thead>
        <tbody>
          {pr.items.map((it, i) => (
            <tr key={i}>
              <td>
                {it.title}
                {it.detail ? <small>{it.detail}</small> : null}
              </td>
              <td className="r">{rp(it.price)}</td>
            </tr>
          ))}
          <tr className="sep">
            <td colSpan={2} />
          </tr>
          <tr className="sub">
            <td>{d.sub}</td>
            <td className="r">{rp(pr.subtotal)}</td>
          </tr>
          <tr className="sub">
            <td>{d.ppn(pr.ppnPct)}</td>
            <td className="r">{rp(pr.ppn)}</td>
          </tr>
          <tr className="tot">
            <td>{d.tot}</td>
            <td className="r">{rp(pr.total)}</td>
          </tr>
        </tbody>
      </table>
      <h4>{d.pay(pr.terms.length)}</h4>
      <table className="num">
        <tbody>
          {pr.terms.map((t, i) => (
            <tr key={i}>
              <td>{t.label}</td>
              <td className="r">{t.pct}%</td>
              <td className="r">{rp(t.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {pr.outOfScope.length ? (
        <>
          <h4>{d.out}</h4>
          <ul className="plain">
            {pr.outOfScope.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ul>
        </>
      ) : null}
      {pr.note ? (
        <>
          <h4>{d.note}</h4>
          <p>{pr.note}</p>
        </>
      ) : null}
      {actions ? (
        expired ? (
          <p className="ok show err" style={{ marginTop: 26 }}>
            {d.expired}
          </p>
        ) : (
          <div className="act" style={{ flexDirection: mode ? "column" : undefined, alignItems: mode ? "stretch" : undefined }}>
            {mode === "" ? (
              <>
                <button className="btn" type="button" onClick={() => setMode("ok")}>
                  {d.approve}
                </button>
                <button className="btn ghost" type="button" onClick={() => setMode("rev")}>
                  {d.revise}
                </button>
              </>
            ) : null}
            {mode === "ok" ? (
              <form
                className="cf"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(() => approveAction(p.token, name));
                }}
              >
                <p>{d.approveLead}</p>
                <div className="fl">
                  <label htmlFor="apn">{d.approveName}</label>
                  <input id="apn" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" autoFocus />
                </div>
                <div className="row">
                  <button className="btn" disabled={pending || !name.trim()}>
                    {d.approveGo}
                  </button>
                  <button className="btn ghost" type="button" onClick={() => setMode("")}>
                    {d.cancel}
                  </button>
                </div>
                <Err e={err} />
              </form>
            ) : null}
            {mode === "rev" ? (
              <form
                className="cf"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(() => reviseAction(p.token, text));
                }}
              >
                <p>{d.reviseLead}</p>
                <div className="fl">
                  <textarea value={text} onChange={(e) => setText(e.target.value)} autoFocus aria-label={d.revise} />
                </div>
                <div className="row">
                  <button className="btn" disabled={pending || !text.trim()}>
                    {d.reviseGo}
                  </button>
                  <button className="btn ghost" type="button" onClick={() => setMode("")}>
                    {d.cancel}
                  </button>
                </div>
                <Err e={err} />
              </form>
            ) : null}
          </div>
        )
      ) : null}
    </div>
  );
}

function Tracker({ p, d, fd, step, part }: { p: PublicProject; d: D; fd: (s?: string, short?: boolean) => string; step: number; part: "now" | "timeline" }) {
  const isProject = ["disetujui", "berjalan", "selesai"].includes(p.stage);
  type Item = { key: string; title: string; sub?: string; state: "d" | "n" | ""; notes?: { id: string; at: string; text: string }[]; badge?: string };
  const items: Item[] = [];
  if (!isProject) {
    d.steps.forEach((t, i) => items.push({ key: `s${i}`, title: t, sub: d.tlStep[i], state: i < step ? "d" : i === step ? "n" : "" }));
  } else {
    items.push({ key: "in", title: d.tlIn, sub: fd(p.createdAt), state: "d" });
    // "Proposal disetujui" jadi posisi sekarang hanya kalau belum ada tahap yang mulai dikerjakan, supaya titik aktifnya tidak dobel.
    const started = p.milestones.some((m) => m.status !== "belum");
    items.push({ key: "ok", title: d.tlOkT, sub: p.approval ? `${fd(p.approval.at)} · ${d.tlOk(p.approval.name)}` : undefined, state: p.stage === "disetujui" && !started ? "n" : "d" });
    for (const m of p.milestones) {
      const revs = p.revisions.filter((r) => r.milestoneId === m.id).length;
      items.push({
        key: m.id,
        title: m.title,
        sub: m.status === "selesai" ? d.tlDone(fd(m.doneAt, true)) : m.status === "jalan" ? d.tlSince(fd(m.startedAt, true)) : d.tlWait,
        state: m.status === "selesai" ? "d" : m.status === "jalan" ? "n" : "",
        notes: p.updates.filter((u) => u.milestoneId === m.id),
        badge: revs ? d.tlRev(revs) : undefined,
      });
    }
    items.push({ key: "end", title: d.tlHand, sub: p.stage === "selesai" ? fd(p.finishedAt) : d.tlHandD, state: p.stage === "selesai" ? "d" : "" });
    if (p.stage === "berjalan" && !items.some((x) => x.state === "n")) {
      const next = items.find((x) => x.state === "" && x.key !== "end") ?? items[items.length - 1];
      next.state = "n";
    }
  }
  // kotak "yang terjadi sekarang"
  const curMs = p.milestones.find((m) => m.status === "jalan");
  // Tahap yang sudah mulai dikerjakan lebih penting dari status "disetujui", jadi itu yang ditampilkan.
  const nowT = (p.stage === "berjalan" || p.stage === "disetujui") && curMs ? d.nowWorking(curMs.title) : d.nowT[p.stage] ?? "";
  const billed = p.payments.some((x) => x.status === "ditagih" && !x.clientMarkedAt);
  const quote = p.changes.some((c) => c.status === "dikirim");
  // Kotak kuning hanya kalau memang ada yang harus client lakukan: jawab pertanyaan, setujui proposal,
  // bayar tagihan, atau setujui harga perubahan. Kabar seperti "tagihan saya kirim" tampil di kotak biru.
  const anyBilled = p.payments.some((x) => x.status !== "belum");
  const [ask, needs]: [string, boolean] =
    p.stage === "tanya" || p.stage === "proposal"
      ? [d.askT[p.stage], true]
      : isProject && billed
        ? [d.askPay, true]
        : isProject && quote
          ? [d.askChange, true]
          : p.stage === "disetujui" && !anyBilled
            ? [d.askT.disetujui, false]
            : p.stage === "selesai"
              ? [d.askT.selesai, false]
              : [d.askNone, false];
  const intro =
    p.stage === "masuk" || p.stage === "review"
      ? d.received(fd(p.createdAt), p.client.email)
      : p.stage === "disetujui" && p.approval && !curMs && !anyBilled
        ? d.approved(fd(p.approval.at), p.approval.name)
        : p.stage === "selesai"
          ? d.done(fd(p.finishedAt))
          : "";
  if (part === "now")
    return (
      <div className={`now ${needs ? "act" : ""}`} role="status">
        <p className="nl">{d.nowL}</p>
        <p className="nt">{nowT}</p>
        {intro ? <p className="ni">{intro}</p> : null}
        <p className="na">
          <span>{d.askL}</span>
          {ask}
        </p>
      </div>
    );
  return (
    <>
      <h2 className="tlh">{d.ms}</h2>
      <ol className="tlv">
        {items.map((it) => (
          <li key={it.key} className={it.state}>
            <b>{it.title}</b>
            {it.badge ? <span className="tag blue">{it.badge}</span> : null}
            {it.sub ? <small>{it.sub}</small> : null}
            {it.notes?.length
              ? it.notes.map((u) => (
                  <div key={u.id} className="note">
                    <time>{fd(u.at, true)}</time>
                    {u.text}
                  </div>
                ))
              : null}
          </li>
        ))}
      </ol>
      {p.updates.some((u) => !u.milestoneId) ? (
        <>
          <h4>{d.updates}</h4>
          <ul className="upd">
            {p.updates
              .filter((u) => !u.milestoneId)
              .slice(0, 6)
              .map((u) => (
                <li key={u.id}>
                  <time>{fd(u.at, true)}</time>
                  {u.text}
                </li>
              ))}
          </ul>
        </>
      ) : null}
    </>
  );
}

function Revisions({ p, d, fd }: { p: PublicProject; d: D; fd: (s?: string, short?: boolean) => string }) {
  const stages = p.milestones.filter((m) => m.status !== "belum");
  const [ms, setMs] = useState(stages.find((m) => m.status === "jalan")?.id ?? stages[stages.length - 1]?.id ?? "");
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  const { pending, err, run } = useAct();
  if (!stages.length) return null;
  const limit = p.revisionLimit;
  const left = limit > 0 ? Math.max(0, limit - p.revisions.filter((r) => r.milestoneId === ms).length) : Infinity;
  const title = (id: string) => p.milestones.find((m) => m.id === id)?.title ?? "";
  return (
    <>
      <h4>{d.revT}</h4>
      {p.revisions.length ? (
        <ul className="chg">
          {p.revisions.map((r) => (
            <li key={r.id}>
              <div className="ch1">
                <b>{title(r.milestoneId)}</b>
                <span className={`tag ${r.status === "selesai" ? "paid" : r.status === "dikerjakan" ? "blue" : ""}`}>{d.revSt[r.status]}</span>
              </div>
              <p className="sm">
                {fd(r.at, true)}. {r.text}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
      <form
        className="cf"
        onSubmit={(e) => {
          e.preventDefault();
          run(
            () => revisionAction(p.token, ms, text),
            () => (setText(""), setSent(true)),
          );
        }}
      >
        <p>{d.revLead(limit)}</p>
        <div className="fl">
          <label htmlFor="rvs">{d.revStage}</label>
          <select id="rvs" value={ms} onChange={(e) => (setMs(e.target.value), setSent(false))}>
            {stages.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </div>
        <div className="fl">
          <textarea value={text} onChange={(e) => (setText(e.target.value), setSent(false))} placeholder={d.revPh} aria-label={d.revT} style={{ minHeight: 100 }} />
        </div>
        {limit > 0 ? <p className="sm mut">{d.revLeft(left, limit)}</p> : null}
        <div>
          <button className="btn ghost" disabled={pending || left === 0 || text.trim().length < 8}>
            {d.revGo}
          </button>
        </div>
        {sent ? <p className="ok show">{p.lang === "en" ? "Thank you, I’ve received your revision." : "Makasih, revisinya udah saya terima."}</p> : null}
      </form>
      <Err e={err} />
    </>
  );
}

function Payments({ p, d, rp, fd }: { p: PublicProject; d: D; rp: (n: number) => string; fd: (s?: string, short?: boolean) => string }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const { pending, err, run } = useAct();
  return (
    <>
      <h4>{d.pays}</h4>
      <table className="num pays">
        <tbody>
          {p.payments.map((x) => {
            const [name, ...rest] = x.label.split(", ");
            const when = rest.join(", ");
            return (
              <tr key={x.id}>
                <td>
                  {name}
                  {when ? <small>{when}</small> : null}
                </td>
                <td className="r">{rp(x.paidAmount ?? x.amount)}</td>
                <td className="r">
                  {x.status === "lunas" ? (
                    <span className="tag paid">{d.paid(fd(x.paidAt, true))}</span>
                  ) : x.status === "ditagih" && x.clientMarkedAt ? (
                    <span className="tag blue">{d.checking}</span>
                  ) : x.status === "ditagih" ? (
                    <span className="payact">
                      <span className="tag act">{d.billed(fd(x.invoicedAt, true))}</span>
                      <button type="button" className="tl" onClick={() => setOpenId(openId === x.id ? null : x.id)}>
                        {d.transferred}
                      </button>
                    </span>
                  ) : (
                    <span className="tag">{d.notYet}</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {p.bank ? (
        <p className="bank">
          {d.bank}: <b>{p.bank.name} {p.bank.account}</b> a.n. {p.bank.holder}
        </p>
      ) : null}
      {openId ? (
        <form
          className="cf boxed"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => transferredAction(p.token, openId, note), () => setOpenId(null));
          }}
        >
          <p>{d.transferLead}</p>
          <div className="fl">
            <label htmlFor="tfn">{d.transferNote}</label>
            <input id="tfn" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="row">
            <button className="btn" disabled={pending}>
              {d.transferGo}
            </button>
            <button className="btn ghost" type="button" onClick={() => setOpenId(null)}>
              {d.cancel}
            </button>
          </div>
          <Err e={err} />
        </form>
      ) : null}
    </>
  );
}

function Changes({ p, d, rp, fd }: { p: PublicProject; d: D; rp: (n: number) => string; fd: (s?: string, short?: boolean) => string }) {
  const [text, setText] = useState("");
  const { pending, err, run } = useAct();
  const running = p.stage === "berjalan" || p.stage === "disetujui";
  return (
    <>
      <h4>{d.chg}</h4>
      {p.changes.length ? (
        <ul className="chg">
          {p.changes.map((c) => (
            <li key={c.id}>
              <div className="ch1">
                <b>{c.title ?? c.text.slice(0, 60)}</b>
                <span className={`tag ${c.status === "disetujui" ? "paid" : c.status === "dikirim" ? "act" : ""}`}>{d.chgSt[c.status]}</span>
              </div>
              <p className="sm">
                {fd(c.at, true)}. {c.text}
              </p>
              {c.amount != null && c.hours != null && c.status !== "ditolak_client" ? <p>{d.chgCost(c.hours, rp(c.amount))}</p> : null}
              {c.status === "dikirim" ? (
                <div className="row">
                  <button className="btn" type="button" disabled={pending} onClick={() => run(() => decideChangeAction(p.token, c.id, true))}>
                    {d.chgYes}
                  </button>
                  <button className="btn ghost" type="button" disabled={pending} onClick={() => run(() => decideChangeAction(p.token, c.id, false))}>
                    {d.chgNo}
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {running ? (
        <form
          className="cf"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => changeRequestAction(p.token, text), () => setText(""));
          }}
        >
          <p>{d.chgLead}</p>
          <div className="fl">
            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={d.chgPh} aria-label={d.chg} style={{ minHeight: 100 }} />
          </div>
          <div>
            <button className="btn ghost" disabled={pending || text.trim().length < 8}>
              {d.chgGo}
            </button>
          </div>
        </form>
      ) : null}
      <Err e={err} />
    </>
  );
}
