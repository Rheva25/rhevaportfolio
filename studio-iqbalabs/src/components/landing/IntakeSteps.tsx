"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { submitIntake, type ClientResult } from "@/app/actions/client";
import { BUDGET_UNSURE, budgetOf } from "@/lib/budget";
import type { Catalog } from "@/lib/catalog";
import { budgetFitEstimate, estimate, featWeight, svcWeight } from "./estimate";

type L = "id" | "en";

const C = {
  id: {
    steps: ["Ide", "Jenis dan fitur", "Waktu dan anggaran", "Kontak"],
    nav: "Langkah form",
    s1: "Idenya apa?",
    goals: "Ceritain masalah atau idenya",
    goalsP: "Misalnya: pendaftaran pasien di klinik saya masih pakai buku, sering dobel. Pengennya pasien bisa ambil antrean dari HP.",
    users: "Siapa yang bakal pakai?", usersP: "Misalnya: pasien, 6 petugas loket",
    refs: "Ada contoh atau sistem lama?", refsP: "Misalnya: link website yang kamu suka, atau \"sekarang masih pakai Excel\"",
    s2: "Mau dibikin jadi apa?",
    s2f: "Fiturnya apa aja?",
    other: "Fitur lain", otherP: "Tulis kalau ada yang belum ada di daftar",
    s3: "Kapan dan kira-kira berapa?",
    deadline: "Kapan butuhnya?", deadlineP: "Misalnya: sebelum tahun ajaran baru",
    budget: "Kisaran anggaran", unsure: "Belum tahu", fits: "masuk perkiraan",
    fit: { under: "Di bawah perkiraan. Santai, nanti saya usulin versi yang muat, atau dibagi jadi beberapa tahap.", within: "Masuk perkiraan.", over: "Di atas perkiraan. Harga tetap dihitung dari pekerjaannya." },
    s4: "Proposalnya dikirim ke mana?",
    name: "Nama", email: "Email", org: "Instansi atau usaha", phone: "WhatsApp",
    opt: "(boleh kosong)",
    next: "Lanjut", back: "Kembali", send: "Kirim idenya", sending: "Ngirim...",
    e1: "Ceritain sedikit lagi, satu-dua kalimat cukup.", e2: "Pilih salah satu dulu ya.", e4: "Nama sama email-nya diisi yang bener dulu.",
    draft: "Draf project", notSent: "Belum dikirim", sentSt: "Udah dikirim, lagi dibaca",
    made: "Jenis dan fitur", noSvc: "Pilih jenisnya di langkah 2, nanti perkiraan biaya muncul di sini.",
    rough: "Perkiraan kasar", weeks: "minggu", paidIn: "dibayar", t3: "3 kali (30/40/30)", t2: "2 kali (50/50)",
    r: { idea: "Ide", other: "Fitur lain", users: "Pengguna", refs: "Contoh", when: "Waktu", budget: "Anggaran", who: "Dikirim ke" },
    empty: "belum diisi", edit: "Ubah",
    note: "Ini perkiraan kasar, belum termasuk domain dan hosting. Angka pastinya ada di proposal.",
    bar: "Perkiraan", barSent: "Draf terkirim", open: "Lihat draf", close: "Tutup",
    okT: (n: string) => (n ? `Udah masuk, makasih ${n}.` : "Udah masuk, makasih."),
    okB: (e: string) => [`Saya baca dulu, terus saya balas ke `, e, ` paling lambat 1x24 jam. Link halaman project-nya juga ada di email itu.`],
    okL: "Buka halaman project", again: "Kirim ide lain",
    jt: (a: number, b: number) => `Rp ${a}–${b} jt`,
  },
  en: {
    steps: ["Idea", "Type and features", "Timing and budget", "Contact"],
    nav: "Form steps",
    s1: "What’s the idea?",
    goals: "Describe the problem or the idea",
    goalsP: "For example: patient registration at my clinic is still done in a paper book and names get doubled. I want patients to take a queue number from their phones.",
    users: "Who’s going to use it?", usersP: "For example: patients, 6 front-desk staff",
    refs: "Any example or old system?", refsP: "For example: a link to a site you like, or \"we still use Excel\"",
    s2: "What should it become?",
    s2f: "Which features?",
    other: "Other features", otherP: "Write anything that isn’t on the list",
    s3: "When, and roughly how much?",
    deadline: "When do you need it?", deadlineP: "For example: before the new school year",
    budget: "Rough budget", unsure: "Not sure yet", fits: "fits the estimate",
    fit: { under: "Below the estimate. No worries, I’ll suggest a version that fits, or split it into stages.", within: "Fits the estimate.", over: "Above the estimate. The price is still worked out from the actual work." },
    s4: "Where should the proposal go?",
    name: "Name", email: "Email", org: "Organisation or business", phone: "WhatsApp",
    opt: "(optional)",
    next: "Next", back: "Back", send: "Send the idea", sending: "Sending...",
    e1: "Tell me a bit more, one or two sentences is enough.", e2: "Pick one first.", e4: "Fill in your name and a valid email first.",
    draft: "Project draft", notSent: "Not sent yet", sentSt: "Sent, being read",
    made: "Type and features", noSvc: "Pick a type in step 2 and the rough cost shows up here.",
    rough: "Rough estimate", weeks: "weeks", paidIn: "paid in", t3: "3 parts (30/40/30)", t2: "2 parts (50/50)",
    r: { idea: "Idea", other: "Other features", users: "Users", refs: "Example", when: "Timing", budget: "Budget", who: "Send to" },
    empty: "not filled in", edit: "Edit",
    note: "A rough estimate, not including domain and hosting. The exact number is in the proposal.",
    bar: "Estimate", barSent: "Draft sent", open: "View draft", close: "Close",
    okT: (n: string) => (n ? `Got it, thanks ${n}.` : "Got it, thanks."),
    okB: (e: string) => [`I’ll read it first, then reply to `, e, ` within 24 hours. The link to your project page is in that email too.`],
    okL: "Open project page", again: "Send another idea",
    jt: (a: number, b: number) => `Rp ${a}–${b}M`,
  },
};

const EMPTY = { service: "", users: "", features: [] as string[], featuresOther: "", refs: "", deadline: "", budget: "", name: "", email: "", org: "", phone: "" };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type ErrKey = "" | "e1" | "e2" | "e4";
// Scroll halus, kecuali pengguna minta gerakan dikurangi.
export const smooth = (): ScrollBehavior => (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

export default function IntakeSteps({ L, catalog, goals, setGoals, jump }: { L: L; catalog: Catalog; goals: string; setGoals: (s: string) => void; jump: number }) {
  const SERVICES = catalog.services;
  const FEATURES = catalog.features;
  const c = C[L];
  const [state, action, pending] = useActionState<ClientResult | null, FormData>(submitIntake, null);
  const [dismissed, setDismissed] = useState<ClientResult | null>(null);
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  // Disimpan sebagai kunci, bukan teks, supaya pesannya ikut ganti bahasa.
  const [err, setErr] = useState<ErrKey>("");
  const [drafOpen, setDrafOpen] = useState(false);
  const [v, setV] = useState(EMPTY);
  const top = useRef<HTMLDivElement>(null);
  const stepRef = useRef<HTMLDivElement>(null);
  // Ide yang benar-benar terkirim; kotak ide di atas masih bisa diketik setelahnya.
  const sentGoals = useRef("");

  const set = (k: keyof typeof v, val: string) => {
    setV((o) => ({ ...o, [k]: val }));
    if (err) setErr("");
  };
  const sent = Boolean(state?.ok && state.data && state !== dismissed);
  const serverErr = state && !state.ok && state !== dismissed ? state.error : "";
  const last = step === 3;

  const est = estimate(v.service, v.features);
  const svc = SERVICES.find((s) => s.k === v.service);
  const chosen = FEATURES.filter((f) => v.features.includes(f.k));
  const band = v.budget && v.budget !== BUDGET_UNSURE ? budgetOf(v.budget) : null;
  const fit = band && est ? budgetFitEstimate(band, est) : null;
  const total = est ? c.jt(est.min, est.max) : "";

  function check(i: number): ErrKey {
    if (i === 0 && goals.trim().length < 15) return "e1";
    if (i === 1 && !v.service) return "e2";
    if (i === 3 && (!v.name.trim() || !EMAIL.test(v.email.trim()))) return "e4";
    return "";
  }

  // Ide diperbaiki dari kotak di atas: pesan "ceritain sedikit lagi" ikut hilang.
  useEffect(() => {
    setErr((e) => (e === "e1" ? "" : e));
  }, [goals]);

  function go(to: number, scroll = true) {
    if (to > step) {
      for (let i = step; i < to; i++) {
        const m = check(i);
        if (m) {
          setStep(i);
          setReached((r) => Math.max(r, i));
          setErr(m);
          return;
        }
      }
    }
    setErr("");
    setStep(to);
    setReached((r) => Math.max(r, to));
    setDrafOpen(false);
    if (scroll) top.current?.scrollIntoView({ block: "nearest", behavior: smooth() });
  }

  // Tombol "Lanjut ke detail" di kotak ide: ide yang cukup langsung ke langkah jenis,
  // ide yang kurang berhenti di langkah 1 dengan pesan.
  useEffect(() => {
    if (!jump || sent) return;
    const m = check(0);
    if (m) {
      setStep(0);
      setErr(m);
    } else if (step === 0) {
      go(1, false);
    }
    // Fokus ikut pindah ke form, supaya pengguna keyboard dan pembaca layar tidak tertinggal di kotak ide.
    requestAnimationFrame(() => stepRef.current?.focus({ preventScroll: true }));
    // Hanya bereaksi pada klik tombol di kotak ide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jump]);

  function reset() {
    setDismissed(state);
    setStep(0);
    setReached(0);
    setErr("");
    setDrafOpen(false);
    setV(EMPTY);
    setGoals("");
    setTimeout(() => stepRef.current?.focus({ preventScroll: true }), 0);
  }

  const toggle = (k: string) => setV((o) => ({ ...o, features: o.features.includes(k) ? o.features.filter((x) => x !== k) : [...o.features, k] }));
  const canEdit = (i: number) => !sent && i <= reached && i !== step;
  const idea = (sent ? sentGoals.current : goals).trim();
  const ideaChars = Array.from(idea);
  const rows: { label: string; val: string; to: number; note?: string; hl?: boolean }[] = [
    { label: c.r.idea, val: ideaChars.length > 160 ? ideaChars.slice(0, 157).join("") + "…" : idea, to: 0, hl: true },
    { label: c.r.users, val: v.users.trim(), to: 0 },
    { label: c.r.refs, val: v.refs.trim(), to: 0 },
    ...(v.featuresOther.trim() ? [{ label: c.r.other, val: v.featuresOther.trim(), to: 1 }] : []),
    { label: c.r.when, val: v.deadline.trim(), to: 2 },
    { label: c.r.budget, val: v.budget === BUDGET_UNSURE ? c.unsure : band ? band[L] : "", to: 2, note: fit ? c.fit[fit] : "" },
    { label: c.r.who, val: [v.name.trim(), v.email.trim(), v.org.trim()].filter(Boolean).join(" · "), to: 3 },
  ];
  const firstName = (state?.ok ? state.data?.name ?? "" : "").trim().split(" ")[0];
  const row = (r: (typeof rows)[number]) => (
    <div className="dr-row" key={r.label}>
      <div className="dr-lbl">
        <span>{r.label}</span>
        {canEdit(r.to) ? (
          <button type="button" onClick={() => go(r.to)}>
            {c.edit}
          </button>
        ) : null}
      </div>
      <div className={r.val ? "dr-val" : "dr-val mt"}>{r.val ? r.hl ? <span className="hl">{r.val}</span> : r.val : c.empty}</div>
      {r.note ? <div className="dr-note">{r.note}</div> : null}
    </div>
  );

  return (
    <div className="fm">
      <div className="fm-main card4" ref={top}>
        {sent && state?.ok ? (
          <div role="status" className="fm-sent">
            <h3>{c.okT(firstName)}</h3>
            <p>
              {c.okB("")[0]}
              <strong>{state.data?.email}</strong>
              {c.okB("")[2]}
            </p>
            <div className="fm-sent-act">
              {state.data?.token ? (
                <a className="b4 lg" href={`/p/${state.data.token}`}>
                  {c.okL}
                </a>
              ) : null}
              <button type="button" className="lnk4" onClick={reset}>
                {c.again}
              </button>
            </div>
          </div>
        ) : (
          <form
            action={action}
            noValidate
            key={dismissed ? "again" : "first"}
            onSubmit={(e) => {
              const m = [0, 1, 3].find((i) => check(i));
              if (m !== undefined) {
                e.preventDefault();
                setStep(m);
                setErr(check(m));
              } else {
                sentGoals.current = goals;
              }
            }}
            onKeyDown={(e) => {
              const t = e.target as HTMLElement;
              if (e.key === "Enter" && t.tagName === "INPUT" && (t as HTMLInputElement).type !== "radio" && (t as HTMLInputElement).type !== "checkbox") {
                // Di langkah terakhir Enter mengirim form seperti biasa.
                if (!last) {
                  e.preventDefault();
                  go(step + 1);
                }
              }
            }}
          >
            <input type="hidden" name="lang" value={L} />
            <input type="hidden" name="service" value={v.service} />
            <input type="hidden" name="goals" value={goals} />
            <input type="hidden" name="users" value={v.users} />
            {v.features.map((f) => (
              <input key={f} type="hidden" name="features" value={f} />
            ))}
            <input type="hidden" name="featuresOther" value={v.featuresOther} />
            <input type="hidden" name="refs" value={v.refs} />
            <input type="hidden" name="deadline" value={v.deadline} />
            <input type="hidden" name="budget" value={v.budget} />
            <input type="hidden" name="name" value={v.name} />
            <input type="hidden" name="email" value={v.email} />
            <input type="hidden" name="org" value={v.org} />
            <input type="hidden" name="phone" value={v.phone} />
            <div className="hp" aria-hidden="true">
              <label>
                Website
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>

            <ol className="fm-nav" aria-label={c.nav}>
              {c.steps.map((t, i) => (
                <li key={t}>
                  <button
                    type="button"
                    disabled={i > reached}
                    aria-current={i === step ? "step" : undefined}
                    className={i === step ? "cur" : i <= reached ? "seen" : undefined}
                    onClick={() => go(i)}
                  >
                    <span className="fm-nav-n">{i + 1}</span>
                    {t}
                  </button>
                </li>
              ))}
            </ol>

            <div className="fm-step" ref={stepRef} tabIndex={-1} aria-label={c.steps[step]}>
            {step === 0 && (
              <>
                <h3 className="fm-h">{c.s1}</h3>
                <label className="fm-lb">
                  {c.goals}
                  <textarea className="fm-in" rows={5} maxLength={3000} value={goals} onChange={(e) => setGoals(e.target.value)} placeholder={c.goalsP} />
                </label>
                <label className="fm-lb">
                  {c.users} <small>{c.opt}</small>
                  <input className="fm-in" value={v.users} maxLength={400} onChange={(e) => set("users", e.target.value)} placeholder={c.usersP} />
                </label>
                <label className="fm-lb">
                  {c.refs} <small>{c.opt}</small>
                  <textarea className="fm-in" rows={2} maxLength={1500} value={v.refs} onChange={(e) => set("refs", e.target.value)} placeholder={c.refsP} />
                </label>
              </>
            )}

            {step === 1 && (
              <>
                <fieldset>
                  <legend className="fm-h">{c.s2}</legend>
                  {SERVICES.map((s) => {
                    const w = svcWeight(s.k);
                    return (
                      <label className={`fm-opt${v.service === s.k ? " on" : ""}`} key={s.k}>
                        <input type="radio" name="svc-pick" checked={v.service === s.k} onChange={() => set("service", s.k)} />
                        <span className="fm-opt-tx">
                          <strong>{s[L]}</strong>
                          <span>{L === "id" ? s.hid : s.hen}</span>
                        </span>
                        <span className="fm-opt-p num">{c.jt(w.min, w.max)}</span>
                      </label>
                    );
                  })}
                </fieldset>
                {v.service ? (
                  <>
                    <fieldset className="fm-gap">
                      <legend className="fm-h">{c.s2f}</legend>
                      {FEATURES.map((f) => {
                        const w = featWeight(f.k);
                        return (
                          <label className={`fm-opt sm${v.features.includes(f.k) ? " on" : ""}`} key={f.k}>
                            <input type="checkbox" checked={v.features.includes(f.k)} onChange={() => toggle(f.k)} />
                            <span className="fm-opt-tx">{f[L]}</span>
                            <span className="fm-opt-p num">+ {c.jt(w.min, w.max)}</span>
                          </label>
                        );
                      })}
                    </fieldset>
                    <label className="fm-lb fm-gap-s">
                      {c.other} <small>{c.opt}</small>
                      <textarea className="fm-in" rows={2} maxLength={1500} value={v.featuresOther} onChange={(e) => set("featuresOther", e.target.value)} placeholder={c.otherP} />
                    </label>
                  </>
                ) : null}
              </>
            )}

            {step === 2 && (
              <>
                <h3 className="fm-h">{c.s3}</h3>
                <label className="fm-lb">
                  {c.deadline} <small>{c.opt}</small>
                  <input className="fm-in" value={v.deadline} maxLength={160} onChange={(e) => set("deadline", e.target.value)} placeholder={c.deadlineP} />
                </label>
                <fieldset>
                  <legend className="fm-lb fm-leg">
                    {c.budget} <small>{c.opt}</small>
                  </legend>
                  <div className="fm-chips">
                    {[...catalog.budgets.map((b) => ({ key: b.key, label: b[L], fits: est ? budgetFitEstimate(b, est) === "within" : false })), { key: BUDGET_UNSURE, label: c.unsure, fits: false }].map((b) => (
                      <label className={`fm-chip${v.budget === b.key ? " on" : ""}`} key={b.key}>
                        <input type="radio" name="budget-pick" checked={v.budget === b.key} onChange={() => set("budget", b.key)} />
                        <span>{b.label}</span>
                        {b.fits ? <span className="fm-fits">{c.fits}</span> : null}
                      </label>
                    ))}
                  </div>
                </fieldset>
                {fit ? (
                  <p className="fm-fit" aria-live="polite">
                    {c.fit[fit]}
                  </p>
                ) : null}
              </>
            )}

            {step === 3 && (
              <>
                <h3 className="fm-h">{c.s4}</h3>
                <div className="fm-two">
                  <label className="fm-lb">
                    {c.name}
                    <input className="fm-in" autoComplete="name" maxLength={120} value={v.name} onChange={(e) => set("name", e.target.value)} />
                  </label>
                  <label className="fm-lb">
                    {c.email}
                    <input className="fm-in" type="email" autoComplete="email" maxLength={160} value={v.email} onChange={(e) => set("email", e.target.value)} />
                  </label>
                  <label className="fm-lb">
                    {c.org} <small>{c.opt}</small>
                    <input className="fm-in" autoComplete="organization" maxLength={160} value={v.org} onChange={(e) => set("org", e.target.value)} />
                  </label>
                  <label className="fm-lb">
                    {c.phone} <small>{c.opt}</small>
                    <input className="fm-in" type="tel" autoComplete="tel" maxLength={40} value={v.phone} onChange={(e) => set("phone", e.target.value)} />
                  </label>
                </div>
              </>
            )}

            </div>

            {err || (last && serverErr) ? (
              <p className="fm-err" role="alert">
                {err ? c[err] : serverErr}
              </p>
            ) : null}

            <div className="fm-foot">
              {step > 0 ? (
                <button type="button" className="b4 ghost" onClick={() => go(step - 1)}>
                  {c.back}
                </button>
              ) : (
                <span />
              )}
              {last ? (
                <button key="send" type="submit" className="b4" disabled={pending}>
                  {pending ? c.sending : c.send}
                </button>
              ) : (
                <button key="next" type="button" className="b4" onClick={() => go(step + 1)}>
                  {c.next}
                </button>
              )}
            </div>
          </form>
        )}
      </div>

      <aside className="dr card4" data-open={drafOpen ? "true" : "false"} aria-label={c.draft}>
        <button type="button" className="dr-tg" aria-expanded={drafOpen} onClick={() => setDrafOpen((o) => !o)}>
          <strong>{sent ? c.barSent : est ? `${c.bar} ${total}` : c.draft}</strong>
          <span>{drafOpen ? c.close : c.open}</span>
        </button>
        <div className="dr-body">
          <div className="dr-head">
            <h3>{c.draft}</h3>
            <span className={sent ? "sent4" : undefined}>{sent ? c.sentSt : c.notSent}</span>
          </div>

          {row(rows[0])}

          <div className="dr-row">
            <div className="dr-lbl">
              <span>{c.made}</span>
              {canEdit(1) ? (
                <button type="button" onClick={() => go(1)}>
                  {c.edit}
                </button>
              ) : null}
            </div>
            {est && svc ? (
              <>
                <div className="dr-line">
                  <span>{svc[L]}</span>
                  <span className="num">{c.jt(svcWeight(svc.k).min, svcWeight(svc.k).max)}</span>
                </div>
                {chosen.map((f) => (
                  <div className="dr-line" key={f.k}>
                    <span>{f[L]}</span>
                    <span className="num">{c.jt(featWeight(f.k).min, featWeight(f.k).max)}</span>
                  </div>
                ))}
                <div className="dr-est" aria-live="polite">
                  <span className="dr-sm">{c.rough}</span>
                  <span className="dr-total num">{total}</span>
                  <span>
                    {est.wMin}–{est.wMax} {c.weeks}, {c.paidIn} {est.terms === 3 ? c.t3 : c.t2}
                  </span>
                </div>
              </>
            ) : (
              <p className="dr-empty">{c.noSvc}</p>
            )}
          </div>

          {rows.slice(1).map(row)}

          <p className="dr-foot">{c.note}</p>
        </div>
      </aside>
    </div>
  );
}
