"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import type { ChatMsg } from "@/lib/rancang/types";
import { pmSendAction } from "@/app/actions/rancang";

const time = (iso: string) => new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

/** Obrolan dengan Project manager AI. Teks yang diketik tidak hilang kalau AI gagal menjawab. */
export default function PmChat({ id, chat, off, model }: { id: string; chat: ChatMsg[]; off: boolean; model: string }) {
  const [text, setText] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [chat.length, sent]);

  const send = () => {
    const msg = text.trim();
    if (!msg || pending) return;
    setErr(null);
    setSent(msg);
    start(async () => {
      try {
        const r = await pmSendAction(id, msg);
        // Yang diketik selama PM mikir tidak dibuang; hanya pesan yang terkirim yang dihapus dari isian.
        if (r.ok) setText((cur) => (cur.trim() === msg ? "" : cur));
        else setErr(r.error);
      } catch {
        setErr("Server kelamaan atau terputus sebelum PM selesai jawab. Pesanmu masih ada di kotak, coba kirim lagi.");
      } finally {
        setSent(null);
      }
    });
  };

  return (
    <section className="t rr-chat" aria-label="Obrolan dengan Project manager">
      <h2>
        Project manager <span>{model ? `model ${model}` : "key AI belum cocok"}</span>
      </h2>
      <div className="rr-msgs" aria-live="polite">
        {!chat.length && !sent ? (
          <p className="rr-hint">Mulai aja dari apa yang ada di kepalamu soal project ini. PM bakal nanya balik satu-dua hal tiap giliran sampai idenya matang, terus nyusun rangkuman di sebelah.</p>
        ) : null}
        {chat.map((m, i) => (
          <div key={i} className={`rr-msg ${m.role}`}>
            <b>{m.role === "pm" ? "PM" : "Kamu"}</b>
            <p>{m.text}</p>
            <small>{time(m.at)}</small>
          </div>
        ))}
        {sent ? (
          <>
            <div className="rr-msg rheva">
              <b>Kamu</b>
              <p>{sent}</p>
            </div>
            <div className="rr-msg pm thinking" role="status">
              <b>PM</b>
              <p>lagi mikir…</p>
            </div>
          </>
        ) : null}
        <div ref={end} />
      </div>
      {off ? <p className="msg bad">Project manager sedang dimatikan. Nyalakan lagi di halaman Staf AI.</p> : null}
      <label className="rr-input">
        <span className="sr">Pesan untuk PM</span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              send();
            }
          }}
          placeholder="Misalnya: client mau absensi guru pakai foto dari HP, tapi kepala sekolah juga harus bisa lihat rekap bulanan."
          rows={4}
          disabled={off}
          maxLength={6000}
        />
      </label>
      <div className="acts">
        <button type="button" className="btn" onClick={send} disabled={pending || off || !text.trim()}>
          {pending ? "Ngirim..." : "Kirim"}
        </button>
        <span className="xs mut">Ctrl atau Cmd + Enter juga ngirim</span>
      </div>
      {err ? (
        <p className="msg bad" role="alert">
          {err}
        </p>
      ) : null}
    </section>
  );
}
