import { test } from "node:test";
import assert from "node:assert/strict";
import { MEMBER_BUDGET, answersText, capDesign, emptyDesign, planRun } from "../../src/lib/rancang/logic.ts";
import type { DesignState, MemberRun } from "../../src/lib/rancang/types.ts";

const t = (n: number) => new Date(Date.UTC(2026, 11, 6, 0, 0, n)).toISOString();
const run = (at: number, extra: Partial<MemberRun> = {}): MemberRun => ({ at: t(at), model: "m", markdown: "x", ...extra });

test("batas token tiap anggota di bawah batas non-streaming SDK Anthropic (21.333)", () => {
  for (const [m, b] of Object.entries(MEMBER_BUDGET)) assert.ok(b.maxTokens <= 21000, `${m} ${b.maxTokens}`);
});

test("planRun: yang belum jalan dan yang basi ikut, beserta semua yang bergantung padanya", () => {
  // db basi (lebih lama dari lg) → db, km, pe ikut; ux tetap
  const runs = { lg: run(10), db: run(5), ux: run(20), km: run(20), pe: run(30) };
  assert.deepEqual(planRun(runs, []), ["db", "km", "pe"]);
});

test("planRun: anggota yang dimatikan dilewati", () => {
  assert.deepEqual(planRun({}, ["ux"]), ["lg", "db", "km", "pe"]);
});

test("planRun: semua terbaru → kosong", () => {
  const runs = { lg: run(1), db: run(2), ux: run(2), km: run(3), pe: run(4) };
  assert.deepEqual(planRun(runs, []), []);
});

test("answersText: jawaban lama tetap terkirim walau LG diulang dan pertanyaannya hilang dari daftar", () => {
  const d: DesignState = {
    ...emptyDesign(),
    answers: { q1: { q: "Data guru pindah dihapus atau diarsip?", a: "Diarsip" } },
    runs: { lg: run(5, { questions: [{ id: "q2", text: "Siapa yang boleh hapus pinjaman?" }] }) },
  };
  const out = answersText(d);
  assert.match(out, /Data guru pindah dihapus atau diarsip\?[\s\S]*Diarsip/);
  assert.match(out, /Belum diputuskan: Siapa yang boleh hapus pinjaman\?/);
});

test("answersText: jawaban kosong dianggap belum diputuskan", () => {
  const d: DesignState = { ...emptyDesign(), answers: { q1: { q: "A?", a: "  " } }, runs: { lg: run(1, { questions: [{ id: "q1", text: "A?" }] }) } };
  assert.match(answersText(d), /Belum diputuskan: A\?/);
  assert.doesNotMatch(answersText(d), /Jawaban Rheva/);
});

test("capDesign membatasi ukuran: chat 300 pesan, versi 3, teks panjang dipotong", () => {
  const long = "x".repeat(90000);
  let d: DesignState = {
    ...emptyDesign(),
    chat: Array.from({ length: 350 }, (_, i) => ({ role: "rheva" as const, text: String(i), at: t(i) })),
    runs: { lg: run(1, { markdown: long, edited: long }) },
    files: { at: t(1), list: [{ name: "AGENTS.md", content: long }] },
    versions: Array.from({ length: 5 }, (_, i) => ({ at: t(i), list: [{ name: "AGENTS.md", content: "v" }] })),
  };
  d = capDesign(d);
  assert.equal(d.chat.length, 300);
  assert.equal(d.chat[0].text, "50");
  assert.equal(d.versions.length, 3);
  assert.equal(d.runs.lg!.markdown.length, 60000);
  assert.equal(d.runs.lg!.edited!.length, 60000);
  assert.equal(d.files!.list[0].content.length, 60000);
});
