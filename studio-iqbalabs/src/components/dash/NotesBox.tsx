"use client";
import { useState } from "react";
import { saveNotesAction } from "@/app/actions/founder";
import { Msg, useRun } from "./ui";

export default function NotesBox({ id, initial }: { id: string; initial: string }) {
  const [v, setV] = useState(initial);
  const { pending, msg, run } = useRun();
  return (
    <>
      <textarea className="draft" style={{ minHeight: 120 }} aria-label="Catatan pribadi" placeholder="Hasil telepon, hal yang disukai atau tidak disukai client, janji lisan. Client tidak pernah melihat ini." value={v} onChange={(e) => setV(e.target.value)} />
      <div className="acts" style={{ marginTop: 8 }}>
        <button type="button" className="btn sm" disabled={pending || v === initial} onClick={() => run(() => saveNotesAction(id, v))}>
          {pending ? "Menyimpan..." : "Simpan catatan"}
        </button>
        <Msg m={msg} />
      </div>
    </>
  );
}
