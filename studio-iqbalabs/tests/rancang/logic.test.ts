import { test } from "node:test";
import assert from "node:assert/strict";
import { applyBriefToPricing, defaultStack, emptyDesign, memberText, staleMembers, trimChat } from "../../src/lib/rancang/logic.ts";
import type { DesignBrief, MemberRun } from "../../src/lib/rancang/types.ts";
import type { Pricing } from "../../src/lib/types.ts";

const t = (n: number) => new Date(Date.UTC(2026, 11, 6, 0, 0, n)).toISOString();
const run = (at: number, editedAt?: number): MemberRun => ({ at: t(at), model: "m", markdown: "x", ...(editedAt ? { edited: "y", editedAt: t(editedAt) } : {}) });

const base = (): Pricing => ({
  rate: 150000,
  contingencyPct: 20,
  adjustment: 0,
  ppnPct: 11,
  planId: "p",
  items: [{ id: "a", title: "Desain halaman", hours: 10, milestone: 0 }],
  milestones: [{ id: "m0", title: "Desain" }],
  termTriggers: [null],
  summary: "ringkasan lama",
  outOfScope: ["Hosting"],
});

const brief = (over: Partial<DesignBrief> = {}): DesignBrief => ({
  stack: defaultStack(),
  goal: "g",
  users: [],
  must: [],
  later: [],
  flows: [],
  rules: [],
  open: [],
  milestones: ["Fondasi", "Panel admin"],
  items: [
    { title: "Login", detail: "email", hours: 6, milestone: 0 },
    { title: "Kelola guru", detail: "", hours: 12, milestone: 9 },
  ],
  outOfScope: ["Hosting", "Aplikasi HP"],
  ...over,
});

let n = 0;
const id = () => `n${++n}`;

test("stack bawaan memakai MySQL dan Next.js", () => {
  const s = defaultStack();
  assert.equal(s.db, "mysql");
  assert.match(s.framework, /Next\.js/);
});

test("desain kosong punya chat, jawaban, run, dan versi kosong", () => {
  assert.deepEqual(emptyDesign(), { chat: [], answers: {}, runs: {}, versions: [] });
});

test("trimChat mengambil 20 pesan terakhir dengan urutan tetap", () => {
  const chat = Array.from({ length: 25 }, (_, i) => ({ role: "rheva" as const, text: String(i), at: t(i) }));
  const out = trimChat(chat);
  assert.equal(out.length, 20);
  assert.equal(out[0].text, "5");
  assert.equal(out[19].text, "24");
});

test("memberText memakai versi ubahan Rheva kalau ada", () => {
  assert.equal(memberText(run(1)), "x");
  assert.equal(memberText(run(1, 2)), "y");
});

test("staleMembers: database lebih lama dari logika", () => {
  assert.deepEqual(staleMembers({ lg: run(10), db: run(5), km: run(20) }), ["db"]);
});

test("staleMembers: logika diubah Rheva setelah UI/UX jalan", () => {
  assert.deepEqual(staleMembers({ lg: run(10, 30), ux: run(20) }), ["ux"]);
});

test("staleMembers: keamanan lebih lama dari database", () => {
  assert.deepEqual(staleMembers({ lg: run(10), db: run(15), km: run(12) }), ["km"]);
});

test("staleMembers tanpa run kosong", () => {
  assert.deepEqual(staleMembers({}), []);
});

test("ganti semua: pekerjaan dan tahap diganti, tarif tetap, jam ditandai usulan AI", () => {
  const out = applyBriefToPricing(brief(), base(), "ganti", id);
  assert.equal(out.rate, 150000);
  assert.equal(out.summary, "ringkasan lama");
  assert.deepEqual(out.milestones.map((m) => m.title), ["Fondasi", "Panel admin"]);
  assert.deepEqual(out.items.map((i) => [i.title, i.hours, i.aiHours, i.milestone]), [
    ["Login", 6, 6, 0],
    ["Kelola guru", 12, 12, 1],
  ]);
  assert.deepEqual(out.outOfScope, ["Hosting", "Aplikasi HP"]);
});

test("ganti semua dengan tahap kosong memakai tahap lama", () => {
  const out = applyBriefToPricing(brief({ milestones: [] }), base(), "ganti", id);
  assert.deepEqual(out.milestones.map((m) => m.title), ["Desain"]);
  assert.deepEqual(out.items.map((i) => i.milestone), [0, 0]);
});

test("tambahkan: tahap bernama sama tidak dobel, item lama tetap di depan", () => {
  const out = applyBriefToPricing(brief({ milestones: ["desain ", "Panel admin"], items: [{ title: "Kelola guru", detail: "", hours: 12, milestone: 1 }] }), base(), "tambah", id);
  assert.deepEqual(out.milestones.map((m) => m.title), ["Desain", "Panel admin"]);
  assert.deepEqual(out.items.map((i) => [i.title, i.milestone]), [
    ["Desain halaman", 0],
    ["Kelola guru", 1],
  ]);
  assert.deepEqual(out.outOfScope, ["Hosting", "Aplikasi HP"]);
});

test("item tanpa judul dibuang dan jam negatif jadi 0", () => {
  const out = applyBriefToPricing(brief({ items: [{ title: "  ", detail: "", hours: 3, milestone: 0 }, { title: "Rekap", detail: "", hours: -4, milestone: 0 }] }), base(), "ganti", id);
  assert.deepEqual(out.items.map((i) => [i.title, i.hours]), [["Rekap", 0]]);
});
