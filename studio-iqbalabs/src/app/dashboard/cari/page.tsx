import Link from "next/link";
import { getStore } from "@/lib/store";
import { STAGE_LABEL, clientName } from "@/lib/flow";
import { dateShort } from "@/lib/format";
import { requireFounder } from "@/lib/auth";

export const metadata = { title: "Cari" };

export default async function Cari({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireFounder();
  const { q = "" } = await searchParams;
  const needle = q.toLowerCase().trim();
  const projects = await getStore().listProjects();
  const hits = needle
    ? projects.filter((p) => [p.title, p.client.name, p.client.org, p.client.email, p.number, p.brief.what].filter(Boolean).join(" ").toLowerCase().includes(needle))
    : [];
  return (
    <>
      <div className="hd">
        <div>
          <h1>Hasil pencarian</h1>
          <p>
            {hits.length} hasil untuk &ldquo;{q}&rdquo;
          </p>
        </div>
      </div>
      <div className="t">
        <ul className="plist">
          {hits.map((p) => (
            <li key={p.id}>
              <Link href={`/dashboard/p/${p.id}`}>
                <b>{p.title}</b>
                <small>
                  {clientName(p)} · {p.number} · {dateShort(p.createdAt)}
                </small>
              </Link>
              <span className="pill">{STAGE_LABEL[p.stage]}</span>
            </li>
          ))}
          {!hits.length ? <li className="mut">Tidak ada yang cocok.</li> : null}
        </ul>
      </div>
    </>
  );
}
