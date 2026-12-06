import type { CustomInvoice, Settings } from "@/lib/types";
import { rp } from "@/lib/format";
import { terbilang } from "@/lib/terbilang";
import { makeCustomInvoiceTte } from "@/lib/tte";
import { Round, Sign } from "./parts";

const fmtDate = (d: string | undefined, lang: "id" | "en") => {
  if (!d) return "-";
  return new Date(d.length === 10 ? d + "T12:00:00+07:00" : d).toLocaleDateString(lang === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
};

export default function CustomInvoiceSheet({ inv, s, baseUrl }: { inv: CustomInvoice; s: Settings; baseUrl?: string }) {
  const b = s.business;
  const me = b.name || "Iqbalabs";
  const en = inv.lang === "en";
  const lunas = inv.status === "lunas";
  const org = inv.clientOrg || inv.clientName;
  const money = (n: number) => (en ? `IDR ${Math.round(n).toLocaleString("en-US")}` : rp(n));
  const tteDate = fmtDate(inv.paidAt || inv.issuedAt, inv.lang);
  const tte = makeCustomInvoiceTte(baseUrl || process.env.APP_URL || "https://studio.iqbalabs.id", { invoiceId: inv.id, date: tteDate });

  return (
    <article className="dk dk-invoice" aria-label="Invoice">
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

      <div className="inv4">
        <div className="no">INVOICE · {inv.number}</div>
        <div className="cards">
          <div className="big">
            <small>{lunas ? (en ? "Total paid" : "Total dibayar") : en ? "Total due" : "Total yang harus dibayar"}</small>
            <b>{money(inv.total)}</b>
            {lunas ? <Round text={en ? "PAID" : "LUNAS"} day={fmtDate(inv.paidAt || inv.issuedAt, inv.lang)} /> : null}
          </div>
          <div>
            <small>{lunas ? (en ? "Paid on" : "Dibayar pada") : en ? "Due date" : "Jatuh tempo"}</small>
            <b>{lunas ? fmtDate(inv.paidAt || inv.issuedAt, inv.lang) : fmtDate(inv.dueAt, inv.lang)}</b>
            {en ? `Issued ${fmtDate(inv.issuedAt, "en")}` : `Terbit ${fmtDate(inv.issuedAt, "id")}`}
          </div>
        </div>

        <div className="cards two">
          <div>
            <small>{en ? "Bill to" : "Kepada"}</small>
            <b>{org}</b>
            {inv.clientOrg && inv.clientName && inv.clientName.toLowerCase() !== inv.clientOrg.toLowerCase() ? (
              <>
                {inv.clientName}
              </>
            ) : null}
            {inv.clientAddress ? (
              <>
                <br />
                {inv.clientAddress}
              </>
            ) : null}
            {inv.clientNpwp ? (
              <>
                <br />
                NPWP {inv.clientNpwp}
              </>
            ) : null}
          </div>
          <div>
            <small>{en ? "Bank transfer to" : "Transfer ke"}</small>
            <b>{s.bank.account ? `${s.bank.name} ${s.bank.account}` : en ? "(bank account not set)" : "(rekening belum diatur)"}</b>
            {s.bank.holder ? `${en ? "in the name of" : "a.n."} ${s.bank.holder}` : en ? "Set in Settings" : "Isi di Pengaturan"}
          </div>
        </div>

        <table className="dk-tb">
          <thead>
            <tr>
              <th>{en ? "Description" : "Rincian"}</th>
              <th className="r">{en ? "Amount (IDR)" : "Jumlah"}</th>
            </tr>
          </thead>
          <tbody>
            {inv.items.map((it, idx) => (
              <tr key={idx}>
                <td>
                  {it.title}
                  {it.detail ? <small>{it.detail}</small> : null}
                </td>
                <td className="r">{money(it.amount)}</td>
              </tr>
            ))}
            {inv.ppnPct > 0 ? (
              <>
                <tr className="dk-sub">
                  <td>Subtotal</td>
                  <td className="r">{money(inv.subtotal)}</td>
                </tr>
                <tr className="dk-sub">
                  <td>{en ? `VAT ${inv.ppnPct}%` : `PPN ${inv.ppnPct}%`}</td>
                  <td className="r">{money(inv.ppn)}</td>
                </tr>
              </>
            ) : null}
            <tr className="dk-tot">
              <td>Total</td>
              <td className="r">{money(inv.total)}</td>
            </tr>
          </tbody>
        </table>

        {!en ? (
          <p className="terb">
            Terbilang: <i>{terbilang(inv.total)}</i>
          </p>
        ) : null}

        {inv.note ? <p className="payb">{inv.note}</p> : null}

        <div className="sigs one">
          <Sign who={en ? "Sincerely," : "Hormat kami,"} title={me} name="Rheva Iqbal" tte={tte} lang={inv.lang} />
        </div>
      </div>
    </article>
  );
}
