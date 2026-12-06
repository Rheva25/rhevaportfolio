"use client";
import { useEffect, useRef, useState } from "react";
import type { AgentRun, ChangeRequest, Expense, HoursEntry, Milestone, Payment } from "@/lib/types";
import type { ScopeCheck } from "@/lib/agents";
import { savedRun } from "@/lib/runs";
import { ScopeCheckBox } from "./AgentUi";
import { isOverdue, overdueDays } from "@/lib/flow";
import {
  addExpenseAction,
  cancelChangeAction,
  deleteExpenseAction,
  completeProjectAction,
  deleteHoursAction,
  draftMilestoneAction,
  estimateChangeAction,
  logHoursAction,
  postUpdateAction,
  recordPaymentAction,
  sendChangeAction,
  sendInvoiceAction,
  setMilestoneAction,
  startProjectAction,
  undoPaymentAction,
} from "@/app/actions/founder";
import { ActionButton, Msg, useRun } from "./ui";

const rp = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");
const dshort = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }) : "");
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

export function StartProject({ id, firstAmount, email }: { id: string; firstAmount: number; email: string }) {
  const [invoice, setInvoice] = useState(true);
  return (
    <div className="startbox">
      <label className="chk">
        <input type="checkbox" checked={invoice} onChange={(e) => setInvoice(e.target.checked)} />
        Sekalian kirim tagihan termin 1 ({rp(firstAmount)}) ke {email}
      </label>
      <ActionButton action={() => startProjectAction(id, invoice)} confirm={invoice ? `Mulai project dan kirim tagihan ${rp(firstAmount)}?` : "Mulai project sekarang?"} confirmLabel="Ya, mulai">
        Mulai project
      </ActionButton>
    </div>
  );
}

export function Milestones({ id, milestones, hours, aiDrafts }: { id: string; milestones: Milestone[]; hours: HoursEntry[]; aiDrafts: boolean }) {
  const [open, setOpen] = useState<{ id: string; kind: "mulai" | "selesai" } | null>(null);
  const [text, setText] = useState("");
  const [notes, setNotes] = useState("");
  const [email, setEmail] = useState(true);
  const [next, setNext] = useState(true);
  const draft = useRun();
  const save = useRun();

  const begin = (m: Milestone, kind: "mulai" | "selesai") => {
    setOpen({ id: m.id, kind });
    setText("");
    setNotes("");
    setEmail(true);
    setNext(true);
    if (aiDrafts) draft.run(() => draftMilestoneAction(id, m.id, kind, ""), (t) => setText(String(t ?? "")));
  };

  return (
    <ul className="ms">
      {milestones.map((m, i) => {
        const used = hours.filter((h) => h.milestoneId === m.id).reduce((a, h) => a + h.hours, 0);
        const st = m.status === "selesai" ? "d" : m.status === "jalan" ? "n" : "";
        const isOpen = open?.id === m.id;
        return (
          <li key={m.id}>
            <div className="msr">
              <span className={`dot ${st}`} />
              <div>
                <b>
                  {i + 1}. {m.title}
                </b>
                <p className="xs mut">
                  {m.status === "selesai" ? `Selesai ${dshort(m.doneAt)}` : m.status === "jalan" ? `Dikerjakan sejak ${dshort(m.startedAt)}` : "Belum mulai"} · {Math.round(used * 10) / 10} dari {m.estHours} jam
                  {used > m.estHours ? <span className="neg"> (lewat {Math.round((used - m.estHours) * 10) / 10} jam)</span> : null}
                </p>
              </div>
              <div className="acts">
                {m.status === "belum" ? (
                  <button type="button" className="btn sec sm" onClick={() => begin(m, "mulai")}>
                    Mulai
                  </button>
                ) : null}
                {m.status === "jalan" ? (
                  <button type="button" className="btn sm" onClick={() => begin(m, "selesai")}>
                    Tandai selesai
                  </button>
                ) : null}
                {m.status === "selesai" ? (
                  <ActionButton action={() => setMilestoneAction(id, m.id, "jalan", "", false, false)} className="btn sec sm" confirm="Kembalikan tahap ini ke 'dikerjakan'?" confirmLabel="Ya">
                    Buka lagi
                  </ActionButton>
                ) : null}
              </div>
            </div>
            {isOpen ? (
              <div className="inl">
                <h3>{open.kind === "selesai" ? "Kabar untuk client" : "Kabar mulai tahap ini"}</h3>
                {aiDrafts ? (
                  <div className="row2">
                    <input className="cell" placeholder="Catatan singkat untuk AI, misalnya: sudah bisa dicoba di alamat uji coba" value={notes} onChange={(e) => setNotes(e.target.value)} />
                    <button type="button" className="btn ai sm" disabled={draft.pending} onClick={() => draft.run(() => draftMilestoneAction(id, m.id, open.kind, notes), (t) => setText(String(t ?? "")))}>
                      {draft.pending ? "AI menulis..." : "Tulis ulang dengan AI"}
                    </button>
                  </div>
                ) : null}
                <textarea className="draft" value={text} onChange={(e) => setText(e.target.value)} placeholder={draft.pending ? "AI sedang menulis draf..." : "Tulis kabar untuk client (boleh dikosongkan)"} />
                <label className="chk">
                  <input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} /> Kirim juga lewat email
                </label>
                {open.kind === "selesai" && milestones[i + 1]?.status === "belum" ? (
                  <label className="chk">
                    <input type="checkbox" checked={next} onChange={(e) => setNext(e.target.checked)} /> Langsung mulai tahap berikutnya ({milestones[i + 1].title})
                  </label>
                ) : null}
                <div className="acts">
                  <button
                    type="button"
                    className="btn"
                    disabled={save.pending}
                    onClick={() => save.run(() => setMilestoneAction(id, m.id, open.kind === "selesai" ? "selesai" : "jalan", text, email && Boolean(text.trim()), next), () => setOpen(null))}
                  >
                    {save.pending ? "Menyimpan..." : open.kind === "selesai" ? (email && text.trim() ? "Selesai dan kirim kabar" : "Tandai selesai") : email && text.trim() ? "Mulai dan kirim kabar" : "Mulai tahap"}
                  </button>
                  <button type="button" className="btn sec" onClick={() => setOpen(null)}>
                    Batal
                  </button>
                </div>
                <Msg m={draft.msg?.ok === false ? draft.msg : null} />
                <Msg m={save.msg} />
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function Payments({ id, payments, milestones, email, hasBank, openFor }: { id: string; payments: Payment[]; milestones: Milestone[]; email: string; hasBank: boolean; openFor?: string }) {
  // openFor: dari kartu "Catat pembayaran" di dashboard, form termin itu langsung terbuka.
  const opened = payments.find((x) => x.id === openFor && x.status !== "lunas");
  const [rec, setRec] = useState<string | null>(opened?.id ?? null);
  const [amount, setAmount] = useState(opened?.amount ?? 0);
  // Form muncul di bawah tabel; tanpa ini form bisa terbuka di luar layar dan tombolnya terasa tidak bekerja.
  const formRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!rec) return;
    const el = formRef.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
    el.querySelector("input")?.focus({ preventScroll: true });
  }, [rec]);
  const [day, setDay] = useState(today());
  const [receipt, setReceipt] = useState(true);
  const r = useRun();
  const due = (x: Payment) => {
    if (x.changeId) return "Saat perubahan disetujui";
    if (x.trigger === null) return "Saat proposal disetujui";
    const m = milestones[x.trigger];
    if (!m) return "";
    return m.status === "selesai" ? `${m.title} sudah selesai` : `Setelah ${m.title.toLowerCase()} selesai`;
  };
  const canBill = (x: Payment) => {
    if (x.status !== "belum") return false;
    if (x.trigger === null) return true;
    return milestones[x.trigger]?.status === "selesai";
  };
  return (
    <>
      {!hasBank ? <p className="warnbox">Rekening belum diisi di Pengaturan, jadi email tagihan belum mencantumkan nomor rekening.</p> : null}
      <div className="tw">
        <table>
          <thead>
            <tr>
              <th>Termin</th>
              <th className="r">Jumlah</th>
              <th>Status</th>
              <th className="r" aria-label="Aksi" />
            </tr>
          </thead>
          <tbody>
            {payments.map((x) => (
              <tr key={x.id}>
                <td>
                  {x.label.split(",")[0]}
                  <small>{x.invoiceNo ? `${x.invoiceNo} · ` : ""}{due(x)}</small>
                </td>
                <td className="r">{rp(x.paidAmount ?? x.amount)}</td>
                <td>
                  {x.status === "lunas" ? (
                    <span className="pill p-ok">Lunas {dshort(x.paidAt)}</span>
                  ) : x.status === "ditagih" ? (
                    <>
                      <span className={`pill ${isOverdue(x) ? "p-bad" : "p-warn"}`}>{isOverdue(x) ? `Telat ${overdueDays(x)} hari` : `Ditagih ${dshort(x.invoicedAt)}`}</span>
                      {x.dueAt ? <small>Jatuh tempo {dshort(x.dueAt)}</small> : null}
                      {x.clientMarkedAt ? (
                        <small className="pos">
                          Client bilang sudah transfer {dshort(x.clientMarkedAt)}
                          {x.clientNote ? `: "${x.clientNote}"` : ""}
                        </small>
                      ) : null}
                    </>
                  ) : (
                    <span className="pill">{canBill(x) ? "Siap ditagih" : "Belum waktunya"}</span>
                  )}
                </td>
                <td className="r">
                  <span className="acts end">
                    {x.status === "belum" ? (
                      <ActionButton action={() => sendInvoiceAction(id, x.id)} className={`btn sm${canBill(x) ? "" : " sec"}`} confirm={`Kirim tagihan ${rp(x.amount)} ke ${email}?`} confirmLabel="Ya, kirim">
                        Kirim tagihan
                      </ActionButton>
                    ) : null}
                    {x.status === "ditagih" ? (
                      <>
                        <button
                          type="button"
                          className="btn sm"
                          onClick={() => {
                            setRec(x.id);
                            setAmount(x.amount);
                            setDay(today());
                          }}
                        >
                          Catat pembayaran
                        </button>
                        <ActionButton action={() => sendInvoiceAction(id, x.id)} className="btn sec sm" confirm={`Kirim ulang tagihan ke ${email}?`} confirmLabel="Ya, kirim">
                          Ingatkan
                        </ActionButton>
                      </>
                    ) : null}
                    {x.status === "belum" ? (
                      <button
                        type="button"
                        className="lnk"
                        onClick={() => {
                          setRec(x.id);
                          setAmount(x.amount);
                          setDay(today());
                        }}
                      >
                        Sudah dibayar
                      </button>
                    ) : null}
                    {x.status === "lunas" ? (
                      <ActionButton action={() => undoPaymentAction(id, x.id)} className="lnk" confirm="Batalkan catatan pembayaran ini?" confirmLabel="Ya, batalkan">
                        Batalkan
                      </ActionButton>
                    ) : null}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rec ? (
        <div className="inl" ref={formRef} role="region" aria-label="Form catat pembayaran">
          <h3>Catat pembayaran {payments.find((x) => x.id === rec)?.label.split(",")[0].toLowerCase()}</h3>
          <p className="sm mut">Cek dulu mutasi rekening. Uang hanya dicatat di sini, aplikasi tidak menarik atau memindahkan dana.</p>
          <div className="ctl">
            <label>
              Jumlah diterima
              <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value) || 0)} style={{ width: 150 }} />
            </label>
            <label>
              Tanggal
              <input type="date" value={day} onChange={(e) => setDay(e.target.value)} style={{ width: 160 }} />
            </label>
          </div>
          <label className="chk">
            <input type="checkbox" checked={receipt} onChange={(e) => setReceipt(e.target.checked)} /> Kirim tanda terima ke client
          </label>
          <div className="acts">
            <button type="button" className="btn" disabled={r.pending || amount <= 0} onClick={() => r.run(() => recordPaymentAction(id, rec, amount, day, receipt), () => setRec(null))}>
              {r.pending ? "Menyimpan..." : `Catat ${rp(amount)} sebagai lunas`}
            </button>
            <button type="button" className="btn sec" onClick={() => setRec(null)}>
              Batal
            </button>
          </div>
          <Msg m={r.msg} />
        </div>
      ) : null}
    </>
  );
}

export function Changes({ id, changes, rate, contingencyPct, ppnPct, email, runs }: { id: string; changes: ChangeRequest[]; rate: number; contingencyPct: number; ppnPct: number; email: string; runs?: Record<string, AgentRun> }) {
  if (!changes.length) return <p className="mut sm">Belum ada permintaan perubahan dari client.</p>;
  return (
    <ul className="chl">
      {changes.map((c) => (
        <ChangeRow key={c.id} id={id} c={c} rate={rate} contingencyPct={contingencyPct} ppnPct={ppnPct} email={email} runs={runs} />
      ))}
    </ul>
  );
}

const CH_LABEL: Record<string, [string, string]> = {
  baru: ["AI sedang menghitung", ""],
  dihitung: ["Perlu kamu cek", "p-warn"],
  dikirim: ["Menunggu client", "p-blue"],
  disetujui: ["Disetujui client", "p-ok"],
  ditolak_client: ["Ditolak client", "p-bad"],
  dibatalkan: ["Tidak dilanjutkan", ""],
};

function ChangeRow({ id, c, rate, contingencyPct, ppnPct, email, runs }: { id: string; c: ChangeRequest; rate: number; contingencyPct: number; ppnPct: number; email: string; runs?: Record<string, AgentRun> }) {
  const [title, setTitle] = useState(c.title ?? "");
  const [hours, setHours] = useState(c.hours ?? 0);
  const sub = Math.round(hours * rate * (1 + contingencyPct / 100));
  const total = sub + Math.round((sub * ppnPct) / 100);
  const editable = c.status === "dihitung" || c.status === "baru";
  return (
    <li>
      <div className="ch1">
        <b>{c.title ?? "Permintaan perubahan"}</b>
        <span className={`pill ${CH_LABEL[c.status][1]}`}>{CH_LABEL[c.status][0]}</span>
      </div>
      <blockquote>
        {c.text}
        <footer>Dari client, {dshort(c.at)}</footer>
      </blockquote>
      <ScopeCheckBox id={id} kind="perubahan" refId={c.id} saved={savedRun<ScopeCheck>(runs, `perubahan:${c.id}`)} />
      {c.aiNote ? (
        <div className="ainote">
          <span className="xs">Catatan AI{c.aiHours != null ? `, estimasi ${c.aiHours} jam` : ""}</span>
          <p className="sm">{c.aiNote}</p>
        </div>
      ) : null}
      {editable ? (
        <>
          <div className="ctl">
            <label>
              Nama perubahan
              <input className="cell" value={title} onChange={(e) => setTitle(e.target.value)} style={{ width: 240 }} />
            </label>
            <label>
              Jam
              <input type="number" value={hours} onChange={(e) => setHours(Number(e.target.value) || 0)} style={{ width: 80 }} />
            </label>
            <span>
              Harga untuk client <b>{rp(total)}</b> <span className="xs mut">(termasuk PPN)</span>
            </span>
          </div>
          <div className="acts">
            <ActionButton action={() => sendChangeAction(id, c.id, title, hours)} confirm={`Kirim harga ${rp(total)} untuk "${title}" ke ${email}?`} confirmLabel="Ya, kirim" disabled={!hours || !title.trim()}>
              Kirim harga ke client
            </ActionButton>
            {c.status === "baru" ? (
              <ActionButton action={() => estimateChangeAction(id, c.id)} className="btn ai sm">
                Hitung dengan AI
              </ActionButton>
            ) : null}
            <ActionButton action={() => cancelChangeAction(id, c.id)} className="btn sec sm" confirm="Tidak melanjutkan perubahan ini? Client tidak diberi tahu otomatis." confirmLabel="Ya">
              Tidak dilanjutkan
            </ActionButton>
          </div>
        </>
      ) : c.amount != null ? (
        <p className="sm">
          {c.hours} jam, <b>{rp(c.amount)}</b> termasuk PPN{c.sentAt ? `. Dikirim ${dshort(c.sentAt)}` : ""}
          {c.decidedAt && c.status !== "dikirim" ? `. Diputuskan ${dshort(c.decidedAt)}` : ""}.
        </p>
      ) : null}
    </li>
  );
}

export function Hours({ id, entries, milestones }: { id: string; entries: HoursEntry[]; milestones: Milestone[] }) {
  const cur = milestones.find((m) => m.status === "jalan")?.id ?? milestones[0]?.id ?? "";
  const [h, setH] = useState("");
  const [ms, setMs] = useState(cur);
  const [note, setNote] = useState("");
  const [day, setDay] = useState(today());
  const r = useRun();
  const title = (mid?: string) => milestones.find((m) => m.id === mid)?.title ?? "";
  return (
    <>
      <form
        className="hf"
        onSubmit={(e) => {
          e.preventDefault();
          r.run(() => logHoursAction(id, Number(h.replace(",", ".")), note, ms, day), () => (setH(""), setNote("")));
        }}
      >
        <div className="ctl">
          <label>
            Jam
            <input inputMode="decimal" value={h} onChange={(e) => setH(e.target.value)} style={{ width: 70 }} placeholder="3" />
          </label>
          <label>
            Tanggal
            <input type="date" value={day} onChange={(e) => setDay(e.target.value)} style={{ width: 150 }} />
          </label>
        </div>
        <select className="cell sel" value={ms} onChange={(e) => setMs(e.target.value)} aria-label="Tahap">
          {milestones.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>
        <input className="cell" placeholder="Dikerjakan apa (boleh dikosongkan)" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn sm" disabled={r.pending || !h}>
          Catat jam
        </button>
        <Msg m={r.msg?.ok === false ? r.msg : null} />
      </form>
      <ul className="plist">
        {entries.slice(0, 8).map((e) => (
          <li key={e.id}>
            <span>
              {e.note ?? title(e.milestoneId)}
              <small>
                {dshort(e.at)} · {title(e.milestoneId)}
              </small>
            </span>
            <span className="hx">
              <b>{e.hours} j</b>
              <ActionButton action={() => deleteHoursAction(id, e.id)} className="x" confirm="Hapus catatan jam ini?" confirmLabel="Hapus">
                ×
              </ActionButton>
            </span>
          </li>
        ))}
        {!entries.length ? <li className="mut">Belum ada jam yang dicatat.</li> : null}
      </ul>
    </>
  );
}

export function PostUpdate({ id }: { id: string }) {
  const [text, setText] = useState("");
  const [email, setEmail] = useState(true);
  const r = useRun();
  return (
    <div>
      <textarea className="draft" style={{ minHeight: 80 }} value={text} onChange={(e) => setText(e.target.value)} placeholder="Kabar umum untuk client, misalnya jadwal uji coba minggu depan." />
      <div className="acts" style={{ marginTop: 8 }}>
        <label className="chk">
          <input type="checkbox" checked={email} onChange={(e) => setEmail(e.target.checked)} /> Kirim lewat email
        </label>
        <button type="button" className="btn sm" disabled={r.pending || !text.trim()} onClick={() => r.run(() => postUpdateAction(id, text, email), () => setText(""))}>
          {r.pending ? "Menyimpan..." : "Tambahkan kabar"}
        </button>
      </div>
      <Msg m={r.msg} />
    </div>
  );
}

export function Complete({ id }: { id: string }) {
  return (
    <ActionButton action={() => completeProjectAction(id)} className="btn sec" confirm="Tandai project selesai? Semua tahap yang tersisa ikut ditandai selesai, dan termin terakhir jadi siap ditagih." confirmLabel="Ya, selesai">
      Tandai project selesai
    </ActionButton>
  );
}

export function Expenses({ id, expenses, net }: { id: string; expenses: Expense[]; net: number }) {
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("");
  const [cat, setCat] = useState("");
  const [day, setDay] = useState(today());
  const r = useRun();
  const total = expenses.reduce((a, e) => a + e.amount, 0);
  return (
    <>
      <form
        className="hf"
        onSubmit={(e) => {
          e.preventDefault();
          r.run(() => addExpenseAction(id, label, Number(amount.replace(/\D/g, "")), day, cat), () => (setLabel(""), setAmount(""), setCat("")));
        }}
      >
        <div className="ctl">
          <label>
            Jumlah (Rp)
            <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} style={{ width: 120 }} placeholder="150000" />
          </label>
          <label>
            Tanggal
            <input type="date" value={day} onChange={(e) => setDay(e.target.value)} style={{ width: 150 }} />
          </label>
        </div>
        <input className="cell" placeholder="Untuk apa (domain, hosting, tools, bantuan desain)" value={label} onChange={(e) => setLabel(e.target.value)} />
        <input className="cell" placeholder="Kategori (boleh dikosongkan)" value={cat} onChange={(e) => setCat(e.target.value)} style={{ maxWidth: 200 }} />
        <button className="btn sm" disabled={r.pending || !label || !amount}>
          Catat pengeluaran
        </button>
        <Msg m={r.msg?.ok === false ? r.msg : null} />
      </form>
      <ul className="plist">
        {expenses.map((e) => (
          <li key={e.id}>
            <span>
              {e.label}
              <small>
                {dshort(e.at)}
                {e.category ? ` · ${e.category}` : ""}
              </small>
            </span>
            <span className="hx">
              <b>{rp(e.amount)}</b>
              <ActionButton action={() => deleteExpenseAction(id, e.id)} className="x" confirm="Hapus catatan pengeluaran ini?" confirmLabel="Hapus">
                ×
              </ActionButton>
            </span>
          </li>
        ))}
        {!expenses.length ? <li className="mut">Belum ada pengeluaran yang dicatat.</li> : null}
      </ul>
      <p className="sm" style={{ marginTop: 10 }}>
        Uang masuk bersih (tanpa PPN) <b>{rp(net)}</b> dikurangi pengeluaran <b>{rp(total)}</b>: margin <b>{rp(net - total)}</b>.
      </p>
    </>
  );
}
