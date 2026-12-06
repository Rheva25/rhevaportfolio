import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { DOC_TITLE, isDocKind, type DocKind } from "@/lib/docs";
import { appUrl } from "@/lib/url";
import DocSheet from "@/components/docs/DocSheet";
import PrintButton from "@/components/proposal/PrintButton";
import "../../../../docs.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dokumen", robots: { index: false, follow: false } };

// Yang boleh dibuka client lewat link pribadinya. Surat penawaran, berita acara, dan laporan
// dibagikan Rheva lewat dashboard, jadi di sini hanya dokumen penagihan.
const CLIENT_KINDS: DocKind[] = ["invoice", "kuitansi"];

export default async function ClientDoc({ params, searchParams }: { params: Promise<{ token: string; kind: string }>; searchParams: Promise<{ pay?: string }> }) {
  const { token, kind } = await params;
  const q = await searchParams;
  if (!isDocKind(kind) || !CLIENT_KINDS.includes(kind)) notFound();
  const store = getStore();
  const [p, s, base] = await Promise.all([store.getProjectByToken(token), store.getSettings(), appUrl()]);
  if (!p) notFound();
  const pay = p.payments.find((x) => x.id === q.pay);
  // Invoice baru ada setelah ditagih, kuitansi setelah lunas
  if (!pay || (kind === "invoice" && pay.status === "belum") || (kind === "kuitansi" && pay.status !== "lunas")) notFound();
  return (
    <div className="dkw">
      <title>{`${DOC_TITLE[kind]} ${p.title}`}</title>
      <div className="dk-bar">
        <Link href={`/p/${token}`}>← Kembali ke halaman project</Link>
        <PrintButton label="Unduh PDF" />
      </div>
      <DocSheet p={p} s={s} kind={kind} pay={pay} baseUrl={base} />
    </div>
  );
}
