import { test } from "node:test";
import assert from "node:assert/strict";
import { AGENTS } from "../../src/lib/agentMeta.ts";

test("ada 13 AI dengan id unik", () => {
  assert.equal(AGENTS.length, 13);
  assert.equal(new Set(AGENTS.map((a) => a.id)).size, 13);
});

test("kelompok ruang rancang berisi PM dan lima anggota unit", () => {
  assert.deepEqual(AGENTS.filter((a) => a.group === "rancang").map((a) => a.id), ["pm", "lg", "db", "ux", "km", "pe"]);
});

test("perancang database dan penjaga keamanan paham Firestore, penyusun akhir menulis AGENTS.md", () => {
  const r = (id: string) => AGENTS.find((a) => a.id === id)!.rules;
  assert.match(r("db"), /Firestore/);
  assert.match(r("km"), /Firestore/);
  assert.match(r("pe"), /AGENTS\.md/);
});
