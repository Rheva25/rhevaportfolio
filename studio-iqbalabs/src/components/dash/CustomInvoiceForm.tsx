"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CustomInvoice, CustomInvoiceItem, Lang } from "@/lib/types";
import { deleteCustomInvoiceAction, markCustomInvoicePaidAction, saveCustomInvoiceAction } from "@/app/actions/founder";
import { rp } from "@/lib/format";
import { ActionButton, Msg, useRun } from "./ui";

export default function CustomInvoiceForm({ initial, defaultPpn = 11 }: { initial?: CustomInvoice; defaultPpn?: number }) {
  const router = useRouter();
  const { pending, msg, run } = useRun();
  const today = new Date().toISOString().slice(0, 10);

  const [number, setNumber] = useState(initial?.number ?? "");
  const [lang, setLang] = useState<Lang>(initial?.lang ?? "id");
  const [clientName, setClientName] = useState(initial?.clientName ?? "");
  const [clientOrg, setClientOrg] = useState(initial?.clientOrg ?? "");
  const [clientAddress, setClientAddress] = useState(initial?.clientAddress ?? "");
  const [clientNpwp, setClientNpwp] = useState(initial?.clientNpwp ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [items, setItems] = useState<CustomInvoiceItem[]>(
    initial?.items?.length ? initial.items : [{ title: "", detail: "", amount: 0 }]
  );
  const [ppnPct, setPpnPct] = useState<number>(initial?.ppnPct ?? defaultPpn);
  const [status, setStatus] = useState<"ditagih" | "lunas">(initial?.status ?? "lunas");
  const [issuedAt, setIssuedAt] = useState(initial?.issuedAt ?? today);
  const [dueAt, setDueAt] = useState(initial?.dueAt ?? "");
  const [paidAt, setPaidAt] = useState(initial?.paidAt ?? today);
  const [note, setNote] = useState(initial?.note ?? "");

  const subtotal = items.reduce((a, b) => a + (Number(b.amount) || 0), 0);
  const ppn = Math.round((subtotal * (Number(ppnPct) || 0)) / 100);
  const total = subtotal + ppn;

  const updateItem = (i: number, patch: Partial<CustomInvoiceItem>) => {
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  };

  return (
    <div className="t" style={{ display: "grid", gap: 18 }}>
      <div className="ctl col2">
        <label>
          Nama client *
          <input className="cell" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Contoh: Budi Santoso" />
        </label>
        <label>
          Instansi / usaha (opsional)
          <input className="cell" value={clientOrg} onChange={(e) => setClientOrg(e.target.value)} placeholder="Contoh: PT Maju Jaya" />
        </label>
        <label>
          Alamat client (opsional)
          <input className="cell" value={clientAddress} onChange={(e) => setClientAddress(e.target.value)} />
        </label>
        <label>
          NPWP client (opsional)
          <input className="cell" value={clientNpwp} onChange={(e) => setClientNpwp(e.target.value)} />
        </label>
      </div>

      <div className="ctl col2">
        <label>
          Judul pekerjaan / project *
          <input className="cell" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Contoh: Pembuatan Website Company Profile" />
        </label>
        <label>
          Nomor invoice (kosong = otomatis)
          <input className="cell" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="Contoh: INV-EXT-2026-001" />
        </label>
      </div>

      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <b>Rincian tagihan *</b>
          <button
            type="button"
            className="btn sec sm"
            onClick={() => setItems((prev) => [...prev, { title: "", detail: "", amount: 0 }])}
          >
            + Tambah baris
          </button>
        </div>
        <div style={{ display: "grid", gap: 10 }}>
          {items.map((it, i) => (
            <div key={i} className="ctl" style={{ gridTemplateColumns: "1.4fr 1.2fr 0.8fr auto", gap: 8, alignItems: "end" }}>
              <label>
                Pekerjaan
                <input className="cell" value={it.title} onChange={(e) => updateItem(i, { title: e.target.value })} placeholder="Nama item" />
              </label>
              <label>
                Keterangan (opsional)
                <input className="cell" value={it.detail ?? ""} onChange={(e) => updateItem(i, { detail: e.target.value })} placeholder="Detail singkat" />
              </label>
              <label>
                Nominal (Rp)
                <input
                  className="cell"
                  type="number"
                  min={0}
                  value={it.amount || ""}
                  onChange={(e) => updateItem(i, { amount: Number(e.target.value) || 0 })}
                  placeholder="0"
                />
              </label>
              {items.length > 1 ? (
                <button
                  type="button"
                  className="btn sec sm"
                  onClick={() => setItems((prev) => prev.filter((_, idx) => idx !== i))}
                >
                  Hapus
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="ctl col2">
        <label>
          Status pembayaran
          <select className="cell" value={status} onChange={(e) => setStatus(e.target.value === "lunas" ? "lunas" : "ditagih")}>
            <option value="lunas">Sudah Lunas (transaksi selesai)</option>
            <option value="ditagih">Menunggu Pembayaran</option>
          </select>
        </label>
        <label>
          PPN (%)
          <input className="cell" type="number" min={0} max={100} value={ppnPct} onChange={(e) => setPpnPct(Number(e.target.value) || 0)} />
        </label>
        <label>
          Tanggal terbit
          <input className="cell" type="date" value={issuedAt} onChange={(e) => setIssuedAt(e.target.value)} />
        </label>
        {status === "lunas" ? (
          <label>
            Tanggal dibayar
            <input className="cell" type="date" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} />
          </label>
        ) : (
          <label>
            Jatuh tempo (opsional)
            <input className="cell" type="date" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
          </label>
        )}
        <label>
          Bahasa dokumen
          <select className="cell" value={lang} onChange={(e) => setLang(e.target.value === "en" ? "en" : "id")}>
            <option value="id">Indonesia</option>
            <option value="en">English</option>
          </select>
        </label>
      </div>

      <label className="fld">
        Catatan invoice (opsional)
        <textarea className="draft" style={{ minHeight: 68 }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Contoh: Pembayaran diterima melalui transfer BCA." />
      </label>

      <div className="t" style={{ background: "#F4F7FB", padding: "12px 16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
          <span>Subtotal</span>
          <b>{rp(subtotal)}</b>
        </div>
        {ppnPct > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginTop: 4 }}>
            <span>PPN {ppnPct}%</span>
            <b>{rp(ppn)}</b>
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, marginTop: 6, paddingTop: 6, borderTop: "1px solid #DDE2E9" }}>
          <span>Total</span>
          <b>{rp(total)}</b>
        </div>
      </div>

      <div className="acts" style={{ flexWrap: "wrap", gap: 10 }}>
        <button
          type="button"
          className="btn"
          disabled={pending}
          onClick={() =>
            run(
              () =>
                saveCustomInvoiceAction({
                  id: initial?.id,
                  number,
                  lang,
                  clientName,
                  clientOrg,
                  clientAddress,
                  clientNpwp,
                  title,
                  items,
                  ppnPct,
                  status,
                  issuedAt,
                  dueAt,
                  paidAt,
                  note,
                }),
              (saved) => {
                if (saved?.id) router.push(`/dashboard/invoice/${saved.id}`);
              }
            )
          }
        >
          {pending ? "Menyimpan..." : initial ? "Simpan perubahan" : "Buat & terbitkan invoice"}
        </button>

        {initial && initial.status !== "lunas" && (
          <ActionButton action={() => markCustomInvoicePaidAction(initial.id)} className="btn sec">
            Tandai lunas
          </ActionButton>
        )}

        {initial && (
          <ActionButton
            action={async () => {
              const res = await deleteCustomInvoiceAction(initial.id);
              if (res.ok) router.push("/dashboard/keuangan");
              return res;
            }}
            confirm="Hapus custom invoice ini?"
            confirmLabel="Ya, hapus"
            className="btn sec"
          >
            Hapus invoice
          </ActionButton>
        )}

        <Msg m={msg} />
      </div>
    </div>
  );
}
