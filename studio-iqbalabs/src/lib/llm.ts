import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { resolveAi, type AiProfile, type AiProvider } from "./aiProfile";

// Satu pintu ke penyedia AI. Dua pilihan: Claude (Anthropic) dan Gemini (Google).
// Dipilih dari variabel lingkungan:
//   AI_PROVIDER=gemini atau anthropic (opsional; kalau kosong, mengikuti key yang diisi, Claude dulu)
//   GEMINI_API_KEY (+ GEMINI_MODEL opsional) atau ANTHROPIC_API_KEY (+ ANTHROPIC_MODEL opsional)

export type Provider = AiProvider;
type Effort = "low" | "medium" | "high";

// Profil "rancang" (Ruang rancang) boleh memakai penyedia/model sendiri; lihat aiProfile.ts.
export function provider(profile?: AiProfile): Provider | null {
  return resolveAi(process.env, profile)?.provider ?? null;
}

export function aiConfigured(profile?: AiProfile) {
  return provider(profile) !== null;
}

export const PROVIDER_NAME: Record<Provider, string> = { anthropic: "Claude API", gemini: "Gemini API" };

export function modelName(profile?: AiProfile): string {
  // Tanpa key yang cocok tetap kembalikan nama model Claude (seperti sebelumnya), untuk ditampilkan saja.
  return resolveAi(process.env, profile)?.model ?? (process.env.ANTHROPIC_MODEL || "claude-opus-5-5");
}

let client: Anthropic | undefined;
const anthropic = () => (client ??= new Anthropic());

/** Minta AI menjawab sesuai skema, lalu kembalikan hasilnya yang sudah divalidasi. */
export async function generate<T>(
  schema: z.ZodType<T>,
  o: { system: string; user: string; effort: Effort; maxTokens: number; profile?: AiProfile },
): Promise<{ data: T; model: string }> {
  return provider(o.profile) === "gemini" ? viaGemini(schema, o) : viaAnthropic(schema, o);
}

async function viaAnthropic<T>(schema: z.ZodType<T>, o: { system: string; user: string; effort: Effort; maxTokens: number; profile?: AiProfile }) {
  const res = await anthropic().beta.messages.parse({
    model: modelName(o.profile),
    max_tokens: o.maxTokens,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: o.effort, format: betaZodOutputFormat(schema as never) },
    system: o.system,
    messages: [{ role: "user", content: o.user }],
  });
  if (res.stop_reason === "refusal") throw new Error("AI menolak menjawab permintaan ini");
  if (!res.parsed_output) throw new Error("Jawaban AI tidak bisa dibaca");
  return { data: res.parsed_output as T, model: res.model as string };
}

/** Skema Zod menjadi JSON Schema yang diterima Gemini (tanpa $schema dan batas angka bawaan). */
function geminiSchema(schema: z.ZodType): unknown {
  const clean = (n: unknown): unknown => {
    if (Array.isArray(n)) return n.map(clean);
    if (n && typeof n === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(n)) {
        if (k === "$schema" || k === "minimum" || k === "maximum") continue;
        out[k] = clean(v);
      }
      return out;
    }
    return n;
  };
  return clean(z.toJSONSchema(schema));
}

async function viaGemini<T>(schema: z.ZodType<T>, o: { system: string; user: string; maxTokens: number; profile?: AiProfile }) {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY!;
  const model = modelName(o.profile);
  const base = process.env.GEMINI_API_URL || "https://generativelanguage.googleapis.com/v1beta";
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: o.system }] },
    contents: [{ role: "user", parts: [{ text: o.user }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseJsonSchema: geminiSchema(schema),
      maxOutputTokens: Math.min(o.maxTokens, 32000),
    },
  });
  // Model gratis sering "penuh" sesaat (503) atau kena batas (429); coba lagi dua kali.
  let res!: Response;
  for (let i = 0; i < 3; i++) {
    res = await fetch(`${base}/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body,
      // Ruang rancang memakai jawaban panjang; tetap di bawah batas 300 detik satu aksi server.
      signal: AbortSignal.timeout(o.profile ? 240000 : 90000),
    });
    if (res.ok || (res.status !== 503 && res.status !== 429) || i === 2) break;
    await new Promise((r) => setTimeout(r, 2000 * (i + 1) ** 2));
  }
  const json = (await res.json().catch(() => null)) as {
    error?: { message?: string; status?: string };
    promptFeedback?: { blockReason?: string };
    candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
    modelVersion?: string;
  } | null;
  if (!res.ok) throw new GeminiError(res.status, json?.error?.message ?? `HTTP ${res.status}`);
  if (json?.promptFeedback?.blockReason) throw new Error("AI menolak menjawab permintaan ini");
  const cand = json?.candidates?.[0];
  const text = cand?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new Error(`Jawaban AI kosong${cand?.finishReason ? ` (${cand.finishReason})` : ""}`);
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error(cand?.finishReason === "MAX_TOKENS" ? "Jawaban AI terpotong, coba lagi" : "Jawaban AI tidak bisa dibaca");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new Error("Jawaban AI tidak sesuai format, coba lagi");
  return { data: parsed.data, model: json?.modelVersion ?? model };
}

class GeminiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Pesan galat yang ramah untuk ditampilkan di dashboard. */
export function errorText(e: unknown): string {
  if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) return "AI kelamaan menjawab, coba lagi. Kalau sering terjadi, pakai model yang lebih cepat.";
  if (e instanceof GeminiError) {
    if (e.status === 400 && /api key/i.test(e.message)) return "API key Gemini tidak valid";
    if (e.status === 401 || e.status === 403) return "API key Gemini ditolak, cek lagi key-nya";
    if (e.status === 404) return `Model Gemini "${modelName()}" tidak ditemukan, cek GEMINI_MODEL`;
    if (e.status === 429) return "Jatah gratis Gemini sedang habis, coba lagi beberapa menit lagi";
    return `Gemini error ${e.status}: ${e.message}`.slice(0, 240);
  }
  if (e instanceof Anthropic.AuthenticationError) return "API key Anthropic tidak valid";
  if (e instanceof Anthropic.RateLimitError) return "Batas pemakaian API sedang penuh, coba lagi beberapa menit lagi";
  if (e instanceof Anthropic.APIError) return `API error ${e.status ?? ""}: ${e.message}`.slice(0, 240);
  return String(e instanceof Error ? e.message : e).slice(0, 240);
}
