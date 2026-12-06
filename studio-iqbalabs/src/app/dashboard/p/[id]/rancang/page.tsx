import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { requireFounder } from "@/lib/auth";
import { aiConfigured, modelName } from "@/lib/llm";
import { agentOn } from "@/lib/agentOn";
import { RANCANG_AGENTS } from "@/lib/agentMeta";
import { emptyDesign } from "@/lib/rancang/logic";
import RancangRoom from "@/components/dash/rancang/RancangRoom";

export const metadata = { title: "Ruang rancang" };
// Satu panggilan AI per aksi, bisa lama.
export const maxDuration = 300;

export default async function RancangPage({ params }: { params: Promise<{ id: string }> }) {
  await requireFounder();
  const { id } = await params;
  const store = getStore();
  const [p, s, design] = await Promise.all([store.getProject(id), store.getSettings(), store.getDesign(id)]);
  if (!p) notFound();
  const approved = ["disetujui", "berjalan", "selesai"].includes(p.stage);
  return (
    <>
      <div className="hd">
        <div>
          <p className="crumbs">
            <Link href={`/dashboard/p/${p.id}`}>{p.title}</Link> / Ruang rancang
          </p>
          <h1>Ruang rancang</h1>
          <p>Ngobrol sama PM sampai idenya matang, lalu unit prompt engineer menyusun AGENTS.md dan prompt per tahap buat alat AI coding kamu.</p>
        </div>
      </div>
      <RancangRoom
        id={p.id}
        approved={approved}
        design={design ?? emptyDesign()}
        model={aiConfigured("rancang") ? modelName("rancang") : ""}
        off={RANCANG_AGENTS.filter((a) => !agentOn(s, a.id)).map((a) => a.id)}
      />
    </>
  );
}
