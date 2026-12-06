"use client";
import { useState } from "react";
import { agentMeta, type AgentId } from "@/lib/agentMeta";
import type { DesignState, MemberId, MemberRun } from "@/lib/rancang/types";
import { MEMBER_ORDER, memberText, planRun, staleMembers } from "@/lib/rancang/logic";
import { runMemberAction, saveAnswersAction, saveMemberEditAction } from "@/app/actions/rancang";
import { Msg, useRun } from "../ui";

type Status = "belum" | "kerja" | "selesai" | "basi" | "galat" | "mati";
const LABEL: Record<Status, [string, string]> = {
  belum: ["Belum jalan", ""],
  kerja: ["Lagi kerja…", "p-blue"],
  selesai: ["Selesai", "p-ok"],
  basi: ["Perlu diulang", "p-warn"],
  galat: ["Gagal", "p-bad"],
  mati: ["Dimatikan", ""],
};

const when = (iso: string) => new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

/** Lima anggota Unit Prompt Engineer. "Jalankan semua" memanggil mereka berurutan dari browser, satu aksi per anggota. */
export default function UnitPanel({ id, design, approved, off }: { id: string; design: DesignState; approved: boolean; off: AgentId[] }) {
  const [working, setWorking] = useState<MemberId | null>(null);
  const [errors, setErrors] = useState<Partial<Record<MemberId, string>>>({});
  const stale = staleMembers(design.runs);
  const hasBrief = Boolean(design.brief);

  const [confirm, setConfirm] = useState<{ list: MemberId[]; edited: MemberId[] } | null>(null);

  const runOne = async (m: MemberId) => {
    setWorking(m);
    setErrors((e) => ({ ...e, [m]: undefined }));
    let error: string | undefined;
    try {
      const r = await runMemberAction(id, m);
      if (!r.ok) error = r.error;
    } catch {
      // Server berhenti di tengah jalan (mis. batas waktu 300 detik) sehingga aksi tidak sempat menjawab.
      error = "Server kelamaan atau terputus sebelum selesai. Coba ulang anggota ini.";
    }
    setWorking(null);
    if (error) setErrors((e) => ({ ...e, [m]: error }));
    return !error;
  };
  const runList = async (list: MemberId[]) => {
    setConfirm(null);
    for (const m of list) if (!(await runOne(m))) break;
  };
  /** Yang perlu saja (belum jalan, basi, dan yang membaca hasilnya); kalau semua terbaru, semuanya diulang.
   *  Hasil yang sudah kamu ubah tidak ditimpa tanpa konfirmasi. */
  const runAll = () => {
    const plan = planRun(design.runs, off);
    const list = plan.length ? plan : MEMBER_ORDER.filter((m) => !off.includes(m));
    const edited = list.filter((m) => design.runs[m]?.edited !== undefined);
    if (edited.length) setConfirm({ list, edited });
    else void runList(list);
  };
  const askOne = (m: MemberId) => (design.runs[m]?.edited !== undefined ? setConfirm({ list: [m], edited: [m] }) : void runOne(m));
  const status = (m: MemberId): Status =>
    off.includes(m) ? "mati" : working === m ? "kerja" : errors[m] ? "galat" : !design.runs[m] ? "belum" : stale.includes(m) ? "basi" : "selesai";

  return (
    <section className="t rr-unit">
      <h2>
        Unit prompt engineer <span>logika → database → UI/UX → keamanan → penyusun akhir</span>
      </h2>
      {!approved ? <p className="rr-note">Proposal belum disetujui client, jadi hasilnya masih draf dan bisa berubah.</p> : null}
      {confirm ? (
        <div className="confirm nb-confirm" role="alert">
          <span>
            Hasil yang udah kamu ubah di {confirm.edited.map((m) => agentMeta(m).name).join(", ")} bakal ketimpa hasil baru. Simpan dulu bagian yang penting ke jawaban logika atau rangkuman kalau perlu.
          </span>
          <span className="acts">
            <button type="button" className="btn danger sm" onClick={() => void runList(confirm.list)}>
              Tetap jalankan
            </button>
            <button type="button" className="btn sec sm" onClick={() => setConfirm(null)}>
              Batal
            </button>
          </span>
        </div>
      ) : null}
      <div className="acts">
        <button type="button" className="btn" onClick={runAll} disabled={working !== null || !hasBrief}>
          {working ? `Lagi jalan: ${agentMeta(working).name}` : "Jalankan semua"}
        </button>
        {!hasBrief ? <span className="xs mut">Ngobrol dulu sama PM sampai ada rangkuman ide.</span> : null}
      </div>
      <ol className="rr-cards">
        {MEMBER_ORDER.map((m) => (
          <MemberCard key={m} id={id} m={m} run={design.runs[m]} st={status(m)} err={errors[m]} busy={working !== null} ready={hasBrief} onRun={() => askOne(m)} answers={design.answers} />
        ))}
      </ol>
    </section>
  );
}

function MemberCard({ id, m, run, st, err, busy, ready, onRun, answers }: { id: string; m: MemberId; run?: MemberRun; st: Status; err?: string; busy: boolean; ready: boolean; onRun: () => void; answers: DesignState["answers"] }) {
  const meta = agentMeta(m);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const save = useRun();
  const [label, tone] = LABEL[st];
  return (
    <li className={`rr-card s-${st}`}>
      <div className="rr-card-top">
        <i className="ic">{meta.code}</i>
        <div>
          <b>{meta.name}</b>
          <small>{run ? `${when(run.editedAt ?? run.at)}${run.edited ? " · diubah kamu" : ""}` : meta.job}</small>
        </div>
        <span className={`pill ${tone}`}>{label}</span>
      </div>
      {err ? (
        <p className="msg bad" role="alert">
          {err}
        </p>
      ) : null}
      <div className="acts">
        <button type="button" className="btn sec sm" onClick={onRun} disabled={busy || st === "mati" || !ready}>
          {run ? "Ulang" : "Jalankan"}
        </button>
        {run ? (
          <button type="button" className="lnk" onClick={() => setOpen(!open)} aria-expanded={open}>
            {open ? "Tutup hasil" : "Lihat hasil"}
          </button>
        ) : null}
        {run && m !== "pe" ? (
          <button
            type="button"
            className="lnk"
            onClick={() => {
              setDraft(memberText(run));
              setEditing(true);
              setOpen(true);
            }}
          >
            Ubah
          </button>
        ) : null}
      </div>
      {run && open ? (
        editing ? (
          <div className="rr-edit">
            <textarea className="cell rr-mono" rows={16} value={draft} onChange={(e) => setDraft(e.target.value)} aria-label={`Ubah hasil ${meta.name}`} />
            <div className="acts">
              <button type="button" className="btn sm" disabled={save.pending} onClick={() => save.run(() => saveMemberEditAction(id, m, draft), () => setEditing(false))}>
                {save.pending ? "Menyimpan..." : "Simpan ubahan"}
              </button>
              <button type="button" className="btn sec sm" onClick={() => setEditing(false)} disabled={save.pending}>
                Batal
              </button>
            </div>
          </div>
        ) : (
          <pre className="rr-out">{memberText(run)}</pre>
        )
      ) : null}
      <Msg m={save.msg} />
      {m === "lg" && run?.questions?.length ? <Questions key={run.at} id={id} questions={run.questions} answers={answers} /> : null}
    </li>
  );
}

function Questions({ id, questions, answers }: { id: string; questions: { id: string; text: string }[]; answers: DesignState["answers"] }) {
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(questions.map((q) => [q.id, answers[q.id]?.a ?? ""])));
  const r = useRun();
  const open = questions.filter((q) => !answers[q.id]?.a.trim()).length;
  return (
    <div className="rr-qs">
      <h3>
        Pertanyaan logika buat kamu <span>{open ? `${open} belum dijawab` : "semua udah dijawab"}</span>
      </h3>
      <p className="xs mut">Yang belum dijawab masuk ke prompt sebagai &ldquo;belum diputuskan&rdquo;, bukan ditebak.</p>
      {questions.map((q) => (
        <label className="fld" key={q.id}>
          {q.text}
          <textarea className="cell" rows={2} value={v[q.id] ?? ""} onChange={(e) => setV({ ...v, [q.id]: e.target.value })} />
        </label>
      ))}
      <div className="acts">
        <button type="button" className="btn sm" disabled={r.pending} onClick={() => r.run(() => saveAnswersAction(id, v))}>
          {r.pending ? "Menyimpan..." : "Simpan jawaban"}
        </button>
        <span className="xs mut">Habis nyimpan, ulang anggota sesudahnya biar jawabanmu kepakai.</span>
      </div>
      <Msg m={r.msg} />
    </div>
  );
}
