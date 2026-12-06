import Link from "next/link";
import { previewNumber } from "@/lib/numbering";
import { isProvisional } from "@/lib/numfmt";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { planOf } from "@/lib/flow";
import { snapshot } from "@/lib/pricing";
import { addDays } from "@/lib/format";
import ProposalDoc from "@/components/proposal/ProposalDoc";
import PrintButton from "@/components/proposal/PrintButton";
import "../../../../proposal.css";
import { requireFounder } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Pratinjau proposal dari draf harga yang tersimpan, persis seperti yang akan dilihat client. */
export default async function ProposalPreview({ params }: { params: Promise<{ id: string }> }) {
  await requireFounder();
  const { id } = await params;
  const store = getStore();
  const [p, s] = await Promise.all([store.getProject(id), store.getSettings()]);
  if (!p) notFound();
  const now = new Date().toISOString();
  const pr = p.pricing
    ? snapshot(p.pricing, planOf(p, s), { version: (p.proposal?.version ?? 0) + 1, number: isProvisional(p.number) ? `${await previewNumber("proposal", { p })} (perkiraan)` : p.number, sentAt: now, validUntil: addDays(now, s.proposalValidDays), title: p.title }, p.brief.lang)
    : null;
  return (
    <div className="pdw">
      <div className="pd-bar">
        <Link href={`/dashboard/p/${p.id}`}>← {p.title}</Link>
        {pr ? <PrintButton label="Cetak atau simpan PDF" /> : null}
      </div>
      {pr ? <ProposalDoc pr={pr} client={p.client} lang={p.brief.lang} preview /> : <p style={{ padding: 40 }}>Harga belum disusun, jadi belum ada proposal untuk dipratinjau.</p>}
    </div>
  );
}
