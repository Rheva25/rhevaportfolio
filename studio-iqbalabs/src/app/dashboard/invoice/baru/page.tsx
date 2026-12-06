import Link from "next/link";
import { getStore } from "@/lib/store";
import { requireFounder } from "@/lib/auth";
import CustomInvoiceForm from "@/components/dash/CustomInvoiceForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Buat Custom Invoice" };

export default async function NewCustomInvoicePage() {
  await requireFounder();
  const s = await getStore().getSettings();
  return (
    <>
      <div className="hd">
        <div>
          <h1>Buat Custom Invoice</h1>
          <p>Untuk transaksi client di luar alur proposal Studio (misalnya transaksi sebelum Studio dibangun). TTE otomatis terpasang.</p>
        </div>
        <div className="acts">
          <Link href="/dashboard/keuangan" className="btn sec">
            ← Kembali ke Keuangan
          </Link>
        </div>
      </div>
      <CustomInvoiceForm defaultPpn={s.ppnPct} />
    </>
  );
}
