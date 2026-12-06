"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { defaultClauses } from "@/lib/terms";
import type { PaymentPlan, Pricing } from "@/lib/types";
import { calc, defaultTriggers, itemPrice } from "@/lib/pricing";
import { savePricingAction, sendProposalAction } from "@/app/actions/founder";
import { Msg, useRun } from "./ui";
import BudgetNote from "./BudgetNote";
import { PriceAdvisor, ProposalWriter } from "./AgentUi";

const rp = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");
const nid = () => Math.random().toString(36).slice(2, 8);

export default function PriceEditor({
  id,
  initial,
  plans,
  clientEmail,
  lang,
  version,
  locked,
  budget,
}: {
  id: string;
  initial: Pricing;
  plans: PaymentPlan[];
  clientEmail: string;
  lang: "id" | "en";
  version: number; // versi proposal yang sudah terkirim (0 kalau belum)
  locked?: boolean;
  budget?: string;
}) {
  const [p, setP] = useState<Pricing>(initial);
  const [note, setNote] = useState("");
  const [dirty, setDirty] = useState(false);
  const [asking, setAsking] = useState(false);
  const { pending, msg, run } = useRun();
  const plan = plans.find((x) => x.id === p.planId) ?? plans[0];
  const b = useMemo(() => calc(p, plan, lang), [p, plan, lang]);
  const aiTotal = p.items.reduce((a, i) => a + (i.aiHours ?? 0), 0);

  const up = (fn: (d: Pricing) => Pricing) => {
    setP((d) => fn(structuredClone(d)));
    setDirty(true);
  };
  const setItem = (i: number, k: "title" | "detail" | "hours" | "milestone", v: string) =>
    up((d) => {
      const it = d.items[i];
      if (k === "hours") it.hours = Math.max(0, Number(v.replace(",", ".")) || 0);
      else if (k === "milestone") it.milestone = Number(v);
      else it[k] = v;
      return d;
    });
  const setPlan = (planId: string) =>
    up((d) => {
      d.planId = planId;
      const pl = plans.find((x) => x.id === planId)!;
      d.termTriggers = defaultTriggers(pl.splits.length, d.milestones.length);
      return d;
    });

  if (locked)
    return (
      <p className="mut">
        Harga dikunci karena proposal sudah disetujui. Perubahan pekerjaan setelah ini lewat permintaan perubahan dari client.
      </p>
    );

  return (
    <div className="pe">
      <div className="tw">
        <table className="ptab">
          <thead>
            <tr>
              <th>Pekerjaan</th>
              <th>Tahap</th>
              <th className="r">Jam</th>
              <th className="r">Harga</th>
              <th aria-label="Hapus" />
            </tr>
          </thead>
          <tbody>
            {p.items.map((it, i) => (
              <tr key={it.id}>
                <td>
                  <input className="cell b" value={it.title} onChange={(e) => setItem(i, "title", e.target.value)} aria-label="Nama pekerjaan" />
                  <input className="cell s" value={it.detail ?? ""} onChange={(e) => setItem(i, "detail", e.target.value)} placeholder="Keterangan singkat untuk client" aria-label="Keterangan" />
                </td>
                <td>
                  <select className="cell sel" value={it.milestone} onChange={(e) => setItem(i, "milestone", e.target.value)} aria-label="Tahap">
                    {p.milestones.map((m, j) => (
                      <option key={m.id} value={j}>
                        {j + 1}. {m.title.slice(0, 28)}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="r">
                  <input
                    className={`hrs${it.aiHours != null && it.aiHours !== it.hours ? " chg" : ""}`}
                    inputMode="decimal"
                    value={it.hours}
                    onChange={(e) => setItem(i, "hours", e.target.value)}
                    aria-label="Jam"
                    title={it.aiHours != null ? `Estimasi AI: ${it.aiHours} jam` : undefined}
                  />
                </td>
                <td className="r">{rp(itemPrice(it.hours, p.rate, p.contingencyPct))}</td>
                <td className="r">
                  <button type="button" className="x" aria-label="Hapus pekerjaan" onClick={() => up((d) => ((d.items = d.items.filter((_, j) => j !== i)), d))}>
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="lnk" onClick={() => up((d) => (d.items.push({ id: nid(), title: "", detail: "", hours: 4, milestone: Math.max(0, d.milestones.length - 2) }), d))}>
        + Tambah pekerjaan
      </button>

      <div className="pe2">
        <div>
          <h3>Tahap kerja</h3>
          <ol className="mse">
            {p.milestones.map((m, j) => (
              <li key={m.id}>
                <input
                  className="cell"
                  value={m.title}
                  onChange={(e) =>
                    up((d) => {
                      d.milestones[j].title = e.target.value;
                      return d;
                    })
                  }
                  aria-label={`Tahap ${j + 1}`}
                />
                <span className="xs mut">{p.items.filter((it) => it.milestone === j).reduce((a, it) => a + it.hours, 0)} j</span>
                {p.milestones.length > 1 ? (
                  <button
                    type="button"
                    className="x"
                    aria-label="Hapus tahap"
                    onClick={() =>
                      up((d) => {
                        d.milestones.splice(j, 1);
                        d.items.forEach((it) => {
                          if (it.milestone > j) it.milestone -= 1;
                          else if (it.milestone === j) it.milestone = Math.max(0, j - 1);
                        });
                        d.termTriggers = defaultTriggers(plan.splits.length, d.milestones.length);
                        return d;
                      })
                    }
                  >
                    ×
                  </button>
                ) : null}
              </li>
            ))}
          </ol>
          <button
            type="button"
            className="lnk"
            onClick={() =>
              up((d) => {
                d.milestones.push({ id: nid(), title: "" });
                d.termTriggers = defaultTriggers(plan.splits.length, d.milestones.length);
                return d;
              })
            }
          >
            + Tambah tahap
          </button>
        </div>
        <div>
          <h3>Angka</h3>
          <div className="ctl col2">
            <label>
              Tarif per jam
              <input type="number" value={p.rate} onChange={(e) => up((d) => ((d.rate = Number(e.target.value) || 0), d))} />
            </label>
            <label>
              Cadangan risiko (%)
              <input type="number" value={p.contingencyPct} onChange={(e) => up((d) => ((d.contingencyPct = Number(e.target.value) || 0), d))} />
            </label>
            <label>
              Penyesuaian (Rp)
              <input type="number" value={p.adjustment} step={100000} onChange={(e) => up((d) => ((d.adjustment = Number(e.target.value) || 0), d))} />
            </label>
            <label>
              PPN (%)
              <input type="number" value={p.ppnPct} onChange={(e) => up((d) => ((d.ppnPct = Number(e.target.value) || 0), d))} />
            </label>
          </div>
          {p.adjustment ? (
            <input className="cell" placeholder="Alasan penyesuaian (hanya untuk kamu)" value={p.adjustmentNote ?? ""} onChange={(e) => up((d) => ((d.adjustmentNote = e.target.value), d))} />
          ) : null}
        </div>
      </div>

      <h3>Termin pembayaran</h3>
      <div className="plans" role="radiogroup" aria-label="Skema termin">
        {plans.map((pl) => (
          <label key={pl.id}>
            <input type="radio" name={`plan-${id}`} checked={pl.id === plan.id} onChange={() => setPlan(pl.id)} />
            {pl.label}
          </label>
        ))}
      </div>
      <table className="ptab terms">
        <tbody>
          {b.terms.map((t, i) => (
            <tr key={i}>
              <td>
                {i === 0 ? (
                  <span>Termin 1, saat proposal disetujui</span>
                ) : (
                  <label className="trig">
                    Termin {i + 1}, setelah
                    <select
                      className="cell sel"
                      value={t.trigger ?? 0}
                      onChange={(e) =>
                        up((d) => {
                          if (d.termTriggers.length !== plan.splits.length) d.termTriggers = defaultTriggers(plan.splits.length, d.milestones.length);
                          d.termTriggers[i] = Number(e.target.value);
                          return d;
                        })
                      }
                    >
                      {p.milestones.map((m, j) => (
                        <option key={m.id} value={j}>
                          {m.title || `Tahap ${j + 1}`}
                        </option>
                      ))}
                    </select>
                    selesai
                  </label>
                )}
              </td>
              <td className="r">{t.pct}%</td>
              <td className="r">{rp(t.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <table className="ptab sum">
        <tbody>
          <tr className="tot">
            <td>
              {b.hours} jam × {rp(p.rate)}
            </td>
            <td className="r">{rp(b.base)}</td>
          </tr>
          <tr className="tot">
            <td>Cadangan risiko {p.contingencyPct}%</td>
            <td className="r">{rp(b.contingency)}</td>
          </tr>
          {b.adjustment ? (
            <tr className="tot">
              <td>Penyesuaian</td>
              <td className="r">{rp(b.adjustment)}</td>
            </tr>
          ) : null}
          <tr className="tot">
            <td>Subtotal</td>
            <td className="r">{rp(b.subtotal)}</td>
          </tr>
          <tr className="tot">
            <td>PPN {p.ppnPct}%</td>
            <td className="r">{rp(b.ppn)}</td>
          </tr>
          <tr className="tot big">
            <td>Total untuk client</td>
            <td className="r">{rp(b.total)}</td>
          </tr>
        </tbody>
      </table>
      <div className="cmp">
        {aiTotal ? (
          <span>
            Estimasi AI <b>{aiTotal} jam</b>, kamu <b>{b.hours} jam</b>
            {b.hours !== aiTotal ? ` (${b.hours > aiTotal ? "+" : ""}${Math.round((b.hours - aiTotal) * 10) / 10})` : ""}
          </span>
        ) : null}
        <span>
          Tarif efektif <b>{rp(b.effRate)}</b> per jam
        </span>
        <span>
          Client melihat harga per pekerjaan, cadangan risiko sudah termasuk di dalamnya.
        </span>
      </div>
      {budget ? <BudgetNote total={b.total} budget={budget} /> : null}

      <PriceAdvisor
        id={id}
        pricing={p}
        onApply={(a) =>
          up((d) => {
            for (const x of a.items) if (d.items[x.no - 1] && x.hours > 0) d.items[x.no - 1].hours = Math.round(x.hours * 2) / 2;
            if (a.contingencyPct >= 0) d.contingencyPct = Math.round(a.contingencyPct);
            return d;
          })
        }
      />

      <h3>Isi proposal</h3>
      <ProposalWriter
        id={id}
        pricing={p}
        onApply={(t) =>
          up((d) => {
            d.summary = t.summary;
            d.outOfScope = t.outOfScope;
            return d;
          })
        }
      />
      <div className="pe2">
      <label className="fld">
        Ringkasan
        <textarea className="draft" value={p.summary} onChange={(e) => up((d) => ((d.summary = e.target.value), d))} />
      </label>
      <label className="fld">
        Belum termasuk (satu per baris)
        <textarea className="draft" style={{ minHeight: 80 }} value={p.outOfScope.join("\n")} onChange={(e) => up((d) => ((d.outOfScope = e.target.value.split("\n")), d))} />
      </label>
      </div>
      <details className="fold2">
        <summary>
          Lama pengerjaan dan ketentuan <span>{p.weeks ? `${p.weeks} minggu` : "belum diisi"} · {(p.clauses ?? defaultClauses(lang)).length} ketentuan</span>
        </summary>
      <label className="fld">
        Perkiraan lama pengerjaan <span className="mut">(minggu, tampil di jadwal proposal)</span>
        <input className="cell" type="number" min={1} step={1} style={{ maxWidth: 120 }} value={p.weeks ?? ""} onChange={(e) => up((d) => ((d.weeks = Math.max(0, Math.round(Number(e.target.value) || 0)) || undefined), d))} />
      </label>
      <p className="xs mut">Muncul di bagian 5 proposal. Ini draf standar, ubah sesuai kebiasaan kerjamu. Kosongkan judul dan isi untuk menghapus satu ketentuan.</p>
      {(p.clauses ?? defaultClauses(lang)).map((k, i) => (
        <div className="fld" key={i} style={{ display: "grid", gap: 6 }}>
          <input aria-label={`Judul ketentuan ${i + 1}`} value={k.title} onChange={(e) => up((d) => ((d.clauses = d.clauses ?? defaultClauses(lang)), (d.clauses[i].title = e.target.value), d))} />
          <textarea className="draft" style={{ minHeight: 64 }} aria-label={`Isi ketentuan ${i + 1}`} value={k.body} onChange={(e) => up((d) => ((d.clauses = d.clauses ?? defaultClauses(lang)), (d.clauses[i].body = e.target.value), d))} />
        </div>
      ))}
      <div>
        <button type="button" className="btn sec" onClick={() => up((d) => ((d.clauses = [...(d.clauses ?? defaultClauses(lang)), { title: "", body: "" }]), d))}>
          Tambah ketentuan
        </button>
      </div>
      </details>
      <label className="fld">
        Catatan untuk client <span className="mut">(boleh dikosongkan, muncul di bawah proposal)</span>
        <textarea className="draft" style={{ minHeight: 60 }} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>

      {asking ? (
        <div className="confirm">
          <p>
            Proposal <b>{rp(b.total)}</b> dalam {plan.splits.length} termin akan dikirim ke <b>{clientEmail}</b>
            {version ? ` sebagai versi ${version + 1}` : ""}. Lanjut?
          </p>
          <div className="acts">
            <button type="button" className="btn" disabled={pending} onClick={() => run(() => sendProposalAction(id, p, note), () => (setAsking(false), setDirty(false)))}>
              {pending ? "Mengirim..." : "Ya, kirim proposal"}
            </button>
            <button type="button" className="btn sec" disabled={pending} onClick={() => setAsking(false)}>
              Batal
            </button>
          </div>
        </div>
      ) : (
        <div className="acts sticky">
          <button type="button" className="btn" disabled={pending || !p.items.length || b.total <= 0} onClick={() => setAsking(true)}>
            {version ? `Kirim ulang proposal (versi ${version + 1})` : "Kirim proposal ke client"}
          </button>
          <button type="button" className="btn sec" disabled={pending || !dirty} onClick={() => run(() => savePricingAction(id, p), () => setDirty(false))}>
            {pending ? "Menyimpan..." : dirty ? "Simpan draf" : "Tersimpan"}
          </button>
          <Link className="btn sec" href={`/dashboard/p/${id}/proposal`} target="_blank">
            Pratinjau proposal
          </Link>
          {dirty ? <span className="xs mut">Ada perubahan yang belum disimpan, simpan dulu supaya pratinjau ikut berubah</span> : null}
        </div>
      )}
      <Msg m={msg} />
    </div>
  );
}
