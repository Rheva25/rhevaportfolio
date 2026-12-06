"use client";
import { useState } from "react";
import Link from "next/link";
import type { Todo } from "@/lib/types";
import { addTodoAction, deleteTodoAction, toggleTodoAction } from "@/app/actions/founder";
import { Msg, useRun } from "./ui";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
const fmt = (d: string) => new Date(d + "T12:00:00+07:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });

export default function TodoBox({ todos, projects }: { todos: Todo[]; projects: { id: string; title: string }[] }) {
  const [text, setText] = useState("");
  const [due, setDue] = useState("");
  const [pid, setPid] = useState("");
  const [showDone, setShowDone] = useState(false);
  const r = useRun();
  const t = today();
  const open = todos.filter((x) => !x.done).sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999"));
  const done = todos.filter((x) => x.done).slice(0, 10);
  const title = (id?: string) => projects.find((p) => p.id === id)?.title;
  return (
    <>
      <form
        className="todo-add"
        onSubmit={(e) => {
          e.preventDefault();
          r.run(() => addTodoAction(text, due, pid), () => (setText(""), setDue(""), setPid("")));
        }}
      >
        <input className="cell" aria-label="Yang perlu dikerjakan" placeholder="Yang perlu diingat atau dikerjakan" value={text} onChange={(e) => setText(e.target.value)} />
        <input className="cell" type="date" aria-label="Tenggat" value={due} onChange={(e) => setDue(e.target.value)} />
        <select className="cell sel" aria-label="Project terkait" value={pid} onChange={(e) => setPid(e.target.value)}>
          <option value="">Tanpa project</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
        </select>
        <button className="btn sm" disabled={r.pending || !text.trim()}>
          Tambah
        </button>
      </form>
      <Msg m={r.msg?.ok === false ? r.msg : null} />
      <ul className="todo">
        {open.map((x) => (
          <li key={x.id}>
            <input type="checkbox" aria-label={`Selesai: ${x.text}`} checked={false} disabled={r.pending} onChange={() => r.run(() => toggleTodoAction(x.id))} />
            <span>
              {x.text}
              <small>
                {x.due ? <em className={x.due < t ? "late" : x.due === t ? "now" : ""}>{x.due < t ? "Lewat, " : x.due === t ? "Hari ini, " : ""}{fmt(x.due)}</em> : null}
                {title(x.projectId) ? (
                  <>
                    {x.due ? " · " : ""}
                    <Link href={`/dashboard/p/${x.projectId}`}>{title(x.projectId)}</Link>
                  </>
                ) : null}
              </small>
            </span>
            <button type="button" className="x" aria-label="Hapus" onClick={() => r.run(() => deleteTodoAction(x.id))}>
              ×
            </button>
          </li>
        ))}
        {!open.length ? <li className="mut">Tidak ada yang tertunda.</li> : null}
      </ul>
      {done.length ? (
        <>
          <button type="button" className="lnk" onClick={() => setShowDone((v) => !v)}>
            {showDone ? "Sembunyikan yang selesai" : `Yang sudah selesai (${done.length})`}
          </button>
          {showDone ? (
            <ul className="todo dn">
              {done.map((x) => (
                <li key={x.id}>
                  <input type="checkbox" aria-label={`Batalkan selesai: ${x.text}`} checked readOnly onClick={() => r.run(() => toggleTodoAction(x.id))} />
                  <span>{x.text}</span>
                  <button type="button" className="x" aria-label="Hapus" onClick={() => r.run(() => deleteTodoAction(x.id))}>
                    ×
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : null}
    </>
  );
}
