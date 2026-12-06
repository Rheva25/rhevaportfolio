"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BUDGET_UNSURE } from "@/lib/budget";
import type { BudgetRange } from "@/lib/budget";
import { createManualAction } from "@/app/actions/founder";
import { Msg, useRun } from "./ui";

export default function ManualRequestForm({ budgets }: { budgets: BudgetRange[] }) {
  const router = useRouter();
  const { pending, msg, run } = useRun();
  const [v, setV] = useState({ name: "", email: "", org: "", phone: "", what: "", deadline: "", budget: "", lang: "id" });
  const [ack, setAck] = useState(false);
  const set = (k: keyof typeof v, x: string) => setV((o) => ({ ...o, [k]: x }));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => createManualAction(v, ack),
          (d) => d && router.push(`/dashboard/p/${d.id}`),
        );
      }}
    >
      <div className="bn">
        <div className="t s6">
          <h2>Client</h2>
          <div className="ctl col2">
            <label>
              Nama
              <input className="cell" value={v.name} onChange={(e) => set("name", e.target.value)} required />
            </label>
            <label>
              Instansi atau usaha
              <input className="cell" value={v.org} onChange={(e) => set("org", e.target.value)} />
            </label>
            <label>
              Email
              <input className="cell" type="email" value={v.email} onChange={(e) => set("email", e.target.value)} />
            </label>
            <label>
              Nomor WhatsApp
              <input className="cell" value={v.phone} onChange={(e) => set("phone", e.target.value)} />
            </label>
          </div>
          <p className="sm mut" style={{ marginTop: 10 }}>
            Email boleh kosong, tapi proposal dan tagihan tidak bisa dikirim lewat email. Link halaman project tetap dibuat dan bisa kamu kirim lewat WhatsApp.
          </p>
        </div>
        <div className="t s6">
          <h2>Pengaturan request</h2>
          <div className="ctl col2">
            <label>
              Bahasa client
              <select className="cell sel" value={v.lang} onChange={(e) => set("lang", e.target.value)}>
                <option value="id">Indonesia</option>
                <option value="en">English</option>
              </select>
            </label>
            <label>
              Kapan dibutuhkan
              <input className="cell" value={v.deadline} onChange={(e) => set("deadline", e.target.value)} />
            </label>
            <label>
              Kisaran anggaran
              <select className="cell sel" value={v.budget} onChange={(e) => set("budget", e.target.value)}>
                <option value="">Belum diketahui</option>
                {budgets.map((b) => (
                  <option key={b.key} value={b.key}>
                    {b.id}
                  </option>
                ))}
                <option value={BUDGET_UNSURE}>Client belum tahu</option>
              </select>
            </label>
          </div>
          <label className="chk" style={{ marginTop: 12 }}>
            <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} /> Kirim email konfirmasi dan link pelacakan ke client
          </label>
        </div>
        <div className="t s12">
          <h2>Kebutuhan</h2>
          <textarea className="draft" style={{ minHeight: 140 }} aria-label="Kebutuhan" placeholder="Salin dari percakapan WhatsApp atau tulis ringkasnya. AI akan menganalisis dari sini." value={v.what} onChange={(e) => set("what", e.target.value)} required />
        </div>
      </div>
      <div className="acts savebar">
        <button className="btn" disabled={pending}>
          {pending ? "Membuat..." : "Buat request"}
        </button>
        <Msg m={msg} />
      </div>
    </form>
  );
}
