import Link from "next/link";
import { notFound } from "next/navigation";
import { requireFounder } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { appUrl } from "@/lib/url";
import CustomInvoiceSheet from "@/components/docs/CustomInvoiceSheet";
import CustomInvoiceForm from "@/components/dash/CustomInvoiceForm";
import PrintButton from "@/components/proposal/PrintButton";
import CopyLink from "@/components/dash/CopyLink";
import "../../../docs.css";

export const dynamic = "force-dynamic";

export default async function CustomInvoiceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edit?: string }>;
}) {
  await requireFounder();
  const { id } = await params;
  const q = await searchParams;
  const store = getStore();
  const [inv, s, base] = await Promise.all([store.getCustomInvoice(id), store.getSettings(), appUrl()]);
  if (!inv) notFound();
  const editing = q.edit === "1";

  return (
    <>
      <title>{`Invoice ${inv.number}`}</title>
      <div className="dkw" style={{ paddingTop: 0 }}>
        <div className="dk-bar" style={{ maxWidth: 794 }}>
          <Link href="/dashboard/keuangan">← Keuangan</Link>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <CopyLink path={`/i/${inv.token}`} />
            <Link className="btn sec" href={editing ? `/dashboard/invoice/${inv.id}` : `/dashboard/invoice/${inv.id}?edit=1`}>
              {editing ? "Lihat dokumen" : "Edit invoice"}
            </Link>
            {!editing && <PrintButton label="Cetak atau simpan PDF" />}
          </div>
        </div>
        {editing ? (
          <div style={{ maxWidth: 794, margin: "0 auto" }}>
            <CustomInvoiceForm initial={inv} defaultPpn={s.ppnPct} />
          </div>
        ) : (
          <CustomInvoiceSheet inv={inv} s={s} baseUrl={base} />
        )}
      </div>
    </>
  );
}
