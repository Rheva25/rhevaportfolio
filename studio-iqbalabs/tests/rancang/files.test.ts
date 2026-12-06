import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { finalizeFiles, pushVersion, zipFiles } from "../../src/lib/rancang/files.ts";
import { emptyDesign } from "../../src/lib/rancang/logic.ts";

const f = (name: string, content = `isi ${name}`) => ({ name, content });
const messy = () => ["../x.md", "src/app.ts", "Tahap 2.md", "tahap-1.md", "AGENTS.md", "CLAUDE.md", "firestore.rules"].map((n) => f(n));

test("project MySQL: nama aneh dan rules dibuang, urutan rapi, CLAUDE.md menunjuk AGENTS.md", () => {
  const out = finalizeFiles(messy(), "mysql");
  assert.deepEqual(out.map((x) => x.name), ["AGENTS.md", "CLAUDE.md", "tahap-1.md", "tahap-2.md"]);
  assert.equal(out[1].content, "@AGENTS.md\n");
});

test("project Firebase: firestore.rules disimpan di akhir", () => {
  const out = finalizeFiles(messy(), "firebase");
  assert.deepEqual(out.map((x) => x.name), ["AGENTS.md", "CLAUDE.md", "tahap-1.md", "tahap-2.md", "firestore.rules"]);
});

test("tanpa AGENTS.md gagal dengan pesan jelas", () => {
  assert.throws(() => finalizeFiles([f("tahap-1.md")], "mysql"), /AGENTS\.md/);
});

test("CLAUDE.md tetap dibuat walau tidak ditulis penyusun", () => {
  const out = finalizeFiles([f("AGENTS.md"), f("tahap-10.md"), f("tahap-2.md")], "mysql");
  assert.deepEqual(out.map((x) => x.name), ["AGENTS.md", "CLAUDE.md", "tahap-2.md", "tahap-10.md"]);
});

test("pushVersion menyimpan maksimal 5 versi lama, berkas terbaru di files", () => {
  let st = emptyDesign();
  for (let i = 1; i <= 7; i++) st = pushVersion(st, [f("AGENTS.md", `v${i}`)], `2026-12-06T00:00:0${i}Z`);
  assert.equal(st.versions.length, 5);
  assert.equal(st.files?.at, "2026-12-06T00:00:07Z");
  assert.equal(st.versions[0].list[0].content, "v6");
});

test("zipFiles menghasilkan zip yang valid dan isinya utuh", () => {
  const dir = mkdtempSync(join(tmpdir(), "rancang-"));
  const path = join(dir, "x.zip");
  const files = [f("AGENTS.md", "# Halo\nCafé é ✓\n"), f("tahap-1.md", "langkah satu")];
  writeFileSync(path, zipFiles(files));
  assert.equal(spawnSync("unzip", ["-t", path]).status, 0);
  assert.equal(spawnSync("unzip", ["-p", path, "AGENTS.md"]).stdout.toString(), "# Halo\nCafé é ✓\n");
});
