"use client";
import type { AgentRun, Milestone, Revision, RevisionStatus } from "@/lib/types";
import type { ScopeCheck } from "@/lib/agents";
import { savedRun } from "@/lib/runs";
import { ScopeCheckBox } from "./AgentUi";
import { setRevisionStatusAction } from "@/app/actions/founder";
import { dateShort } from "@/lib/format";
import { Msg, useRun } from "./ui";

const LABEL: Record<RevisionStatus, [string, string]> = {
  baru: ["Baru", "p-warn"],
  dikerjakan: ["Dikerjakan", "p-blue"],
  selesai: ["Selesai", "p-ok"],
};

export default function RevisionsPanel({ id, revisions, milestones, limit, runs }: { id: string; revisions: Revision[]; milestones: Milestone[]; limit: number; runs?: Record<string, AgentRun> }) {
  const { pending, msg, run } = useRun();
  if (!revisions.length) return <p className="mut sm">Belum ada permintaan revisi dari client. {limit > 0 ? `Batas gratis ${limit} kali per tahap.` : "Tanpa batas revisi per tahap."}</p>;
  return (
    <>
      <ul className="revl">
        {revisions.map((r) => {
          const m = milestones.find((x) => x.id === r.milestoneId);
          const n = revisions.filter((x) => x.milestoneId === r.milestoneId && x.at <= r.at).length;
          const [lab, tone] = LABEL[r.status];
          return (
            <li key={r.id}>
              <div className="rv1">
                <b>{m?.title ?? "Tahap"}</b>
                <span className={`pill ${tone}`}>{lab}</span>
                <span className="mut sm">
                  revisi ke-{n}{limit > 0 ? ` dari ${limit}` : ""} · {dateShort(r.at)}
                </span>
              </div>
              <p>{r.text}</p>
              <ScopeCheckBox id={id} kind="revisi" refId={r.id} saved={savedRun<ScopeCheck>(runs, `perubahan:${r.id}`)} />
              <div className="rv2">
                {r.status === "baru" ? (
                  <button type="button" className="btn sm sec" disabled={pending} onClick={() => run(() => setRevisionStatusAction(id, r.id, "dikerjakan"))}>
                    Mulai kerjakan
                  </button>
                ) : null}
                {r.status !== "selesai" ? (
                  <button type="button" className="btn sm" disabled={pending} onClick={() => run(() => setRevisionStatusAction(id, r.id, "selesai"))}>
                    Tandai selesai
                  </button>
                ) : (
                  <button type="button" className="btn sm sec" disabled={pending} onClick={() => run(() => setRevisionStatusAction(id, r.id, "dikerjakan"))}>
                    Buka lagi
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <Msg m={msg} />
    </>
  );
}
