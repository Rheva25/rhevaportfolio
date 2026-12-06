"use client";
import type { AgentId } from "@/lib/agentMeta";
import type { DesignState } from "@/lib/rancang/types";
import PmChat from "./PmChat";
import BriefPanel from "./BriefPanel";
import UnitPanel from "./UnitPanel";
import FilesPanel from "./FilesPanel";

/** Ruang rancang: chat PM di kiri; rangkuman, unit, dan berkas di kanan (bertumpuk di HP). */
export default function RancangRoom({ id, approved, design, model, off }: { id: string; approved: boolean; design: DesignState; model: string; off: AgentId[] }) {
  return (
    <div className="rr">
      <div className="rr-left">
        <PmChat id={id} chat={design.chat} off={off.includes("pm")} model={model} />
      </div>
      <div className="rr-right">
        <BriefPanel id={id} brief={design.brief} briefBy={design.briefBy} approved={approved} />
        <UnitPanel id={id} design={design} approved={approved} off={off} />
        <FilesPanel id={id} files={design.files} versions={design.versions} />
      </div>
    </div>
  );
}
