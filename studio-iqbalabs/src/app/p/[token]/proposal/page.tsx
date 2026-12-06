import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getStore } from "@/lib/store";
import { toPublic } from "@/lib/public";
import ProposalDoc from "@/components/proposal/ProposalDoc";
import ApproveBlock from "@/components/proposal/ApproveBlock";
import PrintButton from "@/components/proposal/PrintButton";
import "../../../proposal.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Proposal", robots: { index: false, follow: false } };

export default async function ProposalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const store = getStore();
  const row = await store.getProjectByToken(token);
  if (!row) notFound();
  const p = toPublic(row, await store.getSettings());
  if (!p.proposal) redirect(`/p/${token}`);
  const L = p.lang;
  const expired = new Date(p.proposal.validUntil) < new Date();
  return (
    <div className="pdw alone">
      <div className="pd-bar">
        <Link href={`/p/${token}`}>{L === "en" ? "← Back to your project page" : "← Kembali ke halaman project"}</Link>
        <PrintButton label={L === "en" ? "Download PDF" : "Unduh PDF"} />
      </div>
      <ProposalDoc pr={p.proposal} client={p.client} lang={L} approval={p.approval}>
        <ApproveBlock token={token} lang={L} expired={expired} canAct={p.stage === "proposal"} />
      </ProposalDoc>
    </div>
  );
}
