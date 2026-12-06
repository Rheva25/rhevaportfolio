import { getStore } from "@/lib/store";
import { resolveCatalog } from "@/lib/catalog";
import ManualRequestForm from "@/components/dash/ManualRequestForm";
import { requireFounder } from "@/lib/auth";

export const metadata = { title: "Request manual" };

export default async function Baru() {
  await requireFounder();
  const s = await getStore().getSettings();
  return (
    <>
      <div className="hd">
        <div>
          <h1>Request manual</h1>
          <p>Untuk client yang datang lewat WhatsApp atau tatap muka. Setelah dibuat, alurnya sama seperti request dari form: analisis AI, harga, proposal.</p>
        </div>
      </div>
      <ManualRequestForm budgets={resolveCatalog(s).budgets} />
    </>
  );
}
