"use client";
import { useEffect, useState } from "react";
import { ITEMS, T } from "./copy";
import type { Catalog } from "@/lib/catalog";
import type { IntakeSettings, SiteSettings } from "@/lib/types";
import IntakeSteps, { smooth } from "./IntakeSteps";

type L = "id" | "en";

function Logo({ h = 44 }: { h?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt="iqbalabs.id" src="/logo.png" width={Math.round(h * 3.12)} height={h} style={{ height: h, width: "auto" }} />;
}

// Tangkapan layar karya. Isi dengan path di folder public, mis. "/karya/simpeg.png".
// Kalau kosong, karya tampil tanpa gambar.
const SHOTS: (string | undefined)[] = [undefined, undefined];

export default function Landing({ site, intake, catalog, initialLang = "id" }: { site: SiteSettings; intake: IntakeSettings; catalog: Catalog; initialLang?: L }) {
  const [L, setL] = useState<L>(initialLang);
  const [openFaq, setOpenFaq] = useState<number>(-1);
  const [goals, setGoals] = useState("");
  const [jump, setJump] = useState(0);
  const [exTab, setExTab] = useState(0);

  const d = T[L];
  const rp = (n: number) => "Rp " + n.toLocaleString(L === "id" ? "id-ID" : "en-US");
  const wa = site.whatsapp.replace(/\D/g, "");
  const waHref = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(d.waMsg)}` : "";
  const tiers = site.priceShow ? site.tiers.filter((t) => t.name[L] || t.name.id) : [];
  const jt = (n: number) => (n / 1e6).toLocaleString(L === "id" ? "id-ID" : "en-US", { maximumFractionDigits: 1 });
  const range = (t: SiteSettings["tiers"][number]) =>
    t.to > 0 && t.to !== t.from ? `Rp ${jt(t.from)} – ${jt(t.to)} ${d.pJt}` : t.to === 0 ? `${d.pFrom} Rp ${jt(t.from)} ${d.pJt}` : `Rp ${jt(t.from)} ${d.pJt}`;

  useEffect(() => {
    document.documentElement.lang = L;
  }, [L]);

  const persistLangCookies = (l: L) => {
    const domainAttr =
      typeof window !== "undefined" && window.location.hostname.endsWith("iqbalabs.id")
        ? "; domain=.iqbalabs.id"
        : "";
    document.cookie = `studio-lang=${l}; path=/; max-age=31536000; samesite=lax`;
    document.cookie = `iqbalabs-lang=${l}; path=/; max-age=31536000; samesite=lax${domainAttr}`;
  };

  useEffect(() => {
    try {
      const qLang = new URLSearchParams(window.location.search).get("lang");
      if (qLang === "en" || qLang === "id") {
        setL(qLang);
        localStorage.setItem("studio-lang", qLang);
        persistLangCookies(qLang);
        return;
      }
      const sharedMatch = document.cookie.match(/(?:^|;\s*)iqbalabs-lang=(en|id)/);
      if (sharedMatch) {
        const shared = sharedMatch[1] as L;
        setL(shared);
        localStorage.setItem("studio-lang", shared);
        return;
      }
      const saved = localStorage.getItem("studio-lang");
      if (saved === "en" || saved === "id") setL(saved);
    } catch {}
  }, []);

  const pick = (l: L) => {
    setL(l);
    try {
      localStorage.setItem("studio-lang", l);
    } catch {}
    persistLangCookies(l);
  };

  const toDetail = () => {
    setJump((j) => j + 1);
    document.getElementById("mulai")?.scrollIntoView({ behavior: smooth(), block: "start" });
  };

  const showExample = (tab: number) => {
    setExTab(tab);
    document.getElementById("contoh")?.scrollIntoView({ behavior: smooth(), block: "start" });
  };

  const sub = ITEMS.reduce((a, b) => a + b, 0);
  const ppn = Math.round(sub * 0.11);
  const tot = sub + ppn;
  const pc = [0.3, 0.4, 0.3];
  const amt = pc.map((p) => Math.round(tot * p));

  return (
    <div className="lp lp4">
      <header className="hd4">
        <div className="w hd4-bar">
          <a className="hd4-logo" href="#ide" aria-label="iqbalabs.id">
            <Logo />
          </a>
          <nav className="hd4-nav" aria-label="Menu">
            <a href="#cara">{d.navCara}</a>
            <a href="#karya">{d.navKarya}</a>
            {tiers.length ? <a href="#biaya">{d.navP}</a> : null}
            <a href="#tanya">{d.navTanya}</a>
          </nav>
          <div className="hd4-switch" role="group" aria-label="Switch site between Portfolio and Studio">
            <a href={`https://iqbalabs.id/${L}`}>Portfolio</a>
            <span aria-current="page">
              <i className="hd4-switch-dot" aria-hidden="true" />
              Studio
            </span>
          </div>
          <div className="hd4-lang" role="group" aria-label="Bahasa / Language">
            {(["id", "en"] as L[]).map((l) => (
              <button key={l} type="button" aria-pressed={L === l} onClick={() => pick(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          <a className="b4" href={intake.open ? "#ide" : "#karya"}>
            {intake.open ? d.cta : d.navKarya}
          </a>
        </div>
      </header>

      <main className="w">
        <section className="idea" id="ide">
          <h1>
            <Marked text={d.h1} mark={d.h1Hl} />
          </h1>
          <div className="idea-row">
            <div className="idea-side">
              <p className="idea-lede">{d.lede}</p>
              {intake.open ? (
                <p className="idea-hint" aria-hidden="true">
                  {d.padHint}
                  <svg width="64" height="28" viewBox="0 0 64 28">
                    <path d="M2 20 C 18 4, 36 26, 58 10 M48 6 L59 10 L52 19" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </p>
              ) : null}
            </div>
            {intake.open ? (
              <div className="idea-col">
                <div className="card4 pad tape">
                  <label className="pad-lb" htmlFor="idea-pad">
                    {d.ideaLabel}
                  </label>
                  <textarea id="idea-pad" rows={5} maxLength={3000} value={goals} onChange={(e) => setGoals(e.target.value)} placeholder={d.ideaPh} />
                  <div className="pad-foot">
                    <div className="pad-ex">
                      <span>{d.ideasL}</span>
                      {d.ideas.map((x) => (
                        <button key={x[0]} type="button" className="chip4" onClick={() => setGoals((g) => (g.trim() ? g : x[1]))}>
                          {x[0]}
                        </button>
                      ))}
                    </div>
                    <button type="button" className="b4 lg" onClick={toDetail}>
                      {d.next}
                    </button>
                  </div>
                </div>
                <p className="muted idea-note">
                  {d.reply}
                  {waHref ? (
                    <>
                      {" "}
                      <a href={waHref} target="_blank" rel="noopener">
                        {d.wa}
                      </a>
                    </>
                  ) : null}
                </p>
              </div>
            ) : (
              <div className="idea-col">
                <div className="card4 pad closed4 tape" role="status">
                  <p className="closed4-t">{d.closed}</p>
                  {intake.closedNote[L] ? <p className="muted">{intake.closedNote[L]}</p> : null}
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="sec4" id="cara">
          <h2>{d.cT}</h2>
          <ol className="stages">
            {d.stages.map((s, i) => (
              <li key={i} className="card4 stage">
                <h3>
                  <span className="stage-n">{i + 1}</span>
                  {s[0]}
                </h3>
                <p className="stage-b">{i === 0 ? <span className="hl">{s[1]}</span> : s[1]}</p>
                {i === 3 ? (
                  <span className="stage-bar" aria-hidden="true">
                    <i />
                  </span>
                ) : null}
                {i === 2 || i === 3 ? (
                  <button type="button" className="lnk4" onClick={() => showExample(i - 2)}>
                    {i === 2 ? d.seeProp : d.seeProj}
                  </button>
                ) : null}
                <p className="stage-note">{s[2]}</p>
              </li>
            ))}
          </ol>
          <Example L={L} tab={exTab} setTab={setExTab} rp={rp} sub={sub} ppn={ppn} tot={tot} pc={pc} amt={amt} />
        </section>

        <section className="sec4" id="karya">
          <h2>{d.wT}</h2>
          <div className="works">
            {d.works.map((w, i) => (
              <article className="card4 work4 tape" key={w[0]}>
                {SHOTS[i] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="work4-shot" src={SHOTS[i]} alt={w[0]} loading="lazy" />
                ) : null}
                <h3>{w[0]}</h3>
                <p>{w[1]}</p>
              </article>
            ))}
          </div>
          <p className="more4">
            <a href="https://iqbalabs.id" target="_blank" rel="noopener">
              {d.more}
            </a>
          </p>
        </section>

        {tiers.length ? (
          <section className="sec4" id="biaya">
            <h2>{d.pT}</h2>
            <ul className="card4 tiers4">
              {tiers.map((t) => (
                <li key={t.id}>
                  <div>
                    <strong>{t.name[L] || t.name.id}</strong>
                    {t.desc[L] || t.desc.id ? <span className="muted">{t.desc[L] || t.desc.id}</span> : null}
                  </div>
                  <span className="num tiers4-p">{range(t)}</span>
                </li>
              ))}
            </ul>
            <p className="muted">{site.priceNote[L] || d.pDef}</p>
          </section>
        ) : null}

        {intake.open ? (
          <section className="sec4" id="mulai">
            <h2>{d.mT}</h2>
            <p className="sec4-lead">{d.mS}</p>
            <IntakeSteps L={L} catalog={catalog} goals={goals} setGoals={setGoals} jump={jump} />
          </section>
        ) : null}

        <section className="sec4" id="tanya">
          <h2>{d.fT}</h2>
          <div className="faq4">
            {d.fq.map((q, i) => {
              const open = openFaq === i;
              return (
                <div className="faq4-item" key={i}>
                  <button type="button" aria-expanded={open} aria-controls={`fq${i}`} onClick={() => setOpenFaq(open ? -1 : i)}>
                    <span>{q[0]}</span>
                    <span aria-hidden="true" className="faq4-ic">
                      {open ? "−" : "+"}
                    </span>
                  </button>
                  <p id={`fq${i}`} hidden={!open}>
                    {q[1]}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="ft4">
        <div className="w">
          <span>© {new Date().getFullYear()} Studio Iqbalabs</span>
          <a href="https://iqbalabs.id" target="_blank" rel="noopener">
            iqbalabs.id
          </a>
        </div>
      </footer>
    </div>
  );
}

/** Judul dengan satu bagian distabilo. Kalau bagian itu tidak ketemu, judul tampil apa adanya. */
function Marked({ text, mark }: { text: string; mark: string }) {
  const i = mark ? text.indexOf(mark) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <span className="hl">{mark}</span>
      {text.slice(i + mark.length)}
    </>
  );
}

function Example({ L, tab, setTab, rp, sub, ppn, tot, pc, amt }: { L: L; tab: number; setTab: (n: number) => void; rp: (n: number) => string; sub: number; ppn: number; tot: number; pc: number[]; amt: number[] }) {
  const d = T[L];
  const [demo, setDemo] = useState(false);
  const tabs = [d.tab0, d.tab1];
  const notes = tab === 0 ? d.nA : d.nB;
  return (
    <div className="ex4" id="contoh" aria-label={d.exLabel} role="region">
      <div className="ex4-head">
        <div className="ex4-tabs" role="tablist" aria-label={d.exLabel}>
          {tabs.map((t, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              id={`tb${i}`}
              aria-controls={`pv${i}`}
              aria-selected={tab === i}
              tabIndex={tab === i ? 0 : -1}
              onClick={() => setTab(i)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                  const n = 1 - i;
                  setTab(n);
                  document.getElementById(`tb${n}`)?.focus();
                }
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <p className="muted">{d.exNote}</p>
      </div>

      <div className="ex4-body">
        <div className="ex4-notes">
          {notes.map((n, i) => (
            <p key={i}>
              <strong>{n[0]}</strong>
              {n[1]}
            </p>
          ))}
        </div>

        {tab === 0 ? (
          <article className="card4 doc4 tape" id="pv0" role="tabpanel" aria-labelledby="tb0">
            <div className="doc4-lh">
              <Logo h={40} />
              <div className="num">
                {d.pNo} IQ-2026-031
                <br />
                {d.pDate} {d.pDateV}
                <br />
                {d.pValid} {d.pValidV}
              </div>
            </div>
            <h3 className="doc4-t">{d.pTitle}</h3>
            <p className="doc4-for">{d.pFor}</p>
            <p className="doc4-sum">{d.pSum}</p>
            <div className="doc4-row doc4-th">
              <span>{d.thW}</span>
              <span>{d.thC}</span>
            </div>
            {d.items.map((it, i) => (
              <div className="doc4-row" key={i}>
                <div>
                  <strong>{it[0]}</strong>
                  <span className="doc4-note">{it[1]}</span>
                </div>
                <span className="num">{rp(ITEMS[i])}</span>
              </div>
            ))}
            <div className="doc4-row plain">
              <span>{d.sub}</span>
              <span className="num">{rp(sub)}</span>
            </div>
            <div className="doc4-row plain">
              <span>{d.ppn}</span>
              <span className="num">{rp(ppn)}</span>
            </div>
            <div className="doc4-tot">
              <span>{d.tot}</span>
              <span className="num">{rp(tot)}</span>
            </div>
            <h4>{d.pPayT}</h4>
            {d.terms.map((t, i) => (
              <div className="doc4-row" key={i}>
                <span>
                  {pc[i] * 100}% {t}
                </span>
                <span className="num">{rp(amt[i])}</span>
              </div>
            ))}
            <h4>{d.pOutT}</h4>
            <ul>
              {d.out.map((o, i) => (
                <li key={i}>{o}</li>
              ))}
            </ul>
            <div className="doc4-act">
              <button type="button" className="b4" onClick={() => setDemo(true)}>
                {d.approve}
              </button>
              <button type="button" className="b4 ghost" onClick={() => setDemo(true)}>
                {d.revise}
              </button>
              <span role="status" className="muted">
                {demo ? d.demo : ""}
              </span>
            </div>
          </article>
        ) : (
          <ProjectPreview L={L} rp={rp} pc={pc} amt={amt} />
        )}
      </div>
    </div>
  );
}

/** Contoh halaman project. Susunan dan kelasnya sama dengan ClientView (/p/[token]) supaya tampilannya ikut aturan client.css. */
function ProjectPreview({ L, rp, pc, amt }: { L: L; rp: (n: number) => string; pc: number[]; amt: number[] }) {
  const d = T[L];
  const url = "studio.iqbalabs.id/p/mitra-sehat-7kq2";
  const cur = 2;
  return (
    <div className="cpv-frame" id="pv1" role="tabpanel" aria-labelledby="tb1">
      <div className="cpv-url" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24">
          <rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
        {url}
      </div>
      <div className="cpv">
        <header className="top">
          <div className="bar">
            <Logo h={30} />
            <span className="cpl">{d.pvPage}</span>
            <span className="sp" />
            <div className="lang" aria-hidden="true">
              <span className={L === "id" ? "on" : undefined}>ID</span>
              <span className={L === "en" ? "on" : undefined}>EN</span>
            </div>
          </div>
        </header>
        <div className="cpw">
          <div className="cp4-head">
            <span className="tag blue">{d.pvTag}</span>
            <h3 className="cph">{d.tTitle}</h3>
            <p className="url">{url}</p>
          </div>
          <div className="cp4-grid">
            <div className="sheet">
              <div className="now">
                <p className="nl">{d.pvNowL}</p>
                <p className="nt">{d.pvNowT}</p>
                <p className="na">
                  <span>{d.pvAskL}</span>
                  {d.pvAsk}
                </p>
              </div>
              <h4>{d.tPayT}</h4>
              <table className="num pays">
                <tbody>
                  {pc.map((x, i) => (
                    <tr key={i}>
                      <td>
                        {d.pvTerm} {i + 1}
                        <small>{d.terms[i]}</small>
                      </td>
                      <td className="r">{rp(amt[i])}</td>
                      <td className="r">{i === 0 ? <span className="tag paid">{d.pvPaid}</span> : <span className="tag">{d.pvNotYet}</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="cp4-side">
              <h4 className="tlh">{d.tMsT}</h4>
              <ol className="tlv">
                <li className="d">
                  <b>{d.pvOk}</b>
                  <small>{d.pvOkD}</small>
                </li>
                {d.ms.map((m, i) => (
                  <li key={i} className={i < cur ? "d" : i === cur ? "n" : ""}>
                    <b>{m[0]}</b>
                    <small>{i < cur ? `${d.pvDone} ${m[2]}` : i === cur ? m[2] : m[1]}</small>
                    {i === cur ? (
                      <div className="note">
                        <time>{d.pvNoteD}</time>
                        {m[3]}
                      </div>
                    ) : null}
                  </li>
                ))}
                <li>
                  <b>{d.pvHand}</b>
                  <small>{d.pvHandD}</small>
                </li>
              </ol>
            </div>
          </div>
          <p className="help">{d.pvHelp}</p>
        </div>
      </div>
    </div>
  );
}
