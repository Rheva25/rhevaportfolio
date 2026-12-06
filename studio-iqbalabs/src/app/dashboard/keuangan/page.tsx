import Link from "next/link";
import { getStore } from "@/lib/store";
import { clientName, dueToInvoice, expensesTotal, isOverdue, netReceived, overdueDays } from "@/lib/flow";
import { revenueByMonth, summary } from "@/lib/analytics";
import { dateShort, jt, rp } from "@/lib/format";
import ColChart from "@/components/dash/ColChart";
import { FinanceCard, ReminderButton } from "@/components/dash/AgentUi";
import { savedRun } from "@/lib/runs";
import type { FinanceReview } from "@/lib/agents";
import { requireFounder } from "@/lib/auth";

export const metadata = { title: "Keuangan" };

export default async function Keuangan() {
  await requireFounder();
  const store = getStore();
  const [projects, s, customInvoices] = await Promise.all([store.listProjects(), store.getSettings(), store.listCustomInvoices()]);
  const sm = summary(projects, s);
  const rev = revenueByMonth(projects, 12);
  const rows = projects
    .filter((p) => p.payments.length)
    .flatMap((p) => p.payments.map((x) => ({ p, x, due: dueToInvoice(p).some((d) => d.id === x.id) })))
    .sort((a, b) => {
      const rank = (r: typeof a) => (r.x.status === "ditagih" ? (r.x.clientMarkedAt ? 0 : 1) : r.due ? 2 : r.x.status === "belum" ? 3 : 4);
      return rank(a) - rank(b) || (b.x.paidAt ?? b.x.invoicedAt ?? "").localeCompare(a.x.paidAt ?? a.x.invoicedAt ?? "");
    });
  const net = projects.reduce((a, p) => a + netReceived(p, s.ppnPct), 0);
  const spent = projects.reduce((a, p) => a + expensesTotal(p), 0);
  const overdue = rows.filter((r) => isOverdue(r.x));
  const contracts = projects.filter((p) => p.approval).reduce((a, p) => a + p.payments.reduce((x, y) => x + y.amount, 0), 0);
  return (
    <>
      <div className="hd">
        <div>
          <h1>Keuangan</h1>
          <p>Pembayaran dicatat manual setelah kamu cek mutasi rekening. Aplikasi tidak memindahkan uang.</p>
        </div>
        <div className="acts">
          <Link className="btn" href="/dashboard/invoice/baru">
            + Buat Custom Invoice
          </Link>
          <a className="btn sec" href="/dashboard/ekspor/tagihan">
            Ekspor tagihan (CSV)
          </a>
          <a className="btn sec" href="/dashboard/ekspor/pengeluaran">
            Ekspor pengeluaran (CSV)
          </a>
        </div>
      </div>
      <div className="bn">
        <div className="t s3">
          <span className="l">Nilai kontrak</span>
          <span className="v">{jt(contracts)}</span>
          <span className="sub">Semua project yang disetujui, termasuk PPN</span>
        </div>
        <div className="t s3">
          <span className="l">Diterima tahun ini</span>
          <span className="v">{jt(sm.paidYear)}</span>
          <span className="sub">Bulan ini {jt(sm.paidThisMonth)}</span>
        </div>
        <div className="t s3">
          <span className="l">Ditagih, belum dibayar</span>
          <span className="v">{jt(sm.receivable)}</span>
          <span className="sub">{rows.filter((r) => r.x.status === "ditagih").length} tagihan terbuka</span>
        </div>
        <div className="t s3">
          <span className="l">Belum ditagih</span>
          <span className="v">{jt(sm.unbilled)}</span>
          <span className="sub">{rows.filter((r) => r.due).length} termin sudah bisa ditagih</span>
        </div>
        <div className="t s4">
          <span className="l">Pendapatan bersih</span>
          <span className="v">{jt(net)}</span>
          <span className="sub">Uang masuk tanpa PPN</span>
        </div>
        <div className="t s4">
          <span className="l">Pengeluaran project</span>
          <span className="v">{jt(spent)}</span>
          <span className="sub">Dicatat di tiap project</span>
        </div>
        <div className="t s4">
          <span className="l">Margin</span>
          <span className="v">{jt(net - spent)}</span>
          <span className="sub">{net > 0 ? `${Math.round(((net - spent) / net) * 100)}% dari pendapatan bersih` : "Belum ada uang masuk"}</span>
        </div>
        {overdue.length ? (
          <div className="t s12">
            <h2>Lewat jatuh tempo</h2>
            <p className="sm">
              {overdue.map((r) => `${r.x.invoiceNo ?? r.x.label.split(",")[0]} ${clientName(r.p)} (${overdueDays(r.x)} hari)`).join(", ")}
            </p>
          </div>
        ) : null}
        <div className="t s12">
          <FinanceCard saved={savedRun<FinanceReview>(s.ai.runs, "keuangan")} />
        </div>
        <div className="t s12">
          <h2>
            Uang masuk per bulan <span>12 bulan terakhir</span>
          </h2>
          <ColChart label="Uang masuk per bulan" unit="jt" labels={rev.map((r) => r.label)} series={[{ name: "Diterima", color: "#0085FF", data: rev.map((r) => r.value) }]} target={s.monthlyTarget || undefined} targetLabel={`Target ${jt(s.monthlyTarget)}`} height={200} />
        </div>
        <div className="t s12">
          <h2>
            Semua termin <span>yang perlu tindakan di atas</span>
          </h2>
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Termin</th>
                  <th className="r">Jumlah</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ p, x, due }) => (
                  <tr key={x.id}>
                    <td>
                      <Link href={`/dashboard/p/${p.id}`}>
                        <b>{clientName(p)}</b>
                      </Link>
                      <small>{p.title}</small>
                    </td>
                    <td>
                      {x.label}
                      {x.invoiceNo ? <small>{x.invoiceNo}{x.dueAt && x.status === "ditagih" ? ` · jatuh tempo ${dateShort(x.dueAt)}` : ""}</small> : null}
                    </td>
                    <td className="r">{rp(x.paidAmount ?? x.amount)}</td>
                    <td>
                      {x.status === "lunas" ? (
                        <span className="pill p-ok">Lunas {dateShort(x.paidAt)}</span>
                      ) : x.status === "ditagih" ? (
                        <>
                          <span className={`pill ${x.clientMarkedAt ? "p-blue" : isOverdue(x) ? "p-bad" : "p-warn"}`}>
                            {x.clientMarkedAt ? "Client sudah transfer, cek" : isOverdue(x) ? `Telat ${overdueDays(x)} hari` : `Ditagih ${dateShort(x.invoicedAt)}`}
                          </span>
                          {!x.clientMarkedAt ? (
                            <div style={{ marginTop: 6 }}>
                              <ReminderButton id={p.id} paymentId={x.id} email={p.client.email} name={clientName(p)} />
                            </div>
                          ) : null}
                        </>
                      ) : due ? (
                        <span className="pill p-warn">Siap ditagih</span>
                      ) : (
                        <span className="pill">Belum waktunya</span>
                      )}
                    </td>
                  </tr>
                ))}
                {!rows.length ? (
                  <tr>
                    <td colSpan={4} className="mut">
                      Belum ada termin. Termin dibuat otomatis saat client menyetujui proposal.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
        <div className="t s12">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 8 }}>
            <h2 style={{ margin: 0 }}>
              Invoice Custom <span>Transaksi mandiri / pra-Studio</span>
            </h2>
            <Link href="/dashboard/invoice/baru" className="btn sec sm">
              + Buat baru
            </Link>
          </div>
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Nomor &amp; Client</th>
                  <th>Pekerjaan</th>
                  <th className="r">Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {customInvoices.map((inv) => (
                  <tr key={inv.id}>
                    <td>
                      <Link href={`/dashboard/invoice/${inv.id}`}>
                        <b>{inv.number}</b>
                      </Link>
                      <small>{inv.clientOrg ? `${inv.clientName} (${inv.clientOrg})` : inv.clientName}</small>
                    </td>
                    <td>
                      {inv.title}
                      <small>Terbit {dateShort(inv.issuedAt)}</small>
                    </td>
                    <td className="r">{rp(inv.total)}</td>
                    <td>
                      {inv.status === "lunas" ? (
                        <span className="pill p-ok">Lunas {dateShort(inv.paidAt || inv.issuedAt)}</span>
                      ) : (
                        <span className="pill p-warn">Menunggu bayar</span>
                      )}
                    </td>
                  </tr>
                ))}
                {!customInvoices.length ? (
                  <tr>
                    <td colSpan={4} className="mut">
                      Belum ada custom invoice. Gunakan untuk client yang sudah bertransaksi sebelum Studio dibangun.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
