// Memilih penyedia dan model AI dari variabel lingkungan. Murni, supaya bisa diuji tanpa server.
// Profil "rancang" (Ruang rancang) boleh memakai penyedia/model sendiri lewat AI_PROVIDER_RANCANG,
// ANTHROPIC_MODEL_RANCANG, dan GEMINI_MODEL_RANCANG; kalau kosong ikut pengaturan global.

export type AiProfile = "rancang";
export type AiProvider = "anthropic" | "gemini";

const DEFAULT_MODEL: Record<AiProvider, string> = { anthropic: "claude-opus-5-5", gemini: "gemini-3.5-flash-lite" };

export function resolveAi(env: Record<string, string | undefined>, profile?: AiProfile): { provider: AiProvider; model: string } | null {
  const sfx = profile ? `_${profile.toUpperCase()}` : "";
  const hasAnthropic = Boolean(env.ANTHROPIC_API_KEY || env.ANTHROPIC_AUTH_TOKEN);
  const hasGemini = Boolean(env.GEMINI_API_KEY || env.GOOGLE_API_KEY);
  const want = ((profile && env[`AI_PROVIDER${sfx}`]) || env.AI_PROVIDER || "").toLowerCase();
  let provider: AiProvider | null;
  if (want === "gemini") provider = hasGemini ? "gemini" : null;
  else if (want === "anthropic" || want === "claude") provider = hasAnthropic ? "anthropic" : null;
  else provider = hasAnthropic ? "anthropic" : hasGemini ? "gemini" : null;
  if (!provider) return null;
  const key = provider === "anthropic" ? "ANTHROPIC_MODEL" : "GEMINI_MODEL";
  const model = (profile && env[`${key}${sfx}`]) || env[key] || DEFAULT_MODEL[provider];
  return { provider, model };
}
