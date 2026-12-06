import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { appUrl } from "@/lib/url";
import CustomInvoiceSheet from "@/components/docs/CustomInvoiceSheet";
import PrintButton from "@/components/proposal/PrintButton";
import "../../docs.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Invoice", robots: { index: false, follow: false } };

export default async function PublicCustomInvoicePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const store = getStore();
  const [inv, s, base] = await Promise.all([store.getCustomInvoiceByToken(token), store.getSettings(), appUrl()]);
  if (!inv) notFound();
  const en = inv.lang === "en";

  return (
    <div className="dkw">
      <title>{`Invoice ${inv.number}`}</title>
      <div className="dk-bar">
        <span style={{ fontWeight: 600 }}>{inv.number}</span>
        <PrintButton label={en ? "Download PDF" : "Unduh PDF"} />
      </div>
      <CustomInvoiceSheet inv={inv} s={s} baseUrl={base} />
    </div>
  );
}
