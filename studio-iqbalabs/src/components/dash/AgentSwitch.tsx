"use client";
import { useState } from "react";
import { setAgentOnAction } from "@/app/actions/agents";
import { Msg, useRun } from "./ui";

export default function AgentSwitch({ id, on, name }: { id: string; on: boolean; name: string }) {
  const [v, setV] = useState(on);
  const { pending, msg, run } = useRun();
  return (
    <label className="tgl aix-sw">
      <input
        type="checkbox"
        role="switch"
        aria-label={`${name} aktif`}
        checked={v}
        disabled={pending}
        onChange={(e) => {
          setV(e.target.checked);
          run(() => setAgentOnAction(id, e.target.checked));
        }}
      />
      <span>
        <b>{v ? "Aktif" : "Dimatikan"}</b>
      </span>
      <Msg m={msg?.ok ? null : msg} />
    </label>
  );
}
