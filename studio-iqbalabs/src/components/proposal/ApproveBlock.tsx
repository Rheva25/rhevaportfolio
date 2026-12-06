"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { approveAction, reviseAction } from "@/app/actions/client";
import type { Lang } from "@/lib/types";

const C = {
  id: { lead: "Kalau isi proposal ini sudah sesuai, ketik nama Anda untuk menyetujuinya. Setelah itu saya kirim tagihan termin pertama ke email Anda.", name: "Nama lengkap", ok: "Setujui proposal", rev: "Minta perubahan", revLead: "Tulis apa yang ingin diubah. Proposal yang baru saya kirim ke email Anda.", revGo: "Kirim permintaan", cancel: "Batal", expired: "Masa berlaku proposal ini sudah lewat. Balas email saya, nanti saya kirim yang baru.", sent: "Permintaan perubahan Anda sudah saya terima. Proposal yang baru akan saya kirim ke email Anda." },
  en: { lead: "If this proposal looks right, type your name to approve it. I’ll then send the first instalment invoice to your email.", name: "Full name", ok: "Approve proposal", rev: "Ask for changes", revLead: "Tell me what you’d like changed. I’ll send the revised proposal to your email.", revGo: "Send request", cancel: "Cancel", expired: "This proposal has expired. Reply to my email and I’ll send an updated one.", sent: "I’ve received your change request. I’ll send the revised proposal to your email." },
};

export default function ApproveBlock({ token, lang, expired, canAct }: { token: string; lang: Lang; expired: boolean; canAct: boolean }) {
  const c = C[lang];
  const router = useRouter();
  const [mode, setMode] = useState<"" | "ok" | "rev">("");
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  if (!canAct) return null;
  if (done) return <p className="pd-msg">{c.sent}</p>;
  if (expired) return <p className="pd-msg err">{c.expired}</p>;
  const go = (fn: () => Promise<{ ok: boolean; error?: string }>, after: () => void) =>
    start(async () => {
      setErr("");
      const r = await fn();
      if (!r.ok) setErr(r.error ?? "Error");
      else after();
    });
  return (
    <div className="pd-act">
      {mode === "" ? (
        <>
          <p>{c.lead}</p>
          <div className="pd-row">
            <button type="button" className="pb" onClick={() => setMode("ok")}>
              {c.ok}
            </button>
            <button type="button" className="pb ghost" onClick={() => setMode("rev")}>
              {c.rev}
            </button>
          </div>
        </>
      ) : null}
      {mode === "ok" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            go(() => approveAction(token, name), () => router.refresh());
          }}
        >
          <label htmlFor="pd-nm">{c.name}</label>
          <input id="pd-nm" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" autoFocus />
          <div className="pd-row">
            <button className="pb" disabled={pending || !name.trim()}>
              {c.ok}
            </button>
            <button className="pb ghost" type="button" onClick={() => setMode("")}>
              {c.cancel}
            </button>
          </div>
        </form>
      ) : null}
      {mode === "rev" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            go(() => reviseAction(token, text), () => (setDone(true), router.refresh()));
          }}
        >
          <label htmlFor="pd-rv">{c.revLead}</label>
          <textarea id="pd-rv" value={text} onChange={(e) => setText(e.target.value)} autoFocus />
          <div className="pd-row">
            <button className="pb" disabled={pending || !text.trim()}>
              {c.revGo}
            </button>
            <button className="pb ghost" type="button" onClick={() => setMode("")}>
              {c.cancel}
            </button>
          </div>
        </form>
      ) : null}
      {err ? (
        <p className="pd-msg err" role="alert">
          {err}
        </p>
      ) : null}
    </div>
  );
}
