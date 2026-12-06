import type { ReactNode } from "react";
import type { Payment, Project, ProposalSnapshot, Settings } from "@/lib/types";
import { DOC_TITLE_EN, docNo, type DocKind } from "@/lib/docs";
import { planOf, progress } from "@/lib/flow";
import { snapshot } from "@/lib/pricing";
import { addDays, rp } from "@/lib/format";
import { Round, Sign } from "./parts";
import { makeProjectTte } from "@/lib/tte";

// English version for clients abroad. Differences from the Indonesian set: no NPWP, no stamp duty,
// VAT shown only when the project actually charges it, payment by international bank transfer,
// and Indonesian law as the governing law.

const day = (d?: string | Date) =>
  d ? new Date(typeof d === "string" && d.length === 10 ? d + "T12:00:00+07:00" : d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }) : "";

function proposalOf(p: Project, s: Settings): ProposalSnapshot | null {
  if (p.proposal) return p.proposal;
  if (!p.pricing) return null;
  const now = new Date().toISOString();
  return snapshot(p.pricing, planOf(p, s), { version: 1, number: p.number, sentAt: now, validUntil: addDays(now, s.proposalValidDays), title: p.title }, "en");
}

export default function DocSheetEn({ p, s, kind, pay, changeId, baseUrl }: { p: Project; s: Settings; kind: DocKind; pay?: Payment; changeId?: string; baseUrl?: string }) {
  const b = s.business;
  const c = p.client;
  const org = c.org || c.name;
  const pr = proposalOf(p, s);
  const vat = pr?.ppnPct ?? s.ppnPct;
  const ci = p.changes.findIndex((x) => x.id === changeId);
  const change = ci >= 0 ? p.changes[ci] : undefined;
  const no = docNo(p, kind, pay, ci >= 0 ? ci : undefined, s.numbering);
  const contract = p.docs?.kontrak;
  const me = b.name || "Iqbalabs";
  const subId = kind === "invoice" || kind === "kuitansi" ? pay?.id : kind === "addendum" ? change?.id : undefined;
  const tteDate = day(pay?.paidAt ?? pay?.invoicedAt ?? p.docs?.[kind]?.date ?? p.createdAt);
  const tte = makeProjectTte(baseUrl || process.env.APP_URL || "https://studio.iqbalabs.id", { projectId: p.id, kind, subId, date: tteDate });
  const R = (n: number) => rp(n, "en");

  const head = (
    <header className="dk-head">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="Iqbalabs.id" width={168} height={54} />
      <div className="kop">
        <b>{me}</b>
        {b.address ? <span>{b.address}</span> : null}
        {b.phone ? <span>{b.phone}</span> : null}
        <span>studio.iqbalabs.id</span>
      </div>
    </header>
  );
  const to = (
    <p className="to">
      {c.signer ? <>{c.signer}<br /></> : c.name !== org ? <>{c.name}<br /></> : null}
      {c.signerTitle ? <>{c.signerTitle}<br /></> : null}
      <b>{org}</b>
      {c.address ? <><br />{c.address}</> : null}
      {c.npwp ? <><br />Tax ID {c.npwp}</> : null}
    </p>
  );
  const parties = (
    <table className="dk-kv">
      <tbody>
        <tr><td>Client</td><td>: <b>{org}</b>, represented by {c.signer || c.name}{c.signerTitle ? `, ${c.signerTitle}` : ""}</td></tr>
        <tr><td>Provider</td><td>: <b>{me}</b>, represented by Rheva Iqbal</td></tr>
      </tbody>
    </table>
  );
  const ref = contract?.no ? `under ${contract.no}${contract.date ? ` dated ${day(contract.date)}` : ""}` : "";
  const taxRows = (sub: number, tax: number, total: number) => (
    <>
      {vat > 0 ? <tr className="dk-sub"><td /><td>Subtotal</td><td className="r">{R(sub)}</td></tr> : null}
      {vat > 0 ? <tr className="dk-sub"><td /><td>VAT {vat}%</td><td className="r">{R(tax)}</td></tr> : null}
      <tr className="dk-tot"><td /><td>Total{vat > 0 ? "" : " (no VAT charged)"}</td><td className="r">{R(total)}</td></tr>
    </>
  );
  const sign2 = (
    <div className="sigs">
      <Sign who="CLIENT" title={org} name={c.signer ?? ""} note={c.signerTitle} />
      <Sign who="PROVIDER" title={me} name="Rheva Iqbal" tte={tte} lang="en" />
    </div>
  );

  let body: ReactNode;
  if (kind === "penawaran") {
    body = (
      <>
        <h2 className="inv">QUOTATION</h2>
        <div className="dk-meta">
          <div><span>Reference</span><b>{no}</b></div>
          <div><span>Date</span><b>{day(pr?.sentAt ?? new Date())}</b></div>
          {pr ? <div><span>Valid until</span><b>{day(pr.validUntil)}</b></div> : null}
        </div>
        <p className="to-l">To</p>
        {to}
        <p>Re: <b>{p.title}</b></p>
        <p>Thank you for considering us. Below is our quotation for the work described.</p>
        {pr ? (
          <table className="dk-tb">
            <thead><tr><th>No</th><th>Scope</th><th className="r">Fee</th></tr></thead>
            <tbody>
              {pr.items.map((i, k) => (
                <tr key={k}><td>{k + 1}</td><td>{i.title}{i.detail ? <small>{i.detail}</small> : null}</td><td className="r">{R(i.price)}</td></tr>
              ))}
              {taxRows(pr.subtotal, pr.ppn, pr.total)}
            </tbody>
          </table>
        ) : <p className="warn">The price has not been prepared yet.</p>}
        {pr ? (
          <>
            <p><b>Payment</b> in {pr.terms.length} instalment{pr.terms.length > 1 ? "s" : ""}: {pr.terms.map((t) => `${t.label.split(",")[0]} ${t.pct}% (${R(t.amount)})`).join("; ")}.</p>
            <p><b>Timeline</b> about {pr.weeks ?? "..."} weeks from kickoff. All amounts are in Indonesian rupiah (IDR).</p>
          </>
        ) : null}
        <div className="sigs one"><Sign who="Sincerely," title={me} name="Rheva Iqbal" tte={tte} lang="en" /></div>
      </>
    );
  } else if (kind === "negosiasi") {
    body = (
      <>
        <h2>MINUTES OF PRICE CLARIFICATION</h2>
        <p className="ctr">No. {no} · {day(p.docs?.negosiasi?.date ?? new Date())}</p>
        <p className="ctr"><b>{p.title}</b></p>
        {parties}
        <p>The parties clarified the quotation {ref} and agree as follows:</p>
        <table className="dk-tb">
          <tbody>
            <tr><td>Original quotation</td><td className="r">{pr ? R(pr.total) : "IDR ..............................."}</td></tr>
            <tr><td>Agreed price</td><td className="r">IDR ...............................</td></tr>
            <tr><td>Timeline</td><td className="r">{pr?.weeks ? `${pr.weeks} weeks` : "..............................."}</td></tr>
          </tbody>
        </table>
        <p><b>Points agreed:</b></p>
        <ol className="lst blank"><li>&nbsp;</li><li>&nbsp;</li><li>&nbsp;</li></ol>
        {sign2}
      </>
    );
  } else if (kind === "laporan") {
    const done = p.milestones.filter((m) => m.status === "selesai").length;
    body = (
      <>
        <h2>PROGRESS REPORT</h2>
        <p className="ctr">No. {no}</p>
        <table className="dk-kv dk-top">
          <tbody>
            <tr><td>Project</td><td>: <b>{p.title}</b></td></tr>
            <tr><td>Client</td><td>: {org}</td></tr>
            {contract?.no ? <tr><td>Agreement</td><td>: {contract.no}</td></tr> : null}
            <tr><td>As of</td><td>: {day(new Date())}</td></tr>
            <tr><td>Progress</td><td>: <b>{Math.round(progress(p) * 100)}%</b> ({done} of {p.milestones.length} milestones done)</td></tr>
          </tbody>
        </table>
        <table className="dk-tb">
          <thead><tr><th>No</th><th>Milestone</th><th>Status</th><th>Done</th></tr></thead>
          <tbody>
            {p.milestones.map((m, k) => (
              <tr key={m.id}><td>{k + 1}</td><td>{m.title}</td><td>{m.status === "selesai" ? "Done" : m.status === "jalan" ? "In progress" : "Not started"}</td><td>{day(m.doneAt)}</td></tr>
            ))}
          </tbody>
        </table>
        {p.updates.length ? (
          <>
            <p><b>Notes</b></p>
            <ul className="lst">{p.updates.slice(0, 5).map((u) => <li key={u.id}><small>{day(u.at)}</small> {u.text}</li>)}</ul>
          </>
        ) : null}
        <div className="sigs one"><Sign who="Prepared by," title={me} name="Rheva Iqbal" tte={tte} lang="en" /></div>
      </>
    );
  } else if (kind === "addendum") {
    const prev = pr?.total ?? 0;
    const extra = change?.amount ?? 0;
    body = (
      <>
        <h2>CHANGE ORDER</h2>
        <p className="ctr">No. {no}</p>
        {parties}
        <p>The parties agree to change the scope of <b>{p.title}</b> {ref} as follows:</p>
        {change ? (
          <table className="dk-tb">
            <tbody>
              <tr><td>Change</td><td>{change.title ?? "Scope change"}</td></tr>
              <tr><td>Description</td><td>{change.text}</td></tr>
              <tr><td>Additional fee{vat > 0 ? " (incl. VAT)" : ""}</td><td className="r">{R(extra)}</td></tr>
              {pr ? <tr><td>Previous contract value</td><td className="r">{R(prev)}</td></tr> : null}
              {pr ? <tr className="dk-tot"><td>New contract value</td><td className="r">{R(prev + extra)}</td></tr> : null}
            </tbody>
          </table>
        ) : <p className="warn">Choose a change request on the Documents page to print this change order.</p>}
        <p>All other terms of the original agreement remain in force.</p>
        {sign2}
      </>
    );
  } else if (kind === "bap" || kind === "bast") {
    const isBast = kind === "bast";
    body = (
      <>
        <h2>{isBast ? "HANDOVER CERTIFICATE" : "ACCEPTANCE INSPECTION REPORT"}</h2>
        <p className="ctr">No. {no} · {day(p.docs?.[kind]?.date ?? new Date())}</p>
        <p className="ctr"><b>{p.title}</b></p>
        {parties}
        <p>
          {isBast
            ? <>The Provider hands over, and the Client accepts, the deliverables of <b>{p.title}</b> {ref}:</>
            : <>The Client has inspected the work for <b>{p.title}</b> {ref}, consisting of:</>}
        </p>
        <ol className="lst">{pr?.items.map((i, k) => <li key={k}>{i.title}</li>)}</ol>
        <p>
          {isBast
            ? "From signing, the deliverables are the Client's responsibility. Defects are handled by the Provider within the warranty period stated in the agreement."
            : "Result: the work has been delivered as agreed, except for the following notes (leave blank if none):"}
        </p>
        {!isBast ? <ol className="lst blank"><li>&nbsp;</li><li>&nbsp;</li></ol> : null}
        {sign2}
      </>
    );
  } else if (kind === "invoice" && pay) {
    const base = pay.amount / (1 + vat / 100);
    const paid = pay.status === "lunas";
    body = (
      <div className="inv4">
        <div className="no">{no}</div>
        <div className="cards">
          <div className="big">
            <small>{paid ? "Total paid" : "Total due"}</small>
            <b>{R(pay.amount)}</b>
            {paid ? <Round text="PAID" day={day(pay.paidAt)} /> : null}
          </div>
          <div><small>Due</small><b>{day(pay.dueAt) || "-"}</b>Issued {day(pay.invoicedAt) || "-"}</div>
        </div>
        <div className="cards two">
          <div><small>Bill to</small><b>{org}</b>{c.signer || c.name}{c.address ? <><br />{c.address}</> : null}</div>
          <div><small>Bank transfer to</small><b>{s.bank.account ? `${s.bank.name} ${s.bank.account}` : "(bank account not set)"}</b>{s.bank.holder ? `in the name of ${s.bank.holder}` : "Set in Settings"}</div>
        </div>
        <table className="dk-tb">
          <thead><tr><th>Description</th><th className="r">Amount (IDR)</th></tr></thead>
          <tbody>
            <tr><td>{p.title}<small>{pay.label}</small></td><td className="r">{R(vat > 0 ? base : pay.amount)}</td></tr>
            {vat > 0 ? <tr><td>VAT {vat}%</td><td className="r">{R(pay.amount - base)}</td></tr> : null}
            <tr className="dk-tot"><td>Total</td><td className="r">{R(pay.amount)}</td></tr>
          </tbody>
        </table>
        <p className="payb">Pay by international bank transfer and quote the invoice number as the reference. Bank and intermediary charges are borne by the payer, so the full amount arrives in IDR. {contract?.no ? `Agreement ${contract.no}.` : `Quotation ${pr?.number ?? p.number}.`}</p>
        <div className="sigs one"><Sign who="Sincerely," title={me} name="Rheva Iqbal" tte={tte} lang="en" /></div>
      </div>
    );
  } else if (kind === "kuitansi" && pay) {
    const amt = pay.paidAmount ?? pay.amount;
    body = (
      <div className="kw">
        <aside className="rib" aria-hidden="true">PAYMENT RECEIPT</aside>
        <h2 className="inv">Payment receipt</h2>
        <p className="ctr">No. {no}</p>
        <dl>
          <dt>Received from</dt><dd>{org}</dd>
          <dt>Amount</dt><dd><b>{R(amt)}</b></dd>
          <dt>For</dt><dd>{p.title}, {pay.label}{pay.invoiceNo ? `, invoice ${pay.invoiceNo}` : ""}</dd>
          <dt>Received on</dt><dd>{day(pay.paidAt ?? new Date())}</dd>
        </dl>
        <div className="dk-foot">
          <Sign who="Issued by," title={me} name="Rheva Iqbal" tte={tte} lang="en" />
          {pay.status === "lunas" ? <Round text="PAID" day={day(pay.paidAt)} /> : null}
        </div>
      </div>
    );
  } else {
    body = <p className="warn">This document needs an instalment or a change request to be chosen.</p>;
  }

  return (
    <article className={`dk dk-${kind}`} aria-label={DOC_TITLE_EN[kind]}>
      {head}
      {body}
    </article>
  );
}
