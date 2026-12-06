"use client";
import { useState } from "react";
import type { Consult, FinanceReview, PriceAdvice, ProgressWatch, ProposalText, Reminder, ScopeCheck } from "@/lib/agents";
import { askQuestionsAction } from "@/app/actions/founder";
import { consultAction, financeAction, priceAdviceAction, progressAction, reminderDraftAction, scopeAction, sendReminderAction, writeProposalAction } from "@/app/actions/agents";
import type { Pricing } from "@/lib/types";
import { ago } from "@/lib/format";
import { ActionButton, Msg, useRun } from "./ui";

const TONE = { baik: "p-ok", aman: "p-ok", perhatian: "p-warn", penting: "p-warn", bahaya: "p-bad", saran: "" } as Record<string, string>;
const LABEL = { baik: "Baik", aman: "Aman", perhatian: "Perhatian", penting: "Penting", bahaya: "Bahaya", saran: "Saran" } as Record<string, string>;
const Lv = ({ l }: { l: string }) => <span className={`pill ${TONE[l] ?? ""}`}>{LABEL[l] ?? l}</span>;
const Stamp = ({ at }: { at?: string }) => (at ? <span className="xs mut">Diperbarui {ago(at)}</span> : null);

// ---------- Editor harga: Penyusun harga dan Pembuat proposal ----------

export function PriceAdvisor({ id, pricing, onApply }: { id: string; pricing: Pricing; onApply: (a: PriceAdvice) => void }) {
  const [adv, setAdv] = useState<PriceAdvice | null>(null);
  const { pending, msg, run } = useRun();
  return (
    <div className="aix">
      <div className="aix-h">
        <div>
          <b>Penyusun harga</b>
          <small>Memeriksa jam tiap pekerjaan dan cadangan risiko. Kamu yang memutuskan angkanya.</small>
        </div>
        <button type="button" className="btn ai sm" disabled={pending || !pricing.items.length} onClick={() => run(() => priceAdviceAction(id, pricing), (d) => d && setAdv(d))}>
          {pending ? "Memeriksa..." : adv ? "Periksa lagi" : "Minta saran AI"}
        </button>
      </div>
      <Msg m={msg} />
      {adv ? (
        <div className="aix-b">
          <ul className="aix-l">
            {adv.items.map((x) => {
              const it = pricing.items[x.no - 1];
              if (!it) return null;
              const same = Math.abs(it.hours - x.hours) < 0.01;
              return (
                <li key={x.no}>
                  <span className="aix-t">{it.title}</span>
                  <span className={`aix-n${same ? "" : " d"}`}>
                    {it.hours} → <b>{x.hours}</b> jam
                  </span>
                  <small>{x.why}</small>
                </li>
              );
            })}
          </ul>
          <p className="sm">
            Cadangan risiko: sekarang {pricing.contingencyPct}%, saran <b>{adv.contingencyPct}%</b>. {adv.contingencyWhy}
          </p>
          {adv.budgetNote ? <p className="sm">{adv.budgetNote}</p> : null}
          {adv.watch.length ? (
            <ul className="aix-w">
              {adv.watch.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          ) : null}
          <div className="acts">
            <button
              type="button"
              className="btn sm"
              onClick={() => {
                onApply(adv);
                setAdv(null);
              }}
            >
              Pakai saran jam dan cadangan
            </button>
            <button type="button" className="btn sec sm" onClick={() => setAdv(null)}>
              Abaikan
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ProposalWriter({ id, pricing, onApply }: { id: string; pricing: Pricing; onApply: (t: ProposalText) => void }) {
  const { pending, msg, run } = useRun();
  const [done, setDone] = useState(false);
  return (
    <div className="aix aix-s">
      <div className="aix-h">
        <div>
          <b>Pembuat proposal</b>
          <small>Menulis ringkasan dan daftar "belum termasuk" dari kebutuhan client. Isi yang sekarang akan diganti, baca dan ubah sesukamu.</small>
        </div>
        <button
          type="button"
          className="btn ai sm"
          disabled={pending || !pricing.items.length}
          onClick={() =>
            run(() => writeProposalAction(id, pricing), (d) => {
              if (d) {
                onApply(d);
                setDone(true);
              }
            })
          }
        >
          {pending ? "Menulis..." : done ? "Tulis ulang" : "Tulis dengan AI"}
        </button>
      </div>
      <Msg m={msg} />
      {done && !msg ? <p className="xs mut">Sudah diisi di kolom di bawah. Belum tersimpan sampai kamu menekan Simpan draf.</p> : null}
    </div>
  );
}

// ---------- Halaman request: Konsultan ----------

export function ConsultCard({ id, saved, email }: { id: string; saved: (Consult & { at: string }) | null; email: string }) {
  const [c, setC] = useState(saved);
  const { pending, msg, run } = useRun();
  return (
    <div className="aix aix-card">
      <div className="aix-h">
        <div>
          <b>Konsultan AI</b>
          <small>Menilai apakah kebutuhan client sudah cukup jelas, dan apa yang perlu kamu waspadai.</small>
        </div>
        <button type="button" className="btn ai sm" disabled={pending} onClick={() => run(() => consultAction(id), (d) => d && setC({ ...d, at: new Date().toISOString() }))}>
          {pending ? "Menilai..." : c ? "Nilai ulang" : "Minta penilaian"}
        </button>
      </div>
      <Msg m={msg} />
      {c ? (
        <div className="aix-b">
          <p className="sm">
            <span className={`pill ${c.readiness === "siap" ? "p-ok" : "p-warn"}`}>{c.readiness === "siap" ? "Sudah jelas" : "Perlu tanya dulu"}</span> {c.readinessNote}
          </p>
          {c.advice.length ? (
            <ul className="aix-l">
              {c.advice.map((a, i) => (
                <li key={i}>
                  <Lv l={a.level} /> <span>{a.text}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {c.questions.length ? (
            <>
              <h3>Pertanyaan yang disarankan untuk client</h3>
              <ol className="aix-q">
                {c.questions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ol>
              <ActionButton action={() => askQuestionsAction(id, c.questions)} className="btn sec sm" confirm={`Kirim ${c.questions.length} pertanyaan ini ke ${email}?`} confirmLabel="Ya, kirim ke client">
                Kirim sebagai pertanyaan ke client
              </ActionButton>
            </>
          ) : null}
          <Stamp at={c.at} />
        </div>
      ) : null}
    </div>
  );
}

// ---------- Keuangan: Penganalisa dan Penagih ----------

export function FinanceCard({ saved }: { saved: (FinanceReview & { at: string }) | null }) {
  const [f, setF] = useState(saved);
  const { pending, msg, run } = useRun();
  return (
    <div className="aix aix-card">
      <div className="aix-h">
        <div>
          <b>Penganalisa keuangan</b>
          <small>Membaca pemasukan, tagihan, pengeluaran, dan margin.</small>
        </div>
        <button type="button" className="btn ai sm" disabled={pending} onClick={() => run(() => financeAction(), (d) => d && setF({ ...d, at: new Date().toISOString() }))}>
          {pending ? "Menganalisis..." : f ? "Analisis ulang" : "Analisis sekarang"}
        </button>
      </div>
      <Msg m={msg} />
      {f ? (
        <div className="aix-b">
          <p>
            <b>{f.headline}</b>
          </p>
          <ul className="aix-l">
            {f.insights.map((x, i) => (
              <li key={i}>
                <Lv l={x.level} /> <span>{x.text}</span>
              </li>
            ))}
          </ul>
          {f.actions.length ? (
            <>
              <h3>Langkah berikutnya</h3>
              <ol className="aix-q">
                {f.actions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ol>
            </>
          ) : null}
          <Stamp at={f.at} />
        </div>
      ) : null}
    </div>
  );
}

export function ReminderButton({ id, paymentId, email, name }: { id: string; paymentId: string; email: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [d, setD] = useState<Reminder | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const { pending, msg, run } = useRun();
  if (!open)
    return (
      <button
        type="button"
        className="btn sec sm"
        onClick={() => {
          setOpen(true);
          if (!d) run(() => reminderDraftAction(id, paymentId), (r) => r && (setD(r), setSubject(r.subject), setBody(r.body)));
        }}
      >
        Draf pengingat
      </button>
    );
  return (
    <div className="aix aix-rem">
      <b>Pengingat untuk {name}</b>
      {!d ? (
        <p className="sm mut">{pending ? "AI sedang menulis draf..." : "Belum ada draf."}</p>
      ) : (
        <>
          <input className="cell" value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Judul email" />
          <textarea className="draft" value={body} onChange={(e) => setBody(e.target.value)} aria-label="Isi email" />
          <p className="xs mut">Dikirim ke {email || "(email kosong)"}. Salam penutup ditambahkan otomatis.</p>
        </>
      )}
      <Msg m={msg} />
      <div className="acts">
        {d ? (
          <ActionButton action={() => sendReminderAction(id, paymentId, subject, body)} className="btn sm" confirm={`Kirim pengingat ini ke ${email}?`} confirmLabel="Ya, kirim">
            Kirim ke client
          </ActionButton>
        ) : null}
        {d ? (
          <button type="button" className="btn sec sm" disabled={pending} onClick={() => run(() => reminderDraftAction(id, paymentId), (r) => r && (setD(r), setSubject(r.subject), setBody(r.body)))}>
            {pending ? "Menulis..." : "Tulis ulang"}
          </button>
        ) : null}
        <button type="button" className="btn sec sm" onClick={() => setOpen(false)}>
          Tutup
        </button>
      </div>
    </div>
  );
}

// ---------- Dashboard kerja: Pemantau progres ----------

export function ProgressCard({ saved, titles, active }: { saved: (ProgressWatch & { at: string }) | null; titles: Record<string, { title: string; href: string }>; active: boolean }) {
  const [w, setW] = useState(saved);
  const { pending, msg, run } = useRun();
  return (
    <div className="aix aix-card">
      <div className="aix-h">
        <div>
          <b>Pemantau progres</b>
          <small>{active ? "Memeriksa project yang berjalan: yang macet, jamnya membengkak, atau lama tidak dikabari." : "Belum ada project yang berjalan."}</small>
        </div>
        <button type="button" className="btn ai sm" disabled={pending || !active} onClick={() => run(() => progressAction(), (d) => d && setW({ ...d, at: new Date().toISOString() }))}>
          {pending ? "Memeriksa..." : w ? "Periksa lagi" : "Periksa sekarang"}
        </button>
      </div>
      <Msg m={msg} />
      {w ? (
        <div className="aix-b">
          <p className="sm">{w.brief}</p>
          <ul className="aix-l">
            {w.flags.map((f) => {
              const t = titles[f.projectId];
              return (
                <li key={f.projectId}>
                  <Lv l={f.level} />{" "}
                  <span>
                    {t ? <a href={t.href}><b>{t.title}</b></a> : null} {f.text}
                  </span>
                </li>
              );
            })}
          </ul>
          <Stamp at={w.at} />
        </div>
      ) : null}
    </div>
  );
}

// ---------- Revisi dan perubahan: Penjaga perubahan ----------

const VERDICT = { termasuk: ["Masih dalam kesepakatan", "p-ok"], tambahan: ["Pekerjaan tambahan", "p-warn"], abu_abu: ["Abu-abu, kamu yang putuskan", "p-blue"] } as Record<string, [string, string]>;

export function ScopeCheckBox({ id, kind, refId, saved }: { id: string; kind: "revisi" | "perubahan"; refId: string; saved: (ScopeCheck & { at: string }) | null }) {
  const [r, setR] = useState(saved);
  const { pending, msg, run } = useRun();
  return (
    <div className="aix aix-s">
      <div className="aix-h">
        <div>
          <b>Penjaga perubahan</b>
          {r ? null : <small>Cek apakah ini masih bagian dari kesepakatan atau pekerjaan tambahan.</small>}
        </div>
        <button type="button" className="btn ai sm" disabled={pending} onClick={() => run(() => scopeAction(id, kind, refId), (d) => d && setR({ ...d, at: new Date().toISOString() }))}>
          {pending ? "Menilai..." : r ? "Nilai ulang" : "Cek dengan AI"}
        </button>
      </div>
      <Msg m={msg} />
      {r ? (
        <div className="aix-b">
          <p className="sm">
            <span className={`pill ${VERDICT[r.verdict][1]}`}>{VERDICT[r.verdict][0]}</span> {r.reason}
            {r.matched ? <> Terkait: <b>{r.matched}</b>.</> : null}
            {r.extraHours > 0 ? <> Perkiraan tambahan sekitar <b>{r.extraHours} jam</b>.</> : null}
          </p>
          <details>
            <summary className="xs">Draf balasan untuk client</summary>
            <pre className="aix-pre">{r.reply}</pre>
          </details>
        </div>
      ) : null}
    </div>
  );
}
