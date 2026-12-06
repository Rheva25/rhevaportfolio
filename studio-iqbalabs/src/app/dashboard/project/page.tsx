import Link from "next/link";
import { getStore } from "@/lib/store";
import { STAGE_LABEL, STAGE_TONE, clientName, dueToInvoice, estHours, loggedHours, paidTotal, progress, projectValue } from "@/lib/flow";
import { dateShort, num, rp } from "@/lib/format";
import { requireFounder } from "@/lib/auth";

export const metadata = { title: "Project" };

export default async function ProjectPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireFounder();
  const { tab = "jalan" } = await searchParams;
  const store = getStore();
  const [projects, s] = await Promise.all([store.listProjects(), store.getSettings()]);
  const rows = projects.filter((p) => (tab === "selesai" ? p.stage === "selesai" : p.stage === "berjalan" || p.stage === "disetujui"));
  return (
    <>
      <div className="hd">
        <div>
          <h1>Project</h1>
          <p>Project yang sudah disetujui client. Klik untuk mencatat jam, menyelesaikan tahap, dan menagih.</p>
        </div>
        <div className="acts">
          <a className="btn sec" href="/dashboard/ekspor/project">
            Ekspor (CSV)
          </a>
        </div>
        <nav className="seg" aria-label="Saring">
          <Link href="/dashboard/project?tab=jalan" aria-current={tab !== "selesai" ? "page" : undefined}>
            Berjalan
          </Link>
          <Link href="/dashboard/project?tab=selesai" aria-current={tab === "selesai" ? "page" : undefined}>
            Selesai
          </Link>
        </nav>
      </div>
      <div className="bn">
        {rows.map((p) => {
          const v = projectValue(p, s);
          const paid = paidTotal(p);
          const cur = p.milestones.find((m) => m.status === "jalan");
          const due = dueToInvoice(p).length;
          return (
            <Link key={p.id} href={`/dashboard/p/${p.id}`} className="t s4 pcard">
              <span className="cl">{clientName(p)}</span>
              <h2>
                {p.title}
                <span className={`pill ${STAGE_TONE[p.stage] ? `p-${STAGE_TONE[p.stage]}` : ""}`}>{STAGE_LABEL[p.stage]}</span>
              </h2>
              <div className="prog">
                <i style={{ width: `${Math.round(progress(p) * 100)}%` }} />
              </div>
              <p className="sm">
                {p.stage === "selesai" ? `Selesai ${dateShort(p.finishedAt)}` : cur ? `Sedang: ${cur.title}` : p.stage === "disetujui" ? "Belum dimulai" : "Semua tahap selesai"}
              </p>
              <dl className="kv3">
                <div>
                  <dt>Nilai</dt>
                  <dd>{rp(v)}</dd>
                </div>
                <div>
                  <dt>Diterima</dt>
                  <dd>{Math.round((paid / Math.max(1, v)) * 100)}%</dd>
                </div>
                <div>
                  <dt>Jam</dt>
                  <dd>
                    {num(loggedHours(p), 1)}/{estHours(p)}
                  </dd>
                </div>
              </dl>
              {due ? <span className="pill p-warn">{due} termin siap ditagih</span> : null}
              {p.changes.some((c) => c.status === "dihitung") ? <span className="pill p-blue">Perubahan perlu dicek</span> : null}
            </Link>
          );
        })}
        {!rows.length ? (
          <div className="t s12 empty">
            <p className="mut">{tab === "selesai" ? "Belum ada project yang selesai." : "Belum ada project berjalan. Project muncul di sini setelah client menyetujui proposal."}</p>
          </div>
        ) : null}
      </div>
    </>
  );
}
