"use client";
import { useRef, useState } from "react";
import type { DbKind, DesignBrief } from "@/lib/rancang/types";
import { defaultStack } from "@/lib/rancang/logic";
import { applyBriefAction, saveBriefAction } from "@/app/actions/rancang";
import { Msg, useRun } from "../ui";

type ListKey = "users" | "must" | "later" | "flows" | "rules" | "open" | "milestones" | "outOfScope";
const LISTS: { k: ListKey; label: string }[] = [
  { k: "users", label: "Pengguna dan peran" },
  { k: "must", label: "Fitur wajib" },
  { k: "later", label: "Fitur nanti" },
  { k: "flows", label: "Alur utama" },
  { k: "rules", label: "Aturan dan logika yang disepakati" },
  { k: "open", label: "Masih terbuka" },
  { k: "milestones", label: "Tahap kerja" },
  { k: "outOfScope", label: "Belum termasuk" },
];

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const itemsToText = (b: DesignBrief) => b.items.map((it) => [it.title, it.detail, it.hours, it.milestone + 1].join(" | ")).join("\n");
const textToItems = (s: string) =>
  lines(s).map((l) => {
    const [title = "", detail = "", hours = "0", tahap = "1"] = l.split("|").map((x) => x.trim());
    return { title, detail, hours: Math.max(0, Number(hours.replace(",", ".")) || 0), milestone: Math.max(0, (Number(tahap) || 1) - 1) };
  });

/** Rangkuman ide dari PM. Bisa diubah langsung, dan bisa diterapkan ke daftar pekerjaan di editor harga. */
export default function BriefPanel({ id, brief, briefBy, approved }: { id: string; brief?: DesignBrief; briefBy?: "pm" | "rheva"; approved: boolean }) {
  const [editing, setEditing] = useState(false);
  const save = useRun();
  const apply = useRun();
  const dlg = useRef<HTMLDialogElement>(null);
  if (!brief)
    return (
      <section className="t rr-brief">
        <h2>Rangkuman ide</h2>
        <p className="sm mut">Belum ada. Rangkuman muncul di sini setelah kamu ngobrol sama PM.</p>
      </section>
    );
  const hours = brief.items.reduce((a, it) => a + it.hours, 0);
  return (
    <section className="t rr-brief">
      <h2>
        Rangkuman ide <span>{briefBy === "rheva" ? "terakhir diubah kamu" : "disusun PM"}</span>
      </h2>
      {editing ? (
        <BriefForm brief={brief} pending={save.pending} onCancel={() => setEditing(false)} onSave={(b) => save.run(() => saveBriefAction(id, b), () => setEditing(false))} />
      ) : (
        <>
          <dl className="rr-stack">
            <div>
              <dt>Stack</dt>
              <dd>{brief.stack.framework}</dd>
            </div>
            <div>
              <dt>Database</dt>
              <dd>
                <span className="pill p-blue">{brief.stack.db === "firebase" ? "Firebase (Firestore)" : "MySQL"}</span>
              </dd>
            </div>
            <div>
              <dt>Login</dt>
              <dd>{brief.stack.auth}</dd>
            </div>
            <div>
              <dt>Hosting dan berkas</dt>
              <dd>
                {brief.stack.hosting} · {brief.stack.storage}
              </dd>
            </div>
          </dl>
          <p className="rr-goal">{brief.goal}</p>
          <div className="rr-lists">
            {LISTS.filter((l) => brief[l.k].length).map((l) => (
              <div key={l.k} className={l.k === "open" ? "rr-open" : undefined}>
                <h3>{l.label}</h3>
                <ul>
                  {brief[l.k].map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {brief.items.length ? (
            <div className="tw">
              <table className="rr-items">
                <thead>
                  <tr>
                    <th>Usulan pekerjaan</th>
                    <th className="r">Jam</th>
                    <th>Tahap</th>
                  </tr>
                </thead>
                <tbody>
                  {brief.items.map((it, i) => (
                    <tr key={i}>
                      <td>
                        {it.title}
                        {it.detail ? <small>{it.detail}</small> : null}
                      </td>
                      <td className="r">{it.hours}</td>
                      <td>{brief.milestones[it.milestone] ?? it.milestone + 1}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          <div className="acts">
            <button type="button" className="btn sec sm" onClick={() => setEditing(true)}>
              Ubah rangkuman
            </button>
            <button type="button" className="btn sm" disabled={approved || !brief.items.length} onClick={() => dlg.current?.showModal()}>
              Pakai ke daftar pekerjaan
            </button>
            {approved ? <span className="xs mut">Proposal udah disetujui. Perubahan lewat permintaan perubahan.</span> : null}
          </div>
          <Msg m={save.msg ?? apply.msg} />
        </>
      )}
      <dialog ref={dlg} className="wipe-dlg rr-dlg" aria-labelledby="rr-apply-t">
        <h2 id="rr-apply-t">Pakai ke daftar pekerjaan?</h2>
        <p className="sm">
          {brief.items.length} pekerjaan ({hours} jam usulan AI) dan {brief.milestones.length} tahap dari rangkuman. Tarif, cadangan risiko, PPN, dan termin nggak disentuh. Jam tetap kamu cek di editor harga.
        </p>
        <div className="acts">
          <button type="button" className="btn" disabled={apply.pending} onClick={() => apply.run(() => applyBriefAction(id, "ganti"), () => dlg.current?.close())}>
            Ganti semua
          </button>
          <button type="button" className="btn sec" disabled={apply.pending} onClick={() => apply.run(() => applyBriefAction(id, "tambah"), () => dlg.current?.close())}>
            Tambahkan ke yang ada
          </button>
          <button type="button" className="btn sec" onClick={() => dlg.current?.close()} disabled={apply.pending}>
            Batal
          </button>
        </div>
        {apply.pending ? <p className="xs mut">Menerapkan…</p> : null}
        <Msg m={apply.msg} />
      </dialog>
    </section>
  );
}

function BriefForm({ brief, pending, onSave, onCancel }: { brief: DesignBrief; pending: boolean; onSave: (b: DesignBrief) => void; onCancel: () => void }) {
  const [stack, setStack] = useState({ ...defaultStack(), ...brief.stack });
  const [goal, setGoal] = useState(brief.goal);
  const [txt, setTxt] = useState<Record<ListKey, string>>(() => Object.fromEntries(LISTS.map((l) => [l.k, brief[l.k].join("\n")])) as Record<ListKey, string>);
  const [items, setItems] = useState(itemsToText(brief));
  const submit = () =>
    onSave({
      stack,
      goal: goal.trim(),
      ...(Object.fromEntries(LISTS.map((l) => [l.k, lines(txt[l.k])])) as Record<ListKey, string[]>),
      items: textToItems(items),
    });
  return (
    <div className="rr-form">
      <div className="rr-form-grid">
        <label className="fld">
          Framework
          <input className="cell" value={stack.framework} onChange={(e) => setStack({ ...stack, framework: e.target.value })} />
        </label>
        <label className="fld">
          Database
          <select className="cell" value={stack.db} onChange={(e) => setStack({ ...stack, db: e.target.value as DbKind })}>
            <option value="mysql">MySQL</option>
            <option value="firebase">Firebase (Firestore)</option>
          </select>
        </label>
        <label className="fld">
          Login
          <input className="cell" value={stack.auth} onChange={(e) => setStack({ ...stack, auth: e.target.value })} />
        </label>
        <label className="fld">
          Hosting
          <input className="cell" value={stack.hosting} onChange={(e) => setStack({ ...stack, hosting: e.target.value })} />
        </label>
        <label className="fld">
          Penyimpanan berkas
          <input className="cell" value={stack.storage} onChange={(e) => setStack({ ...stack, storage: e.target.value })} />
        </label>
      </div>
      <label className="fld">
        Tujuan aplikasi
        <textarea className="cell" rows={3} value={goal} onChange={(e) => setGoal(e.target.value)} />
      </label>
      {LISTS.map((l) => (
        <label className="fld" key={l.k}>
          {l.label} <span className="xs mut">satu baris satu butir</span>
          <textarea className="cell" rows={Math.min(8, Math.max(2, txt[l.k].split("\n").length + 1))} value={txt[l.k]} onChange={(e) => setTxt({ ...txt, [l.k]: e.target.value })} />
        </label>
      ))}
      <label className="fld">
        Usulan pekerjaan <span className="xs mut">satu baris: judul | detail | jam | nomor tahap</span>
        <textarea className="cell rr-mono" rows={Math.min(12, Math.max(3, items.split("\n").length + 1))} value={items} onChange={(e) => setItems(e.target.value)} spellCheck={false} />
      </label>
      <div className="acts">
        <button type="button" className="btn sm" onClick={submit} disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan rangkuman"}
        </button>
        <button type="button" className="btn sec sm" onClick={onCancel} disabled={pending}>
          Batal
        </button>
      </div>
    </div>
  );
}
