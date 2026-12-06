"use client";
import { useRef, useState } from "react";
import type { EmailOverride, Lang } from "@/lib/types";
import { MAIL_DEFS, fill, mailKey, pickTemplate, sampleVars, unknownVars, type MailKind } from "@/lib/templates";
import { saveContentAction } from "@/app/actions/founder";
import { emailHtml } from "@/lib/emailHtml";
import { Msg, useRun } from "./ui";

export default function EmailEditor({ initial, signoff }: { initial: Record<string, EmailOverride>; signoff: string }) {
  const [all, setAll] = useState(initial);
  const [kind, setKind] = useState<MailKind>("proposal");
  const [lang, setLang] = useState<Lang>("id");
  const { pending, msg, run } = useRun();
  const ta = useRef<HTMLTextAreaElement>(null);
  const def = MAIL_DEFS.find((d) => d.kind === kind)!;
  const key = mailKey(kind, lang);
  const cur = pickTemplate(kind, lang, all);
  const custom = Boolean(all[key]?.subject?.trim() || all[key]?.text?.trim());
  const set = (patch: Partial<EmailOverride>) => setAll((x) => ({ ...x, [key]: { subject: cur.subject, text: cur.text, ...patch } }));
  const salam = `${lang === "en" ? "Best," : "Salam,"}\n${signoff.trim() || "Rheva\nIqbalabs"}`;
  const vars = sampleVars(kind, lang, salam);
  const bad = unknownVars(kind, cur.subject + "\n" + cur.text);
  const insert = (k: string) => {
    const el = ta.current;
    const tag = `{${k}}`;
    if (!el) return set({ text: cur.text + tag });
    const a = el.selectionStart ?? cur.text.length;
    const b = el.selectionEnd ?? a;
    set({ text: cur.text.slice(0, a) + tag + cur.text.slice(b) });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + tag.length, a + tag.length);
    });
  };
  const edited = (k: MailKind) => (["id", "en"] as Lang[]).some((l) => Boolean(all[mailKey(k, l)]));
  return (
    <div className="cc-mail">
      <div className="cc-mail-nav t">
        <h2>Jenis email</h2>
        <ul>
          {MAIL_DEFS.map((d) => (
            <li key={d.kind}>
              <button type="button" aria-current={d.kind === kind ? "true" : undefined} onClick={() => setKind(d.kind)}>
                {d.label}
                {edited(d.kind) && <i title="Sudah kamu ubah">diubah</i>}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="t">
        <div className="cc-head">
          <div>
            <h2>{def.label}</h2>
            <p className="sm mut">{def.when}</p>
          </div>
          <div className="seg" role="group" aria-label="Bahasa email">
            {(["id", "en"] as Lang[]).map((l) => (
              <button type="button" key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>
                {l === "id" ? "Indonesia" : "English"}
              </button>
            ))}
          </div>
        </div>
        <label className="fld">
          Judul email
          <input className="cell" value={cur.subject} onChange={(e) => set({ subject: e.target.value })} />
        </label>
        <label className="fld">
          Isi email
          <textarea ref={ta} className="draft" style={{ minHeight: 240 }} value={cur.text} onChange={(e) => set({ text: e.target.value })} />
        </label>
        <p className="sm mut" style={{ margin: "8px 0 4px" }}>
          Klik untuk menyisipkan data otomatis:
        </p>
        <div className="cc-chips">
          {def.vars.map((v) => (
            <button type="button" key={v.key} title={v.note} onClick={() => insert(v.key)}>
              {`{${v.key}}`}
            </button>
          ))}
        </div>
        {bad.length > 0 && <p className="msg bad">Kata kunci ini tidak dikenal dan akan tampil apa adanya: {bad.map((b) => `{${b}}`).join(", ")}</p>}
        <div className="acts" style={{ marginTop: 12 }}>
          <button
            type="button"
            className="btn"
            disabled={pending}
            onClick={() => run(() => saveContentAction({ section: "email", emails: all }))}
          >
            {pending ? "Menyimpan..." : "Simpan semua email"}
          </button>
          {custom && (
            <button
              type="button"
              className="btn sec"
              onClick={() =>
                setAll((x) => {
                  const n = { ...x };
                  delete n[key];
                  return n;
                })
              }
            >
              Kembalikan ke bawaan
            </button>
          )}
          <Msg m={msg} />
        </div>
        {custom && <p className="xs mut">Belum tersimpan sampai kamu menekan Simpan semua email.</p>}
      </div>
      <div className="t cc-prev">
        <h2>Pratinjau, dengan data contoh</h2>
        <div className="mailbox">
          <small>Judul</small>
          <b>{fill(cur.subject, vars)}</b>
        </div>
        <iframe
          className="mailframe"
          title="Pratinjau email"
          sandbox=""
          srcDoc={emailHtml(fill(cur.text, vars), { subject: fill(cur.subject, vars), lang, assetBase: "" })}
        />
        <p className="xs mut">Yang diterima client memakai data project sungguhan.</p>
      </div>
    </div>
  );
}
