import Link from "next/link";
import { getStore } from "@/lib/store";
import { STAGE_LABEL, paidTotal, projectValue } from "@/lib/flow";
import { dateShort, rp } from "@/lib/format";
import type { Project } from "@/lib/types";
import { requireFounder } from "@/lib/auth";

export const metadata = { title: "Client" };

export default async function ClientsPage() {
  await requireFounder();
  const store = getStore();
  const [projects, s] = await Promise.all([store.listProjects(), store.getSettings()]);
  const map = new Map<string, Project[]>();
  for (const p of projects) {
    const k = p.client.email.toLowerCase();
    map.set(k, [...(map.get(k) ?? []), p]);
  }
  const clients = [...map.entries()]
    .map(([email, ps]) => ({
      email,
      name: ps[0].client.name,
      org: ps.find((p) => p.client.org)?.client.org,
      ps,
      value: ps.filter((p) => p.approval).reduce((a, p) => a + projectValue(p, s), 0),
      paid: ps.reduce((a, p) => a + paidTotal(p), 0),
      last: ps.map((p) => p.updatedAt).sort().reverse()[0],
    }))
    .sort((a, b) => b.last.localeCompare(a.last));
  return (
    <>
      <div className="hd">
        <div>
          <h1>Client</h1>
          <p>Client dikenali dari alamat email. Tidak ada akun, setiap project punya link sendiri.</p>
        </div>
      </div>
      <div className="t">
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Client</th>
                <th>Project</th>
                <th className="r">Nilai disetujui</th>
                <th className="r">Sudah dibayar</th>
                <th>Terakhir</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.email}>
                  <td>
                    <b>{c.org ?? c.name}</b>
                    <small>
                      {c.org ? `${c.name} · ` : ""}
                      <a href={`mailto:${c.email}`}>{c.email}</a>
                    </small>
                  </td>
                  <td>
                    {c.ps.map((p) => (
                      <div key={p.id}>
                        <Link href={`/dashboard/p/${p.id}`}>{p.title}</Link> <span className="xs mut">{STAGE_LABEL[p.stage]}</span>
                      </div>
                    ))}
                  </td>
                  <td className="r">{c.value ? rp(c.value) : "–"}</td>
                  <td className="r">{c.paid ? rp(c.paid) : "–"}</td>
                  <td>{dateShort(c.last)}</td>
                </tr>
              ))}
              {!clients.length ? (
                <tr>
                  <td colSpan={5} className="mut">
                    Belum ada client.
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
