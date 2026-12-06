import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { DOC_TITLE, isDocKind } from "@/lib/docs";
import { appUrl } from "@/lib/url";
import DocSheet from "@/components/docs/DocSheet";
import PrintButton from "@/components/proposal/PrintButton";
import "../../../../../docs.css";
import { requireFounder } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DocPage({ params, searchParams }: { params: Promise<{ id: string; kind: string }>; searchParams: Promise<{ pay?: string; ch?: string }> }) {
  await requireFounder();
  const { id, kind } = await params;
  const q = await searchParams;
  if (!isDocKind(kind)) notFound();
  const store = getStore();
  const [p, s, base] = await Promise.all([store.getProject(id), store.getSettings(), appUrl()]);
  if (!p) notFound();
  const pay = q.pay ? p.payments.find((x) => x.id === q.pay) : undefined;
  return (
    <div className="dkw">
      <title>{`${DOC_TITLE[kind]} ${p.title}`}</title>
      <div className="dk-bar">
        <Link href={`/dashboard/p/${p.id}#dokumen`}>← {p.title}</Link>
        <PrintButton label="Cetak atau simpan PDF" />
      </div>
      <DocSheet p={p} s={s} kind={kind} pay={pay} changeId={q.ch} baseUrl={base} />
    </div>
  );
}
