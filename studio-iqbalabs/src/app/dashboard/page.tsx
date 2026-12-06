import Link from "next/link";
import { getStore } from "@/lib/store";
import { BOARD_COLS, DECISION_META, STAGE_LABEL, clientName, decisions, loggedHours, estHours, progress, projectValue } from "@/lib/flow";
import { hoursThisWeek } from "@/lib/analytics";
import { dayMonth, jt, num, rp, todayLong, when } from "@/lib/format";
import type { Project, Settings } from "@/lib/types";
import { Ring } from "@/components/dash/svg";
import SampleButtons from "@/components/dash/SampleButtons";
import TodoBox from "@/components/dash/TodoBox";
import { ProgressCard } from "@/components/dash/AgentUi";
import { savedRun } from "@/lib/runs";
import type { ProgressWatch } from "@/lib/agents";
import { requireFounder } from "@/lib/auth";

export default async function KerjaPage() {
  await requireFounder();
  const store = getStore();
  const [projects, s, activity] = await Promise.all([store.listProjects(), store.getSettings(), store.listActivity(60)]);
  const dec = decisions(projects, s);
  const running = projects.filter((p) => p.stage === "berjalan").length;
  const span = { 1: "s12", 2: "s6", 3: "s4" }[Math.min(dec.length, 4)] ?? "s3";
  const shown = dec.slice(0, 8);
  const week = hoursThisWeek(projects);
  const decIds = new Set(dec.map((d) => d.projectId));

  return (
    <>
      <div className="hd">
        <div>
          <h1>Dashboard kerja</h1>
          <p>
            {cap(todayLong())}. {dec.length ? `${dec.length} hal menunggu keputusanmu` : "Tidak ada yang menunggu keputusanmu"}, {running} project berjalan.
          </p>
        </div>
        <div className="acts">
          <Link className="btn sec" href="/" target="_blank">
            Buka landing page
          </Link>
        </div>
      </div>

      {projects.length === 0 ? <Empty mode={store.mode} /> : null}

      <div className="bn">
        {shown.map((d, i) => {
          const m = DECISION_META[d.kind];
          return (
            <Link key={i} className={`dc ${span}`} href={d.paymentId ? `/dashboard/p/${d.projectId}?catat=${d.paymentId}#pembayaran` : `/dashboard/p/${d.projectId}`}>
              <div className="top2">
                <i className={`ic ${m.tone}`}>{m.icon}</i>
                {d.amount ? <span className="amt">{rp(d.amount)}</span> : null}
              </div>
              <span className="dk">
                {m.label} · {d.client}
              </span>
              <p>
                <b>{d.title}.</b> {d.text}
              </p>
              <span className="go">{d.cta}</span>
            </Link>
          );
        })}
        {projects.length > 0 && dec.length === 0 ? (
          <div className="t s12">
            <b>Semua sudah beres.</b> <span className="mut">Request baru dan jawaban client akan muncul di sini.</span>
          </div>
        ) : null}

        {projects.length > 0 ? (
          <div className="t s12">
            <ProgressCard
              saved={savedRun<ProgressWatch>(s.ai.runs, "progres")}
              active={projects.some((p) => p.stage === "berjalan" || p.stage === "disetujui")}
              titles={Object.fromEntries(projects.map((p) => [p.id, { title: p.title, href: `/dashboard/p/${p.id}` }]))}
            />
          </div>
        ) : null}

        <div className="t s12">
          <h2>
            Pengingat <span>{s.todos.filter((x) => !x.done).length} tertunda</span>
          </h2>
          <TodoBox todos={s.todos} projects={projects.filter((p) => !p.sample).map((p) => ({ id: p.id, title: p.title }))} />
        </div>

        {projects.length > 0 ? (
          <div className="t s12">
            <h2>
              Papan kerja <span>klik kartu untuk membuka</span>
            </h2>
            <div className="board" aria-label="Alur project">
              {BOARD_COLS.map((c) => {
                const items = projects.filter((p) => c.stages.includes(p.stage));
                return (
                  <section className="col" key={c.title}>
                    <div className="colh">
                      <h3>
                        <i style={{ background: c.color }} />
                        {c.title}
                      </h3>
                      <span>{items.length}</span>
                    </div>
                    {items.length ? items.slice(0, 12).map((p) => <Card key={p.id} p={p} s={s} mine={decIds.has(p.id)} />) : <p className="colempty">Kosong</p>}
                    {items.length > 12 ? (
                      <Link className="lnk" href={c.stages.includes("selesai") || c.stages.includes("berjalan") ? "/dashboard/project" : "/dashboard/request"}>
                        {items.length - 12} lainnya
                      </Link>
                    ) : null}
                  </section>
                );
              })}
            </div>
          </div>
        ) : null}

        {projects.length > 0 ? (
          <>
            <div className="t s4 agenda">
              <h2>Yang akan datang</h2>
              <Agenda projects={projects} />
            </div>
            <div className="t s4">
              <h2>
                Jam kerja minggu ini <span>kapasitas {s.weeklyCapacity} jam</span>
              </h2>
              <div className="ringw">
                <Ring p={week.total / s.weeklyCapacity} />
                <div>
                  <span className="v">{num(week.total, 1)} jam</span>
                  <span className="sub">{week.total >= s.weeklyCapacity ? "Kapasitas minggu ini sudah penuh" : `Sisa ${num(s.weeklyCapacity - week.total, 1)} jam`}</span>
                </div>
              </div>
              <ul className="plist">
                {week.byProject.length ? (
                  week.byProject.map((x) => (
                    <li key={x.id}>
                      <Link href={`/dashboard/p/${x.id}`}>{x.title}</Link>
                      <b>{num(x.hours, 1)} jam</b>
                    </li>
                  ))
                ) : (
                  <li className="mut">Belum ada jam yang dicatat minggu ini. Catat dari halaman project.</li>
                )}
              </ul>
            </div>
            <div className="t s4 feed">
              <h2>
                Aktivitas <Link href="/dashboard/staf-ai">semua</Link>
              </h2>
              <ul>
                {activity.slice(0, 7).map((a) => (
                  <li key={a.id}>
                    <time>{when(a.at)}</time>
                    <div>
                      <span className={`who ${a.actor === "ai" ? "ai" : a.actor === "rheva" ? "you" : ""}`}>{a.actor === "ai" ? "AI" : a.actor === "rheva" ? "Kamu" : a.actor === "client" ? "Client" : "Sistem"}</span>{" "}
                      {a.projectId ? <Link href={`/dashboard/p/${a.projectId}`}>{a.text}</Link> : a.text}
                      {a.hold ? <span className="hold">{a.hold}</span> : null}
                    </div>
                  </li>
                ))}
                {!activity.length ? <li className="mut">Belum ada aktivitas.</li> : null}
              </ul>
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}

function cap(s: string) {
  return s[0].toUpperCase() + s.slice(1);
}

function Card({ p, s, mine }: { p: Project; s: Settings; mine: boolean }) {
  const value = projectValue(p, s);
  const waitingClient = p.stage === "proposal" || p.stage === "tanya";
  const ai = p.stage === "masuk" || p.changes.some((c) => c.status === "baru");
  const pr = progress(p);
  return (
    <Link className="tk" href={`/dashboard/p/${p.id}`}>
      <span className="cl">{clientName(p)}</span>
      <b>{p.title}</b>
      {p.stage === "berjalan" ? (
        <>
          <div className="prog">
            <i style={{ width: `${Math.round(pr * 100)}%` }} />
          </div>
          <span className="xs mut">
            {p.milestones.find((m) => m.status === "jalan")?.title ?? "Semua tahap selesai"} · {num(loggedHours(p), 1)}/{estHours(p)} jam
          </span>
        </>
      ) : null}
      <div className="meta">
        <span className="val">{value ? jt(value) : STAGE_LABEL[p.stage]}</span>
        <span className="own">
          {mine ? (
            <>
              <i className="rh">R</i>Kamu
            </>
          ) : ai ? (
            <>
              <i className="ai">AI</i>AI
            </>
          ) : waitingClient ? (
            "Client"
          ) : (
            ""
          )}
        </span>
      </div>
      {p.sample ? <span className="smp">contoh</span> : null}
    </Link>
  );
}

function Agenda({ projects }: { projects: Project[] }) {
  const now = Date.now();
  const items: { at: string; title: string; text: string; id: string }[] = [];
  for (const p of projects) {
    if (p.stage === "proposal" && p.proposal) {
      const d = new Date(p.proposal.validUntil).getTime();
      if (d - now < 10 * 86400000)
        items.push({ at: p.proposal.validUntil, id: p.id, title: `Proposal ${clientName(p)} ${d < now ? "sudah lewat masa berlaku" : "habis masa berlaku"}`, text: d < now ? "Kirim ulang atau tutup request ini." : "Kalau perlu, kirim ulang dengan tanggal baru." });
    }
    for (const x of p.payments)
      if (x.status === "ditagih" && !x.clientMarkedAt && x.invoicedAt && now - new Date(x.invoicedAt).getTime() > 7 * 86400000)
        items.push({ at: x.invoicedAt, id: p.id, title: `${x.label.split(",")[0]} ${clientName(p)} belum dibayar`, text: `Ditagih ${dayMonth(x.invoicedAt)}, ${rp(x.amount)}.` });
    if (p.stage === "berjalan") {
      const m = p.milestones.find((x) => x.status === "jalan");
      if (m) items.push({ at: new Date(now + 86400000 * 3).toISOString(), id: p.id, title: `${m.title}`, text: `${clientName(p)}. Tahap yang sedang dikerjakan.` });
    }
  }
  items.sort((a, b) => a.at.localeCompare(b.at));
  if (!items.length) return <p className="mut sm">Tidak ada tenggat dalam waktu dekat.</p>;
  return (
    <ul>
      {items.slice(0, 5).map((it, i) => {
        const d = new Date(it.at);
        return (
          <li key={i}>
            <div className="dt">
              <b>{d.toLocaleDateString("id-ID", { day: "numeric", timeZone: "Asia/Jakarta" })}</b>
              <span>{d.toLocaleDateString("id-ID", { month: "short", timeZone: "Asia/Jakarta" })}</span>
            </div>
            <div>
              <Link href={`/dashboard/p/${it.id}`}>
                <b>{it.title}</b>
              </Link>
              <p className="sm mut">{it.text}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Empty({ mode }: { mode: string }) {
  return (
    <div className="bn" style={{ marginBottom: 14 }}>
      <div className="t s12 empty">
        <h2>Belum ada request</h2>
        <p>
          Begitu ada client yang mengisi form di landing page, request-nya muncul di sini. AI langsung membacanya, memperkirakan jam kerja, dan menyiapkan draf proposal untuk kamu cek.
        </p>
        <div className="acts" style={{ marginTop: 14 }}>
          <Link className="btn" href="/#mulai" target="_blank">
            Coba isi form sebagai client
          </Link>
          {mode === "lokal" ? <SampleButtons has={false} /> : null}
        </div>
      </div>
    </div>
  );
}
