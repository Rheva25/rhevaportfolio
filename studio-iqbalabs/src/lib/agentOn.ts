import type { Settings } from "./types";
import type { AgentId } from "./agentMeta";

export function agentOn(s: Settings, id: AgentId) {
  return s.ai.agents?.[id]?.on !== false;
}
