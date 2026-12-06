"use client";
import { useState } from "react";
import { askQuestionsAction, continueToPricingAction, rejectAction, reopenAction, runAnalysisAction } from "@/app/actions/founder";
import { ActionButton, Msg, useRun } from "./ui";

export function AskQuestions({ id, suggested, email }: { id: string; suggested: string[]; email: string }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(suggested.join("\n"));
  const { pending, msg, run } = useRun();
  if (!open)
    return (
      <button type="button" className="btn sec" onClick={() => setOpen(true)}>
        Tanya client dulu
      </button>
    );
  const qs = text.split("\n").map((x) => x.trim()).filter(Boolean);
  return (
    <div className="inl">
      <h3>Pertanyaan untuk client</h3>
      <p className="sm mut">Satu pertanyaan per baris. Dikirim ke {email}, dan client bisa menjawab di halaman project-nya.</p>
      <textarea className="draft" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="acts">
        <button type="button" className="btn" disabled={pending || !qs.length} onClick={() => run(() => askQuestionsAction(id, qs), () => setOpen(false))}>
          {pending ? "Mengirim..." : `Kirim ${qs.length} pertanyaan`}
        </button>
        <button type="button" className="btn sec" onClick={() => setOpen(false)}>
          Batal
        </button>
      </div>
      <Msg m={msg} />
    </div>
  );
}

export function Reject({ id, name }: { id: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [notify, setNotify] = useState(true);
  const { pending, msg, run } = useRun();
  if (!open)
    return (
      <button type="button" className="btn sec" onClick={() => setOpen(true)}>
        Tidak diambil
      </button>
    );
  return (
    <div className="inl">
      <h3>Tutup request ini</h3>
      <label className="fld">
        Alasan untuk client <span className="mut">(boleh dikosongkan)</span>
        <textarea className="draft" style={{ minHeight: 80 }} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Contoh: jadwal saya sampai Maret sudah penuh, jadi saya tidak bisa mengejar tenggat Anda." />
      </label>
      <label className="chk">
        <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Kirim email pemberitahuan ke {name}
      </label>
      <div className="acts">
        <button type="button" className="btn" disabled={pending} onClick={() => run(() => rejectAction(id, reason, notify), () => setOpen(false))}>
          {pending ? "Memproses..." : "Tutup request"}
        </button>
        <button type="button" className="btn sec" onClick={() => setOpen(false)}>
          Batal
        </button>
      </div>
      <Msg m={msg} />
    </div>
  );
}

export function Reanalyze({ id, label = "Analisis ulang" }: { id: string; label?: string }) {
  return (
    <ActionButton action={() => runAnalysisAction(id)} className="btn ai sm" confirm="Analisis ulang akan mengganti draf harga yang sekarang. Lanjut?" confirmLabel="Ya, analisis ulang">
      {label}
    </ActionButton>
  );
}

export function AnalyzeNow({ id }: { id: string }) {
  return (
    <ActionButton action={() => runAnalysisAction(id)} className="btn ai">
      Analisis sekarang
    </ActionButton>
  );
}

export function ContinuePricing({ id }: { id: string }) {
  return (
    <ActionButton action={() => continueToPricingAction(id)} className="btn sec">
      Lanjut ke harga tanpa analisis ulang
    </ActionButton>
  );
}

export function Reopen({ id }: { id: string }) {
  return (
    <ActionButton action={() => reopenAction(id)} className="btn sec">
      Buka lagi request ini
    </ActionButton>
  );
}
