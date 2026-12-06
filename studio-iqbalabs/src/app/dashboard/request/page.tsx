import { budgetFit, budgetLabel } from "@/lib/budget";
import Link from "next/link";
import { getStore } from "@/lib/store";
import { STAGE_LABEL, STAGE_TONE, clientName, decisions, projectValue } from "@/lib/flow";
import { dateShort, rp, ago } from "@/lib/format";
import type { Stage } from "@/lib/types";
import { requireFounder } from "@/lib/auth";

export const metadata = { title: "Request" };

const TABS: { key: string; label: string; stages: Stage[] }[] = [
  { key: "aktif", label: "Belum selesai", stages: ["masuk", "review", "tanya", "revisi", "proposal"] },
  { key: "tindakan", label: "Perlu tindakanmu", stages: ["review", "revisi", "tanya"] },
  { key: "proposal", label: "Proposal terkirim", stages: ["proposal"] },
  { key: "ditolak", label: "Tidak diambil", stages: ["ditolak"] },
  { key: "semua", label: "Semua", stages: ["masuk", "review", "tanya", "revisi", "proposal", "ditolak", "disetujui", "berjalan", "selesai"] },
];

export default async function RequestPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireFounder();
  const { tab = "aktif" } = await searchParams;
  const store = getStore();
  const [projects, s] = await Promise.all([store.listProjects(), store.getSettings()]);
  const t = TABS.find((x) => x.key === tab) ?? TABS[0];
  const decIds = new Set(decisions(projects, s).map((d) => d.projectId));
  let rows = projects.filter((p) => t.stages.includes(p.stage));
  if (t.key === "tindakan") rows = rows.filter((p) => decIds.has(p.id) || p.stage === "review");
  return (
    <>
      <div className="hd">
        <div>
          <h1>Request</h1>
          <p>Semua kebutuhan yang masuk dari form, sampai proposalnya disetujui atau ditutup.</p>
        </div>
        <div className="acts">
          <Link className="btn" href="/dashboard/request/baru">
            + Request manual
          </Link>
        </div>
        <nav className="seg" aria-label="Saring">
          {TABS.map((x) => (
            <Link key={x.key} href={`/dashboard/request?tab=${x.key}`} aria-current={x.key === t.key ? "page" : undefined}>
              {x.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="t">
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Client dan kebutuhan</th>
                <th>Tahap</th>
                <th>Masuk</th>
                <th className="r">Nilai</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="rowlink">
                  <td>
                    <Link href={`/dashboard/p/${p.id}`}>
                      <b>{p.title}</b>
                    </Link>
                    <small>
                      {clientName(p)} · {p.number}
                      {p.sample ? " · contoh" : ""}
                    </small>
                  </td>
                  <td>
                    <span className={`pill ${STAGE_TONE[p.stage] ? `p-${STAGE_TONE[p.stage]}` : ""}`}>{STAGE_LABEL[p.stage]}</span>
                    {p.proposal && p.stage === "proposal" ? <small>berlaku sampai {dateShort(p.proposal.validUntil)}</small> : null}
                  </td>
                  <td>
                    {dateShort(p.createdAt)}
                    <small>{ago(p.createdAt)}</small>
                  </td>
                  <td className="r">
                    {projectValue(p, s) ? rp(projectValue(p, s)) : "–"}
                    {p.brief.budget ? (
                      <small className={budgetFit(projectValue(p, s), p.brief.budget)?.fit === "di_atas" ? "warn" : undefined}>
                        anggaran {budgetLabel(p.brief.budget).replace(/^Di /, "di ").replace(/^Belum/, "belum")}
                      </small>
                    ) : null}
                  </td>
                </tr>
              ))}
              {!rows.length ? (
                <tr>
                  <td colSpan={4} className="mut">
                    Tidak ada request di sini.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
