import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveAi } from "../../src/lib/aiProfile.ts";

test("tanpa key apa pun tidak ada penyedia", () => {
  assert.equal(resolveAi({}), null);
});

test("hanya key Anthropic memakai Claude bawaan", () => {
  assert.deepEqual(resolveAi({ ANTHROPIC_API_KEY: "x" }), { provider: "anthropic", model: "claude-opus-5-5" });
});

test("hanya key Gemini memakai Gemini bawaan", () => {
  assert.deepEqual(resolveAi({ GEMINI_API_KEY: "g" }), { provider: "gemini", model: "gemini-3.5-flash-lite" });
});

test("profil rancang memakai penyedia dan model sendiri, yang lain tetap global", () => {
  const env = { ANTHROPIC_API_KEY: "x", GEMINI_API_KEY: "g", AI_PROVIDER: "gemini", AI_PROVIDER_RANCANG: "anthropic", ANTHROPIC_MODEL_RANCANG: "claude-fable-5-2" };
  assert.deepEqual(resolveAi(env, "rancang"), { provider: "anthropic", model: "claude-fable-5-2" });
  assert.deepEqual(resolveAi(env), { provider: "gemini", model: "gemini-3.5-flash-lite" });
});

test("profil rancang minta Anthropic tapi key-nya tidak ada", () => {
  assert.equal(resolveAi({ GEMINI_API_KEY: "g", AI_PROVIDER_RANCANG: "anthropic" }, "rancang"), null);
});

test("model khusus rancang menang dari model global", () => {
  const env = { GEMINI_API_KEY: "g", GEMINI_MODEL: "a", GEMINI_MODEL_RANCANG: "b" };
  assert.equal(resolveAi(env, "rancang")?.model, "b");
  assert.equal(resolveAi(env)?.model, "a");
});
