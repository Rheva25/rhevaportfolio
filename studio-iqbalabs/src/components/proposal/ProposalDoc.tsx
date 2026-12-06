import type { ReactNode } from "react";
import type { Lang, ProposalSnapshot } from "@/lib/types";
import { date, rp } from "@/lib/format";
import { defaultClauses } from "@/lib/terms";

const C = {
  id: {
    kind: "Proposal",
    forL: "Disiapkan untuk",
    byL: "Disusun oleh",
    valid: "Berlaku sampai",
    toc: "Isi dokumen",
    secs: ["Ringkasan", "Ruang lingkup dan hasil kerja", "Jadwal dan tahap", "Biaya dan termin pembayaran", "Ketentuan", "Persetujuan"],
    hi: (n: string) => `Halo ${n}, ini rangkuman yang saya siapkan setelah membaca kebutuhan Anda: apa yang akan saya kerjakan, bagaimana prosesnya, dan berapa biayanya.`,
    note: "Catatan dari saya",
    deliver: "Yang akan Anda terima",
    out: "Belum termasuk dalam harga",
    outLead: "Hal-hal ini bisa saya kerjakan juga kalau Anda mau, dengan hitungan terpisah.",
    sched: (w: number) => `Perkiraan pengerjaan sekitar ${w} minggu sejak termin pertama dibayar.`,
    billed: (n: number) => `Termin ${n} ditagih setelah tahap ini selesai`,
    billedStart: (n: number) => `Termin ${n} ditagih saat proposal disetujui`,
    thW: "Pekerjaan", thC: "Biaya", sub: "Subtotal", ppn: (n: number) => `PPN ${n}%`, tot: "Total",
    pay: "Termin pembayaran", payLead: "Tagihan dikirim lewat email setiap termin sudah waktunya dibayar.",
    approvedBy: (n: string, d: string) => `Disetujui oleh ${n} pada ${d}.`,
    signClient: "Atas nama Anda", signMe: "Rheva, Iqbalabs", signDate: "Tanggal",
    preview: "Pratinjau. Proposal ini belum terkirim ke client.",
  },
  en: {
    kind: "Proposal",
    forL: "Prepared for",
    byL: "Prepared by",
    valid: "Valid until",
    toc: "Contents",
    secs: ["Summary", "Scope and deliverables", "Schedule and stages", "Price and payment instalments", "Terms", "Approval"],
    hi: (n: string) => `Hi ${n}, this is what I’ve put together after reading your request: what I’ll build, how it will go, and what it costs.`,
    note: "A note from me",
    deliver: "What you’ll receive",
    out: "Not included in the price",
    outLead: "I can take these on too if you’d like, quoted separately.",
    sched: (w: number) => `I expect the work to take about ${w} weeks from when the first instalment is paid.`,
    billed: (n: number) => `Instalment ${n} is invoiced when this stage is finished`,
    billedStart: (n: number) => `Instalment ${n} is invoiced when the proposal is approved`,
    thW: "Work", thC: "Cost", sub: "Subtotal", ppn: (n: number) => `VAT ${n}%`, tot: "Total",
    pay: "Payment instalments", payLead: "Each invoice is sent by email when the instalment is due.",
    approvedBy: (n: string, d: string) => `Approved by ${n} on ${d}.`,
    signClient: "On your behalf", signMe: "Rheva, Iqbalabs", signDate: "Date",
    preview: "Preview. This proposal hasn’t been sent to the client yet.",
  },
};

export default function ProposalDoc({
  pr,
  client,
  lang,
  approval,
  preview,
  children,
}: {
  pr: ProposalSnapshot;
  client: { name: string; org?: string };
  lang: Lang;
  approval?: { at: string; name: string };
  preview?: boolean;
  children?: ReactNode;
}) {
  const c = C[lang];
  const first = client.name.trim().split(/\s+/)[0] || client.name;
  const who = client.org ? `${client.org}` : client.name;
  const clauses = pr.clauses?.length ? pr.clauses : defaultClauses(lang);
  const termAt = (i: number) => pr.terms.map((t, n) => ({ t, n })).filter((x) => x.t.trigger === i);
  const startTerms = pr.terms.map((t, n) => ({ t, n })).filter((x) => x.t.trigger === null);
  const pct = (n: number) => `${n}%`;

  return (
    <article className="pd">
      {preview ? <p className="pd-prev">{c.preview}</p> : null}

      <header className="pd-cover">
        <div className="pd-top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Iqbalabs" height={30} style={{ height: 30, width: "auto" }} className="pd-logo" />
          <span className="num">
            {c.kind} {pr.number}
            {pr.version > 1 ? ` · v${pr.version}` : ""}
          </span>
        </div>
        <h1>{pr.title}</h1>
        <dl>
          <div>
            <dt>{c.forL}</dt>
            <dd>{client.org ? `${client.name}, ${client.org}` : client.name}</dd>
          </div>
          <div>
            <dt>{c.byL}</dt>
            <dd>Rheva, Iqbalabs</dd>
          </div>
          <div>
            <dt>{date(pr.sentAt, lang)}</dt>
            <dd>
              {c.valid} {date(pr.validUntil, lang)}
            </dd>
          </div>
        </dl>
      </header>

      <nav className="pd-toc" aria-label={c.toc}>
        <h2>{c.toc}</h2>
        <ol>
          {c.secs.map((s, i) => (
            <li key={s}>
              <a href={`#bagian-${i + 1}`}>{s}</a>
            </li>
          ))}
        </ol>
      </nav>

      <section id="bagian-1">
        <h2>
          <span>1</span>
          {c.secs[0]}
        </h2>
        <p className="lead">{c.hi(first)}</p>
        <p>{pr.summary}</p>
        {pr.note ? (
          <div className="pd-note">
            <h3>{c.note}</h3>
            <p>{pr.note}</p>
          </div>
        ) : null}
      </section>

      <section id="bagian-2">
        <h2>
          <span>2</span>
          {c.secs[1]}
        </h2>
        <h3>{c.deliver}</h3>
        <ul className="pd-items">
          {pr.items.map((it, i) => (
            <li key={i}>
              <b>{it.title}</b>
              {it.detail ? <span>{it.detail}</span> : null}
            </li>
          ))}
        </ul>
        {pr.outOfScope.length ? (
          <>
            <h3>{c.out}</h3>
            <p className="mut">{c.outLead}</p>
            <ul className="pd-plain">
              {pr.outOfScope.map((o, i) => (
                <li key={i}>{o}</li>
              ))}
            </ul>
          </>
        ) : null}
      </section>

      <section id="bagian-3">
        <h2>
          <span>3</span>
          {c.secs[2]}
        </h2>
        {pr.weeks ? <p>{c.sched(pr.weeks)}</p> : null}
        <ol className="pd-ms">
          {pr.milestones.map((m, i) => (
            <li key={i}>
              <b>{m}</b>
              {i === 0 && startTerms.map((x) => <small key={x.n}>{c.billedStart(x.n + 1)}</small>)}
              {termAt(i).map((x) => (
                <small key={x.n}>{c.billed(x.n + 1)}</small>
              ))}
            </li>
          ))}
        </ol>
      </section>

      <section id="bagian-4">
        <h2>
          <span>4</span>
          {c.secs[3]}
        </h2>
        <table className="pd-tab num">
          <thead>
            <tr>
              <th>{c.thW}</th>
              <th className="r">{c.thC}</th>
            </tr>
          </thead>
          <tbody>
            {pr.items.map((it, i) => (
              <tr key={i}>
                <td>{it.title}</td>
                <td className="r">{rp(it.price, lang)}</td>
              </tr>
            ))}
            <tr className="sub">
              <td>{c.sub}</td>
              <td className="r">{rp(pr.subtotal, lang)}</td>
            </tr>
            <tr className="sub">
              <td>{c.ppn(pr.ppnPct)}</td>
              <td className="r">{rp(pr.ppn, lang)}</td>
            </tr>
            <tr className="tot">
              <td>{c.tot}</td>
              <td className="r">{rp(pr.total, lang)}</td>
            </tr>
          </tbody>
        </table>
        <h3>{c.pay}</h3>
        <p className="mut">{c.payLead}</p>
        <table className="pd-tab num">
          <tbody>
            {pr.terms.map((t, i) => (
              <tr key={i}>
                <td>{t.label}</td>
                <td className="r">{pct(t.pct)}</td>
                <td className="r">{rp(t.amount, lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section id="bagian-5">
        <h2>
          <span>5</span>
          {c.secs[4]}
        </h2>
        <dl className="pd-cl">
          {clauses.map((k, i) => (
            <div key={i}>
              <dt>
                <span className="num">5.{i + 1}</span> {k.title}
              </dt>
              <dd>{k.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="bagian-6" className="pd-ap">
        <h2>
          <span>6</span>
          {c.secs[5]}
        </h2>
        {approval ? <p className="pd-ok">{c.approvedBy(approval.name, date(approval.at, lang))}</p> : null}
        {!approval ? <div className="pd-noprint">{children}</div> : null}
        <div className="pd-sign" aria-hidden={Boolean(approval)}>
          <div>
            <i />
            <span>{c.signClient}</span>
            <small>{who}</small>
          </div>
          <div>
            <i />
            <span>{c.signMe}</span>
            <small>
              {c.signDate}: {date(pr.sentAt, lang)}
            </small>
          </div>
        </div>
      </section>
    </article>
  );
}
