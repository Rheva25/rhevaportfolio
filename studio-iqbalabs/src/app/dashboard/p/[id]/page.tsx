import { budgetLabel } from "@/lib/budget";
import { docNo } from "@/lib/docs";
import { isProvisional } from "@/lib/numfmt";
import BudgetNote from "@/components/dash/BudgetNote";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { STAGE_LABEL, STAGE_TONE, clientName, effectiveRate, estHours, loggedHours, netReceived, paidTotal, planOf, progress, projectValue } from "@/lib/flow";
import { calc } from "@/lib/pricing";
import { dateShort, num, rp, when } from "@/lib/format";
import { aiConfigured } from "@/lib/ai";
import PriceEditor from "@/components/dash/PriceEditor";
import { AnalyzeNow, AskQuestions, ContinuePricing, Reanalyze, Reject, Reopen } from "@/components/dash/RequestActions";
import NotesBox from "@/components/dash/NotesBox";
import { Changes, Complete, Expenses, Hours, Milestones, Payments, PostUpdate, StartProject } from "@/components/dash/ProjectPanels";
import DocsPanel from "@/components/dash/DocsPanel";
import RevisionsPanel from "@/components/dash/RevisionsPanel";
import CopyLink from "@/components/dash/CopyLink";
import { ConsultCard } from "@/components/dash/AgentUi";
import { savedRun } from "@/lib/runs";
import type { Consult } from "@/lib/agents";
import { requireFounder } from "@/lib/auth";

export default async function ProjectDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ catat?: string }> }) {
  await requireFounder();
  const { id } = await params;
  const { catat } = await searchParams;
  const store = getStore();
  const [p, s, activity] = await Promise.all([store.getProject(id), store.getSettings(), store.listActivity(400)]);
  if (!p) notFound();
  const acts = activity.filter((a) => a.projectId === p.id).slice(0, 6);
  const isProject = ["disetujui", "berjalan", "selesai"].includes(p.stage);
  const value = projectValue(p, s);
  const tone = STAGE_TONE[p.stage];
  const a = p.analysis;
  const clientUrl = `/p/${p.token}`;

  return (
    <>
      <div className="hd">
        <div>
          <p className="crumbs">
            <Link href={isProject ? "/dashboard/project" : "/dashboard/request"}>{isProject ? "Project" : "Request"}</Link> / {p.number}
          </p>
          <h1>{p.title}</h1>
          <p>
            {clientName(p)}
            {p.client.org ? `, ${p.client.name}` : ""} · masuk {dateShort(p.createdAt)} · <span className={`pill ${tone ? `p-${tone}` : ""}`}>{STAGE_LABEL[p.stage]}</span>
            {p.sample ? <span className="smp">contoh</span> : null}
          </p>
        </div>
        <div className="acts">
          <Link className="btn sec" href={`/dashboard/p/${p.id}/rancang`}>
            Ruang rancang
          </Link>
          <CopyLink path={clientUrl} />
          <Link className="btn sec" href={clientUrl} target="_blank">
            Lihat seperti client
          </Link>
        </div>
      </div>

      <div className="bn">
        <div className="s8 colst">
          {/* ---------- Request ---------- */}
          {!isProject ? (
            <>
              {p.stage === "revisi" && p.revisionNote ? (
                <section className="t hl">
                  <h2>
                    Client minta perubahan proposal <span>{when(p.revisionNote.at)}</span>
                  </h2>
                  <blockquote>{p.revisionNote.text}</blockquote>
                  <p className="sm mut" style={{ marginTop: 10 }}>
                    Ubah harga atau pekerjaan di bawah, lalu kirim ulang proposalnya.
                  </p>
                </section>
              ) : null}

              <section className="t">
                <h2>Kebutuhan dari client</h2>
                <blockquote className="brief">{p.brief.what}</blockquote>
                <dl className="kv">
                  {p.brief.deadline ? (
                    <>
                      <dt>Kapan dibutuhkan</dt>
                      <dd>{p.brief.deadline}</dd>
                    </>
                  ) : null}
                  {p.brief.budget ? (
                    <>
                      <dt>Anggaran client</dt>
                      <dd>{budgetLabel(p.brief.budget)}</dd>
                    </>
                  ) : null}
                  <dt>Bahasa</dt>
                  <dd>{p.brief.lang === "en" ? "Inggris" : "Indonesia"}</dd>
                </dl>
                {p.questions.length ? (
                  <>
                    <h3 style={{ marginTop: 16 }}>Pertanyaan dan jawaban</h3>
                    <ol className="qa">
                      {p.questions.map((q) => (
                        <li key={q.id}>
                          <b>{q.text}</b>
                          <p>{q.answer ? q.answer : <span className="mut">Belum dijawab</span>}</p>
                        </li>
                      ))}
                    </ol>
                  </>
                ) : null}
                {p.stage === "tanya" ? (
                  <div className="acts" style={{ marginTop: 12 }}>
                    <Reanalyze id={p.id} label="Analisis ulang dengan jawaban" />
                    <ContinuePricing id={p.id} />
                  </div>
                ) : null}
              </section>

              <section className="t">
                <h2>
                  Analisis AI{" "}
                  <span>
                    {a ? (a.source === "ai" ? `${when(a.at)}` : "contoh, tanpa AI") : p.stage === "masuk" ? "sedang berjalan" : ""}
                  </span>
                </h2>
                {a ? (
                  <div className="ainote">
                    {a.error ? <p className="warnbox">Analisis AI gagal: {a.error}. Yang tampil di bawah adalah analisis contoh.</p> : null}
                    <p>{a.summary}</p>
                    {a.risks.length ? (
                      <>
                        <h3>Yang bisa membuat estimasi meleset</h3>
                        <ul>
                          {a.risks.map((r, i) => (
                            <li key={i}>
                              {r.text}
                              <span className={`lvl ${r.level === "tinggi" ? "h" : r.level === "sedang" ? "m" : ""}`}>{r.level}</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : null}
                    {a.questions.length ? (
                      <>
                        <h3>Pertanyaan yang disarankan</h3>
                        <ul>
                          {a.questions.map((q, i) => (
                            <li key={i}>{q}</li>
                          ))}
                        </ul>
                      </>
                    ) : null}
                    {a.noteForRheva ? <p className="sm" style={{ marginTop: 8 }}>{a.noteForRheva}</p> : null}
                    <div className="acts" style={{ marginTop: 10 }}>
                      <span className="xs mut">
                        {a.category} · {a.items.reduce((x, i) => x + i.hours, 0)} jam menurut AI
                      </span>
                      {p.stage !== "ditolak" ? <Reanalyze id={p.id} /> : null}
                    </div>
                  </div>
                ) : (
                  <div className="acts">
                    <p className="mut">{aiConfigured() ? "AI belum menganalisis request ini." : "Key AI belum diatur (GEMINI_API_KEY atau ANTHROPIC_API_KEY). Analisis akan memakai contoh dari kata kunci."}</p>
                    <AnalyzeNow id={p.id} />
                  </div>
                )}
              </section>

              {p.stage !== "ditolak" ? (
                <section className="t">
                  <ConsultCard id={p.id} saved={savedRun<Consult>(p.agentRuns, "konsultan")} email={p.client.email} />
                </section>
              ) : null}

              {p.pricing && p.stage !== "ditolak" ? (
                <section className="t">
                  <h2>
                    Harga dan proposal <span>{p.proposal ? `versi ${p.proposal.version} terkirim ${when(p.proposal.sentAt)}` : "belum dikirim"}</span>
                  </h2>
                  <PriceEditor id={p.id} initial={p.pricing} plans={s.plans} clientEmail={p.client.email} lang={p.brief.lang} version={p.proposal?.version ?? 0} budget={p.brief.budget} />
                </section>
              ) : null}
            </>
          ) : null}

          {/* ---------- Project ---------- */}
          {isProject ? (
            <>
              {p.stage === "disetujui" ? (
                <section className="t hl">
                  <h2>
                    Proposal disetujui <span>{when(p.approval!.at)}</span>
                  </h2>
                  <p>
                    Disetujui oleh <b>{p.approval!.name}</b>. Total {rp(p.proposal!.total)} dalam {p.payments.length} termin.
                  </p>
                  <StartProject id={p.id} firstAmount={p.payments[0]?.amount ?? 0} email={p.client.email} />
                </section>
              ) : null}

              <section className="t">
                <h2>
                  Tahap pekerjaan <span>{Math.round(progress(p) * 100)}% selesai</span>
                </h2>
                <Milestones id={p.id} milestones={p.milestones} hours={p.hours} aiDrafts={s.ai.draftUpdates} />
                {p.stage === "berjalan" ? (
                  <div className="acts" style={{ marginTop: 14 }}>
                    <Complete id={p.id} />
                  </div>
                ) : null}
              </section>

              <section className="t" id="pembayaran">
                <h2>
                  Pembayaran <span>{rp(paidTotal(p))} dari {rp(value)} diterima</span>
                </h2>
                <Payments id={p.id} payments={p.payments} milestones={p.milestones} email={p.client.email} hasBank={Boolean(s.bank.account)} openFor={catat} />
              </section>

              <section className="t">
                <h2>
                  Permintaan perubahan <span>{p.changes.filter((c) => c.status === "disetujui").length} disetujui</span>
                </h2>
                <Changes id={p.id} changes={p.changes} rate={p.pricing?.rate ?? s.rate} contingencyPct={p.pricing?.contingencyPct ?? s.contingencyPct} ppnPct={p.pricing?.ppnPct ?? s.ppnPct} email={p.client.email} runs={p.agentRuns} />
              </section>

              <section className="t">
                <h2>
                  Revisi dari client <span>{(p.revisions ?? []).filter((r) => r.status !== "selesai").length} terbuka</span>
                </h2>
                <RevisionsPanel id={p.id} revisions={p.revisions ?? []} milestones={p.milestones} limit={s.revisionLimit ?? 0} runs={p.agentRuns} />
              </section>

              <section className="t">
                <h2>
                  Kabar untuk client <span>{p.updates.length} kabar</span>
                </h2>
                <PostUpdate id={p.id} />
                <ul className="upl">
                  {p.updates.slice(0, 8).map((u) => (
                    <li key={u.id}>
                      <time>
                        {dateShort(u.at)}
                        {u.milestoneId ? ` · ${p.milestones.find((m) => m.id === u.milestoneId)?.title ?? ""}` : ""}
                        {u.emailed ? " · dikirim lewat email" : ""}
                      </time>
                      <p>{u.text}</p>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          ) : null}
        </div>

        <div className="s4 colst stick">
          {isProject ? (
            <section className="t">
              <h2>Ringkasan</h2>
              <div className="aist">
                <div>
                  <b>{rp(value)}</b>
                  <span>Nilai kontrak</span>
                </div>
                <div>
                  <b>{rp(paidTotal(p))}</b>
                  <span>Sudah diterima</span>
                </div>
                <div>
                  <b>
                    {num(loggedHours(p), 1)} / {estHours(p)}
                  </b>
                  <span>Jam terpakai / estimasi</span>
                </div>
                <div>
                  <b>{effectiveRate(p) ? rp(effectiveRate(p)) : "–"}</b>
                  <span>{loggedHours(p) > estHours(p) ? "Tarif efektif, jam sudah lewat estimasi" : "Tarif efektif per jam"}</span>
                </div>
              </div>
            </section>
          ) : (
            <section className="t">
              <h2>Keputusan</h2>
              {p.stage === "ditolak" ? (
                <>
                  <p>
                    Request ini ditutup {when(p.rejection?.at ?? p.updatedAt)}.{p.rejection?.reason ? ` Alasan: ${p.rejection.reason}` : ""}
                  </p>
                  <div className="acts" style={{ marginTop: 10 }}>
                    <Reopen id={p.id} />
                  </div>
                </>
              ) : (
                <>
                  {p.pricing ? (
                    <p className="dv">
                      <span className="mut sm">Draf total</span>
                      <b>{rp(calc(p.pricing, planOf(p, s)).total)}</b>
                    </p>
                  ) : null}
                  {p.pricing && p.brief.budget ? (
                    <BudgetNote total={calc(p.pricing, planOf(p, s)).total} budget={p.brief.budget} />
                  ) : null}
                  {p.proposal ? (
                    <p className="sm">
                      Proposal {p.proposal.number} versi {p.proposal.version} dikirim {dateShort(p.proposal.sentAt)}, berlaku sampai {dateShort(p.proposal.validUntil)}.
                      {new Date(p.proposal.validUntil) < new Date() ? <b className="neg"> Sudah lewat masa berlaku.</b> : null}
                    </p>
                  ) : (
                    <p className="sm mut">Cek harga di kiri, lalu kirim proposal. Kalau ada yang belum jelas, tanya client dulu.</p>
                  )}
                  <div className="acts col" style={{ marginTop: 12 }}>
                    <AskQuestions id={p.id} suggested={a?.questions ?? []} email={p.client.email} />
                    <Reject id={p.id} name={p.client.name} />
                  </div>
                </>
              )}
            </section>
          )}

          {isProject && p.milestones.length ? (
            <section className="t">
              <h2>Catat jam kerja</h2>
              <Hours id={p.id} entries={p.hours} milestones={p.milestones} />
            </section>
          ) : null}

          <details className="t fold" open={Boolean(p.notes)}>
            <summary>
              <h2>
                Catatan pribadi <span>hanya kamu yang melihat</span>
              </h2>
            </summary>
            <NotesBox id={p.id} initial={p.notes ?? ""} />
          </details>

          {isProject ? (
            <details className="t fold" open={Boolean(p.expenses?.length)}>
              <summary>
                <h2>
                  Pengeluaran project <span>{p.expenses?.length ? `${p.expenses.length} catatan` : "belum ada"}</span>
                </h2>
              </summary>
              <Expenses id={p.id} expenses={p.expenses ?? []} net={netReceived(p, s.ppnPct)} />
            </details>
          ) : null}


          <section className="t">
            <h2>Client</h2>
            <dl className="kv">
              <dt>Nama</dt>
              <dd>{p.client.name}</dd>
              {p.client.org ? (
                <>
                  <dt>Instansi</dt>
                  <dd>{p.client.org}</dd>
                </>
              ) : null}
              <dt>Email</dt>
              <dd>
                <a href={`mailto:${p.client.email}`}>{p.client.email}</a>
              </dd>
              {p.client.phone ? (
                <>
                  <dt>Telepon</dt>
                  <dd>{p.client.phone}</dd>
                </>
              ) : null}
              <dt>Link client</dt>
              <dd className="brk">
                <a href={clientUrl} target="_blank">
                  {clientUrl}
                </a>
              </dd>
            </dl>
          </section>

          <section className="t feed">
            <h2>Riwayat</h2>
            <ul>
              {acts.map((x) => (
                <li key={x.id}>
                  <time>{when(x.at)}</time>
                  <div>
                    <span className={`who ${x.actor === "ai" ? "ai" : x.actor === "rheva" ? "you" : ""}`}>{x.actor === "ai" ? "AI" : x.actor === "rheva" ? "Kamu" : x.actor === "client" ? "Client" : "Sistem"}</span> {x.text}
                  </div>
                </li>
              ))}
              {!acts.length ? <li className="mut">Belum ada riwayat.</li> : null}
            </ul>
          </section>
        </div>

        {isProject ? (
          <section className="t s12" id="dokumen">
            <h2>
              Dokumen <span>9 tahap, untuk instansi maupun perusahaan</span>
            </h2>
            <DocsPanel
              id={p.id}
              lang={p.brief.lang}
              client={{ org: p.client.org ?? "", npwp: p.client.npwp ?? "", address: p.client.address ?? "", signer: p.client.signer ?? "", signerTitle: p.client.signerTitle ?? "" }}
              docs={p.docs ?? {}}
              payments={p.payments.map((x) => ({ id: x.id, label: x.label, status: x.status, invoiced: !!(x.invoiceNo || x.invoicedAt || x.status !== "belum") }))}
              changes={p.changes.map((c, ci) => ({ c, ci })).filter(({ c }) => c.status === "disetujui" && c.amount).map(({ c, ci }) => ({ id: c.id, title: c.title ?? "Perubahan", ci, no: docNo(p, "addendum", undefined, ci, s.numbering) }))}
              nums={Object.fromEntries((["penawaran", "negosiasi", "laporan", "bap", "bast"] as const).map((k) => [k, docNo(p, k, undefined, undefined, s.numbering)]))}
              provisional={isProvisional(p.number)}
            />
          </section>
        ) : null}
      </div>
    </>
  );
}
