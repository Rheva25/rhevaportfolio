"use client";
import { useState } from "react";
import type { Settings } from "@/lib/types";
import { saveSettingsAction } from "@/app/actions/founder";
import { Msg, useRun } from "./ui";

const rp = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");

export default function SettingsForm({ initial }: { initial: Settings }) {
  const [s, setS] = useState(initial);
  const { pending, msg, run } = useRun();
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((x) => ({ ...x, [k]: v }));
  const perHour = Math.round(s.rate * (1 + s.contingencyPct / 100) * (1 + s.ppnPct / 100));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveSettingsAction(s));
      }}
    >
      <div className="bn">
        <div className="t s6">
          <h2>Harga</h2>
          <div className="ctl col2">
            <label>
              Tarif per jam (Rp)
              <input type="number" value={s.rate} onChange={(e) => set("rate", Number(e.target.value))} />
            </label>
            <label>
              Cadangan risiko (%)
              <input type="number" value={s.contingencyPct} onChange={(e) => set("contingencyPct", Number(e.target.value))} />
            </label>
            <label>
              PPN (%)
              <input type="number" value={s.ppnPct} onChange={(e) => set("ppnPct", Number(e.target.value))} />
            </label>
            <label>
              Proposal berlaku (hari)
              <input type="number" value={s.proposalValidDays} onChange={(e) => set("proposalValidDays", Number(e.target.value))} />
            </label>
            <label>
              Batas revisi per tahap
              <input type="number" min={0} value={s.revisionLimit ?? 0} onChange={(e) => set("revisionLimit", Number(e.target.value))} />
              <small className="mut">0 berarti tanpa batas. Isi angka kalau mau membatasi revisi gratis per tahap.</small>
            </label>
            <label>
              Jatuh tempo tagihan (hari)
              <input type="number" value={s.invoiceDueDays} onChange={(e) => set("invoiceDueDays", Number(e.target.value))} />
            </label>
          </div>
          <p className="cmp" style={{ marginTop: 12 }}>
            Satu jam kerja dibayar client {rp(perHour)} setelah cadangan dan PPN.
          </p>
        </div>
        <div className="t s6">
          <h2>Kapasitas dan target</h2>
          <div className="ctl col2">
            <label>
              Jam kerja per minggu
              <input type="number" value={s.weeklyCapacity} onChange={(e) => set("weeklyCapacity", Number(e.target.value))} />
            </label>
            <label>
              Target uang masuk per bulan (Rp)
              <input type="number" value={s.monthlyTarget} step={1000000} onChange={(e) => set("monthlyTarget", Number(e.target.value))} />
            </label>
          </div>
          <label className="fld">
            Email notifikasi untuk kamu
            <input className="cell" type="email" value={s.notifyEmail} onChange={(e) => set("notifyEmail", e.target.value)} placeholder="Request baru, persetujuan, dan transfer dikabarkan ke sini" />
          </label>
        </div>
        <div className="t s6">
          <h2>Skema termin</h2>
          <p className="sm mut" style={{ marginBottom: 8 }}>
            Persentase dipisah koma, jumlahnya harus 100.
          </p>
          <ul className="plans2">
            {s.plans.map((pl, i) => {
              const sum = pl.splits.reduce((a, b) => a + b, 0);
              return (
                <li key={pl.id}>
                  <label className="chk">
                    <input type="radio" name="defplan" checked={s.defaultPlanId === pl.id} onChange={() => set("defaultPlanId", pl.id)} /> Default
                  </label>
                  <input
                    className="cell"
                    value={pl.label}
                    onChange={(e) => {
                      const plans = [...s.plans];
                      plans[i] = { ...pl, label: e.target.value };
                      set("plans", plans);
                    }}
                    aria-label="Nama skema"
                  />
                  <input
                    className={`cell num${sum !== 100 ? " bad" : ""}`}
                    defaultValue={pl.splits.join(", ")}
                    onChange={(e) => {
                      const plans = [...s.plans];
                      plans[i] = { ...pl, splits: e.target.value.split(/[,\s]+/).map(Number).filter((x) => x > 0) };
                      set("plans", plans);
                    }}
                    aria-label="Persentase"
                  />
                  <button type="button" className="x" aria-label="Hapus skema" onClick={() => set("plans", s.plans.filter((_, j) => j !== i))}>
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" className="lnk" onClick={() => set("plans", [...s.plans, { id: Math.random().toString(36).slice(2, 8), label: "Skema baru", splits: [50, 50] }])}>
            + Tambah skema
          </button>
        </div>
        <div className="t s6">
          <h2>Rekening untuk tagihan</h2>
          <p className="sm mut" style={{ marginBottom: 8 }}>
            Dicantumkan di email tagihan dan di halaman client saat ada termin yang ditagih.
          </p>
          <div className="ctl col2">
            <label>
              Bank
              <input className="cell" value={s.bank.name} onChange={(e) => set("bank", { ...s.bank, name: e.target.value })} placeholder="BCA" />
            </label>
            <label>
              Nomor rekening
              <input className="cell" value={s.bank.account} onChange={(e) => set("bank", { ...s.bank, account: e.target.value })} />
            </label>
          </div>
          <label className="fld">
            Atas nama
            <input className="cell" value={s.bank.holder} onChange={(e) => set("bank", { ...s.bank, holder: e.target.value })} />
          </label>
        </div>
      </div>
      <div className="acts savebar">
        <button className="btn" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan pengaturan"}
        </button>
        <Msg m={msg} />
      </div>
    </form>
  );
}
