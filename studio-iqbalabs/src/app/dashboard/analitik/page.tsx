import Link from "next/link";
import { getStore } from "@/lib/store";
import { aiStats, byCategory, funnel, revenueByMonth, runningRows, summary, workload } from "@/lib/analytics";
import { clientName } from "@/lib/flow";
import { jt, num, rp } from "@/lib/format";
import ColChart from "@/components/dash/ColChart";
import { Legend, Ring, Spark } from "@/components/dash/svg";
import { requireFounder } from "@/lib/auth";

export const metadata = { title: "Analitik" };

const PALETTE = ["#0085FF", "#0E9F8E", "#7C5CDB", "#C2417B", "#8A6D00"];

export default async function Analitik() {
  await requireFounder();
  const store = getStore();
  const [projects, s, activity, outbox] = await Promise.all([store.listProjects(), store.getSettings(), store.listActivity(1000), store.listOutbox(1000)]);
  const sm = summary(projects, s);
  const rev = revenueByMonth(projects, 12);
  const best = Math.max(...rev.map((r) => r.value));
  const wl = workload(projects, s, 8);
  const fn = funnel(projects);
  const cats = byCategory(projects, s);
  const catMax = Math.max(1, ...cats.map((c) => c.value));
  const ai = aiStats(activity, outbox, 30);
  const rows = runningRows(projects, s);
  const lastMonth = rev[rev.length - 2]?.value ?? 0;
  const delta = lastMonth ? (sm.paidThisMonth - lastMonth) / lastMonth : 0;
  const activeSeries = wl.series.filter((x) => !x.tentative);
  const tentative = wl.series.filter((x) => x.tentative);

  if (!projects.length)
    return (
      <>
        <div className="hd">
          <div>
            <h1>Analitik</h1>
            <p>Angka di sini dihitung dari request, proposal, dan pembayaran yang tercatat.</p>
          </div>
        </div>
        <div className="t empty">
          <h2>Belum ada data</h2>
          <p>Analitik mulai terisi setelah ada request masuk. <Link href="/dashboard">Kembali ke dashboard kerja</Link>.</p>
        </div>
      </>
    );

  return (
    <>
      <div className="hd">
        <div>
          <h1>Analitik</h1>
          <p>Semua angka dihitung dari data yang tercatat. Uang masuk dihitung saat pembayaran kamu tandai lunas.</p>
        </div>
      </div>
      <div className="bn">
        <div className="t s6 hero">
          <div className="hs">
            <div>
              <span className="l">Uang masuk bulan ini</span>
              <span className="v">{rp(sm.paidThisMonth)}</span>
              <span className="sub">
                {lastMonth ? `${delta >= 0 ? "Naik" : "Turun"} ${Math.abs(Math.round(delta * 100))}% dari bulan lalu (${jt(lastMonth)}). ` : ""}
                Tahun ini {jt(sm.paidYear)}.
              </span>
            </div>
          </div>
          {s.monthlyTarget ? (
            <>
              <div className="pb2">
                <i style={{ width: `${Math.min(100, (sm.paidThisMonth / s.monthlyTarget) * 100)}%` }} />
              </div>
              <span className="sub">
                {Math.round((sm.paidThisMonth / s.monthlyTarget) * 100)}% dari target {jt(s.monthlyTarget)}
              </span>
            </>
          ) : null}
        </div>
        <div className="t s3">
          <span className="l">Proposal menunggu jawaban</span>
          <span className="v">{jt(sm.pipeline)}</span>
          <span className="sub">{sm.pipelineCount} proposal belum dijawab client</span>
          <Spark vals={rev.map((r) => r.value)} />
        </div>
        <div className="t s3">
          <span className="l">Proposal disetujui</span>
          <div className="ringw">
            <Ring p={sm.winRate} size={64} />
            <div>
              <span className="v" style={{ marginTop: 0 }}>
                {sm.decided ? `${Math.round(sm.winRate * 100)}%` : "–"}
              </span>
              <span className="sub">
                {sm.won} disetujui dari {sm.decided} yang sudah diputuskan
              </span>
            </div>
          </div>
        </div>

        <div className="t s8">
          <h2>
            Uang masuk per bulan <span>12 bulan terakhir</span>
          </h2>
          <ColChart
            label="Uang masuk per bulan"
            unit="jt"
            labels={rev.map((r) => r.label)}
            series={[{ name: "Diterima", color: "#0085FF", colors: rev.map((r) => (r.value === best && best > 0 ? "#0085FF" : "#9FCDFF")), data: rev.map((r) => r.value) }]}
            target={s.monthlyTarget || undefined}
            targetLabel={`Target ${jt(s.monthlyTarget)}`}
          />
        </div>
        <div className="t s4">
          <h2>Uang</h2>
          <ul className="plist">
            <li>
              <span>
                Sudah ditagih, belum dibayar<small>Menunggu transfer dari client</small>
              </span>
              <b>{rp(sm.receivable)}</b>
            </li>
            <li>
              <span>
                Belum ditagih<small>Termin project yang sudah disetujui</small>
              </span>
              <b>{rp(sm.unbilled)}</b>
            </li>
            <li>
              <span>
                Tarif efektif<small>{sm.effCount ? `Dari ${sm.effCount} project selesai, sebelum PPN` : "Muncul setelah ada project selesai"}</small>
              </span>
              <b>{sm.effRate ? rp(sm.effRate) : "–"}</b>
            </li>
            <li>
              <span>
                Jam nyata dibanding estimasi<small>Project selesai</small>
              </span>
              <b>{sm.estVsReal ? `${Math.round(sm.estVsReal * 100)}%` : "–"}</b>
            </li>
          </ul>
          <p className="sm" style={{ marginTop: 10 }}>
            <Link className="lnk" href="/dashboard/keuangan">
              Buka keuangan
            </Link>
          </p>
        </div>

        <div className="t s8">
          <h2>
            Beban kerja 8 minggu ke depan <span>kalau dikerjakan berurutan, {s.weeklyCapacity} jam per minggu</span>
          </h2>
          {wl.series.length ? (
            <>
              <ColChart
                label="Beban kerja per minggu"
                unit="jam"
                stacked
                labels={wl.labels}
                series={[
                  ...activeSeries.map((x, i) => ({ name: x.name, color: PALETTE[i % PALETTE.length], data: x.data })),
                  ...tentative.map((x) => ({ name: `${x.name} (kalau disetujui)`, color: "#E0612B", hatch: true, data: x.data })),
                ]}
                target={s.weeklyCapacity}
                targetLabel={`Kapasitas ${s.weeklyCapacity} jam`}
              />
              <Legend
                items={[
                  ...activeSeries.map((x, i) => ({ name: x.name, color: PALETTE[i % PALETTE.length] })),
                  ...(tentative.length ? [{ name: "Proposal yang belum dijawab", color: "#E0612B", hatch: true }] : []),
                ]}
              />
            </>
          ) : (
            <p className="mut">Belum ada project berjalan.</p>
          )}
        </div>
        <div className="t s4">
          <h2>Antrean kerja</h2>
          <span className="v">{num(wl.weeksBacklog, 1)} minggu</span>
          <span className="sub">
            {num(wl.backlog)} jam tersisa di project yang sudah disetujui. Tambah {num(wl.tentativeHours)} jam kalau semua proposal yang menunggu disetujui.
          </span>
          <ul className="plist">
            {rows.map((r) => (
              <li key={r.p.id}>
                <Link href={`/dashboard/p/${r.p.id}`}>
                  {clientName(r.p)}
                  <small>{r.p.title}</small>
                </Link>
                <b>
                  {num(r.used, 1)}/{r.est} j
                </b>
              </li>
            ))}
          </ul>
        </div>

        <div className="t s4 funnel">
          <h2>
            Dari request sampai selesai <span>12 bulan</span>
          </h2>
          <ul>
            {fn.map((f, i) => (
              <li key={f.label}>
                <div className="fr">
                  <span>{f.label}</span>
                  <b>{f.n}</b>
                </div>
                <div className="fb">
                  <i style={{ width: `${fn[0].n ? (f.n / fn[0].n) * 100 : 0}%` }} />
                </div>
                {i > 0 && fn[i - 1].n ? <div className="cv">{Math.round((f.n / fn[i - 1].n) * 100)}% dari tahap sebelumnya</div> : null}
              </li>
            ))}
          </ul>
        </div>
        <div className="t s4 hbar">
          <h2>
            Nilai kontrak per jenis <span>semua waktu</span>
          </h2>
          <ul>
            {cats.map((c) => (
              <li key={c.label}>
                <span>{c.label}</span>
                <b>{jt(c.value)}</b>
                <div className="t2">
                  <i style={{ width: `${(c.value / catMax) * 100}%` }} />
                </div>
              </li>
            ))}
            {!cats.length ? <li className="mut">Belum ada proposal yang disetujui.</li> : null}
          </ul>
        </div>
        <div className="t s4">
          <h2>
            Staf AI <span>30 hari</span>
          </h2>
          <div className="aist">
            <div>
              <b>{ai.analyses}</b>
              <span>Request dianalisis</span>
            </div>
            <div>
              <b>{ai.emails}</b>
              <span>Email terkirim</span>
            </div>
            <div>
              <b>{ai.drafts}</b>
              <span>Draf kabar ditulis</span>
            </div>
            <div>
              <b>{ai.changes}</b>
              <span>Perubahan dihitung</span>
            </div>
          </div>
          <p className="sm" style={{ marginTop: 10 }}>
            <Link className="lnk" href="/dashboard/staf-ai">
              Lihat log staf AI
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
