# Ruang rancang (PM AI + Unit Prompt Engineer) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Halaman `/dashboard/p/[id]/rancang` tempat Rheva ngobrol dengan Project Manager AI sampai ide matang, menerapkan rangkuman ke daftar pekerjaan, lalu lima spesialis AI menyusun `AGENTS.md`, `CLAUDE.md`, prompt per tahap (dan rules Firebase kalau perlu).

**Architecture:** Data ruang rancang disimpan di `Project.design` lewat `Store` yang ada. Logika murni (rangkuman → daftar pekerjaan, status "perlu diulang", rapikan berkas, zip, pemilihan model) ada di `src/lib/rancang/*.ts` dan `src/lib/aiProfile.ts` tanpa impor server, diuji dengan `node --test`. Panggilan AI memakai helper `ask` yang sudah ada di `src/lib/agents.ts` (diekspor dan diberi profil model "rancang"); satu panggilan per aksi server, rangkaian spesialis dijalankan berurutan dari browser.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Zod 4, `@anthropic-ai/sdk`/Gemini lewat `src/lib/llm.ts`, test bawaan Node 24 (`node --test`, TypeScript langsung).

**Spec:** `docs/superpowers/specs/2026-12-06-ruang-rancang-design.md`

## Global Constraints

- Jangan commit atau push (folder belum di-track git; Rheva belum minta). Langkah "checkpoint" = `npm run lint` lolos.
- Backup sudah ada sebelum mulai: salin folder ke `../studio-iqbalabs-backup-20261206-rancang` (tanpa `node_modules`, `.next`) di Task 1 langkah pertama.
- Baca panduan terkait di `node_modules/next/dist/docs/` sebelum menulis route/page baru (aturan `AGENTS.md`).
- Semua AI hanya menyusun saran/draf; tidak ada yang mengubah harga/proposal atau mengirim ke client tanpa tombol Rheva.
- Stack bawaan: framework "Next.js, TypeScript, React, Tailwind CSS", database `mysql`, hosting "Vercel". Database per project bisa `mysql` atau `firebase`.
- Env model terpisah: `AI_PROVIDER_RANCANG`, `ANTHROPIC_MODEL_RANCANG`, `GEMINI_MODEL_RANCANG`; kosong = ikut `AI_PROVIDER`/`ANTHROPIC_MODEL`/`GEMINI_MODEL`.
- Satu aksi server = satu panggilan AI (batas `maxDuration` 300 detik).
- Data `design` tidak boleh muncul di `toPublic`, email, atau halaman client.
- Teks UI: bahasa Indonesia santai, "kamu", kalimat pendek konkret; tanpa "solusi/inovatif/seamless/wujudkan/profesional/berkualitas". Gaya visual "catatan" (token `.ds` di `dash.css`).
- Bahasa berkas keluaran: Indonesia; teks tampilan aplikasi client mengikuti `brief.lang`.
- Pertanyaan logika yang belum dijawab tidak menghentikan "Jalankan semua"; masuk berkas sebagai "belum diputuskan".
- Hapus item FAQ "Kodenya ditulis AI?" (ID dan EN) di `src/components/landing/copy.ts`.

## Review Focus

- PM mengembalikan `milestone` di luar jangkauan atau tahap kosong → daftar pekerjaan tetap valid (dijepit ke tahap terakhir, tahap kosong memakai tahap lama). Test di Task 3.
- "Tambahkan ke yang ada" dengan tahap bernama sama (beda huruf besar/spasi) → tidak dobel. Test di Task 3.
- PE menulis nama berkas aneh (`../x.md`, `src/app.ts`, `Tahap 1.md`) atau lupa `AGENTS.md` → berkas aneh dibuang, tanpa `AGENTS.md` gagal dengan pesan jelas. Test di Task 4.
- Project MySQL tapi PE menulis `firestore.rules` → dibuang; project Firebase → disimpan. Test di Task 4.
- Obrolan sangat panjang → yang dikirim ke AI hanya 20 pesan terakhir + rangkuman. Test di Task 3.

---

### Task 1: Pemilihan model per profil ("rancang")

**Files:**
- Create: `src/lib/aiProfile.ts`
- Modify: `src/lib/llm.ts` (`provider`, `modelName`, `generate`, `viaAnthropic`, `viaGemini`)
- Modify: `tsconfig.json` (`exclude` tambah `"tests"`), `package.json` (script `"test": "node --test tests/**/*.test.ts"`)
- Test: `tests/rancang/aiProfile.test.ts`

**Interfaces:**
- Produces: `type AiProfile = "rancang"`; `resolveAi(env: Record<string, string | undefined>, profile?: AiProfile): { provider: "anthropic" | "gemini"; model: string } | null`; `provider(profile?)`, `modelName(profile?)`, `generate(schema, { system, user, effort, maxTokens, profile? })`.

- [ ] **Step 1: Backup** `rsync -a --exclude node_modules --exclude .next studio-iqbalabs/ studio-iqbalabs-backup-20261206-rancang/` dari folder induk.
- [ ] **Step 2: Write the failing test** `tests/rancang/aiProfile.test.ts` (impor `../../src/lib/aiProfile.ts`):
  - tanpa key apa pun → `null`
  - `{ ANTHROPIC_API_KEY: "x" }` → `{ provider: "anthropic", model: "claude-opus-5-5" }`
  - `{ GEMINI_API_KEY: "g" }` → `{ provider: "gemini", model: "gemini-3.5-flash-lite" }`
  - `{ ANTHROPIC_API_KEY: "x", GEMINI_API_KEY: "g", AI_PROVIDER: "gemini", AI_PROVIDER_RANCANG: "anthropic", ANTHROPIC_MODEL_RANCANG: "claude-fable-5-2" }`: profil `"rancang"` → anthropic/`claude-fable-5-2`, tanpa profil → gemini
  - `{ GEMINI_API_KEY: "g", AI_PROVIDER_RANCANG: "anthropic" }` profil rancang → `null` (key Anthropic tidak ada)
  - `{ GEMINI_API_KEY: "g", GEMINI_MODEL: "a", GEMINI_MODEL_RANCANG: "b" }` → rancang `b`, tanpa profil `a`
- [ ] **Step 3: Run** `npm test` → FAIL (modul belum ada).
- [ ] **Step 4: Implement** `resolveAi` (aturan sama dengan `provider()` sekarang: `AI_PROVIDER` "gemini"/"anthropic"/"claude", kalau kosong Claude dulu; profil membaca `AI_PROVIDER_RANCANG` dulu, lalu model `<PROVIDER>_MODEL_RANCANG` dulu). Ubah `llm.ts` memakai `resolveAi(process.env, profile)`; `generate` meneruskan `profile` ke `viaAnthropic`/`viaGemini` supaya model yang benar dipakai. Pemanggil lama tanpa `profile` berperilaku sama.
- [ ] **Step 5: Run** `npm test` → PASS; `npm run lint` → tanpa galat.

### Task 2: Tipe data ruang rancang dan anggota baru di Staf AI

**Files:**
- Create: `src/lib/rancang/types.ts`
- Modify: `src/lib/types.ts` (`Project.design?: DesignState`)
- Modify: `src/lib/agentMeta.ts` (6 agen baru + `group`), `src/lib/agents.ts` (ekspor `ask`, parameter `profile`, teks `BASE`), `src/lib/ai.ts` (teks "manual"), `src/app/dashboard/staf-ai/page.tsx` (dua kelompok), `src/components/landing/copy.ts` (hapus FAQ)
- Test: `tests/rancang/agentMeta.test.ts`

**Interfaces:**
- Produces (`src/lib/rancang/types.ts`, tanpa impor runtime):
  ```ts
  export type MemberId = "lg" | "db" | "ux" | "km" | "pe";
  export type DbKind = "mysql" | "firebase";
  export interface Stack { framework: string; db: DbKind; auth: string; hosting: string; storage: string }
  export interface BriefItem { title: string; detail: string; hours: number; milestone: number }
  export interface DesignBrief { stack: Stack; goal: string; users: string[]; must: string[]; later: string[]; flows: string[]; rules: string[]; open: string[]; milestones: string[]; items: BriefItem[]; outOfScope: string[] }
  export interface ChatMsg { role: "rheva" | "pm"; text: string; at: string }
  export interface LogicQuestion { id: string; text: string }
  export interface MemberRun { at: string; model: string; markdown: string; edited?: string; editedAt?: string; questions?: LogicQuestion[] }
  export interface DesignFile { name: string; content: string }
  export interface DesignState { chat: ChatMsg[]; brief?: DesignBrief; briefAt?: string; briefBy?: "pm" | "rheva"; answers: Record<string, string>; runs: Partial<Record<MemberId, MemberRun>>; files?: { at: string; list: DesignFile[] }; versions: { at: string; list: DesignFile[] }[] }
  export const MEMBER_ORDER: MemberId[] = ["lg", "db", "ux", "km", "pe"];
  export const DEPENDS: Record<MemberId, MemberId[]> = { lg: [], db: ["lg"], ux: ["lg"], km: ["lg", "db"], pe: ["lg", "db", "ux", "km"] };
  ```
- Produces (`agentMeta.ts`): `AgentId` ditambah `"pm" | "lg" | "db" | "ux" | "km" | "pe"`; `AgentMeta.group?: "rancang"`; kode tampilan PM, LG, DB, UX, KM, PE; nama sesuai spec 6.1 dan 6.3 ("Project manager", "Analis logika & alur", "Perancang database", "Perancang UI/UX", "Penjaga keamanan", "Penyusun akhir"); `rules` mengikuti isi spec 6.1/6.3/6.4 (termasuk aturan Firebase di DB dan KM, larangan menambah fitur di PE).
- Produces (`agents.ts`): `export async function ask<T>(id: AgentId, schema: z.ZodType<T>, user: string, o: { effort: "low" | "medium" | "high"; maxTokens?: number; profile?: AiProfile })`.

- [ ] **Step 1: Write the failing test** `tests/rancang/agentMeta.test.ts`:
  - `AGENTS` punya 13 id unik
  - tepat 6 agen `group === "rancang"` dengan id `["pm","lg","db","ux","km","pe"]`
  - `rules` agen `db` dan `km` memuat kata "Firestore"; `rules` agen `pe` memuat "AGENTS.md"
- [ ] **Step 2: Run** `npm test` → FAIL.
- [ ] **Step 3: Implement** tipe dan meta.
  - `BASE` dan teks di `ai.ts` diganti dari "menulis semua kode secara manual" menjadi: Rheva merancang, membangun dengan bantuan alat AI coding, dan memeriksa semua kode sendiri.
  - Halaman Staf AI memisahkan kelompok "Tujuh AI pembantu" (tanpa group) dan "Ruang rancang" (group rancang), menampilkan `modelName("rancang")` di kelompok kedua.
  - Teks lain yang menyebut "tujuh"/"ketujuh" di `src` disesuaikan (`grep -rn "ketujuh\|tujuh AI" src`).
  - Hapus pasangan `['Kodenya ditulis AI?', …]` di ID dan padanannya di EN.
- [ ] **Step 4: Run** `npm test` → PASS; `npm run lint` → tanpa galat; `grep -rn "Kodenya ditulis AI\|Is the code written by AI" src` → kosong.

### Task 3: Logika murni rangkuman dan daftar pekerjaan

**Files:**
- Create: `src/lib/rancang/logic.ts` (impor hanya `import type`)
- Test: `tests/rancang/logic.test.ts`

**Interfaces:**
- Consumes: tipe Task 2; `Pricing` dari `src/lib/types.ts` (type-only).
- Produces:
  - `defaultStack(): Stack` → `{ framework: "Next.js, TypeScript, React, Tailwind CSS", db: "mysql", auth: "Login sendiri (email dan kata sandi)", hosting: "Vercel", storage: "Belum ditentukan" }`
  - `emptyDesign(): DesignState`
  - `trimChat(chat: ChatMsg[], n?: number): ChatMsg[]` (default 20, pesan terakhir)
  - `memberText(run: MemberRun): string` (`edited ?? markdown`)
  - `staleMembers(runs: DesignState["runs"]): MemberId[]`
  - `applyBriefToPricing(brief: DesignBrief, base: Pricing, mode: "ganti" | "tambah", newId: () => string): Pricing`

- [ ] **Step 1: Write the failing test** `tests/rancang/logic.test.ts`:
  - `trimChat` 25 pesan → 20 terakhir, urutan tetap.
  - `staleMembers` (waktu sebagai string ISO, ditulis di sini sebagai angka urutan):
    - lg.at=10, db.at=5, km.at=20 → `["db"]` (km lebih baru dari lg dan db)
    - lg.at=10 dengan editedAt=30, ux.at=20 → `["ux"]`
    - lg.at=10, db.at=15, km.at=12 → `["km"]` (db lebih baru dari km)
    - tanpa runs → `[]`
  - `applyBriefToPricing` "ganti": base rate 150000 tetap, items diganti, `aiHours === hours`, milestone 9 dengan 2 tahap → 1, tahap kosong di brief → tahap base dipakai, `outOfScope` diganti.
  - "tambah": base tahap `["Desain"]` + brief `["desain ", "Panel admin"]` → tahap `["Desain","Panel admin"]`; item brief di tahap brief index 1 masuk ke index 1 gabungan; outOfScope digabung tanpa duplikat; item base tetap di depan.
  - item brief dengan judul kosong dibuang; jam negatif → 0.
- [ ] **Step 2: Run** `npm test` → FAIL.
- [ ] **Step 3: Implement** fungsi di atas. `staleMembers`: anggota basi kalau punya run dan salah satu dependensinya punya waktu efektif (`editedAt ?? at`) lebih baru dari `at` anggota itu.
- [ ] **Step 4: Run** `npm test` → PASS.

### Task 4: Rapikan berkas final dan zip

**Files:**
- Create: `src/lib/rancang/files.ts`, `src/lib/rancang/zip.ts`
- Test: `tests/rancang/files.test.ts`

**Interfaces:**
- Produces:
  - `finalizeFiles(files: DesignFile[], db: DbKind): DesignFile[]`. Nama yang boleh: `AGENTS.md`, `CLAUDE.md`, `tahap-<n>.md`, `firestore.rules`, `storage.rules`. Nama dinormalkan: trim, huruf kecil kecuali dua nama besar itu, `Tahap 1.md` → `tahap-1.md`. Yang lain dibuang. `CLAUDE.md` selalu berisi tepat `"@AGENTS.md\n"`. `.rules` dibuang kalau `db === "mysql"`. Urutan: AGENTS, CLAUDE, tahap menaik, rules. Tanpa `AGENTS.md` → `throw new Error("Penyusun akhir tidak menulis AGENTS.md, coba ulang")`.
  - `pushVersion(state: DesignState, list: DesignFile[], at: string, keep?: number): DesignState`. Versi lama masuk `versions` (terbaru dulu, maksimal 5), `files` diganti.
  - `zipFiles(files: DesignFile[]): Uint8Array`. Zip metode store (tanpa kompresi), CRC-32, nama UTF-8, tanpa dependensi.

- [ ] **Step 1: Write the failing test** `tests/rancang/files.test.ts`:
  - `finalizeFiles` dengan `["../x.md","src/app.ts","Tahap 2.md","tahap-1.md","AGENTS.md","CLAUDE.md","firestore.rules"]`, db mysql → nama `["AGENTS.md","CLAUDE.md","tahap-1.md","tahap-2.md"]`, CLAUDE berisi `"@AGENTS.md\n"`.
  - Sama dengan db firebase → `firestore.rules` ada di akhir.
  - Tanpa AGENTS.md → `assert.throws(…, /AGENTS.md/)`.
  - `CLAUDE.md` tidak ada di masukan → tetap dibuat.
  - `pushVersion` 7 kali → `versions.length === 5`, `files.at` terakhir.
  - `zipFiles` dua berkas (salah satunya berisi "é") → tulis ke `os.tmpdir()`, `spawnSync("unzip", ["-t", path])` status 0, `unzip -p path AGENTS.md` sama dengan isinya.
- [ ] **Step 2: Run** `npm test` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test` → PASS.

### Task 5: Server: obrolan PM, rangkuman, terapkan ke daftar pekerjaan

**Files:**
- Create: `src/lib/rancang/server.ts` (`import "server-only"`)
- Modify: `src/lib/ops.ts` (ekspor `blankPricing(s: Settings, lang: Lang): Pricing` = `pricingFromAnalysis` dengan analisis kosong)
- Create: `src/app/actions/rancang.ts` (`"use server"`, pola `run` yang sama dengan `actions/agents.ts`)

**Interfaces:**
- Consumes:
  - `ask` (Task 2) dengan `profile: "rancang"`
  - `emptyDesign`, `trimChat`, `applyBriefToPricing`, `defaultStack` (Task 3)
  - `ops.savePricing`, `ops.blankPricing`, `logAgent`, `log`
- Produces (server.ts):
  - `projectFacts(p: Project, s: Settings): string`: kebutuhan, jawaban client, analisis/konsultan, daftar pekerjaan, proposal + status disetujui.
  - `pmTurn(id: string, text: string): Promise<DesignState>`: skema Zod `{ reply: string; brief: DesignBrief }` (stack.db enum `"mysql" | "firebase"`). Pesan Rheva dan balasan PM ditambahkan ke `chat`; `brief` diganti; `briefBy = "pm"`. Konteks: facts + rangkuman terakhir (atau `defaultStack()` kalau belum ada) + `trimChat`. Tidak di-log per pesan.
  - `saveBrief(id: string, brief: DesignBrief): Promise<void>`: `briefBy = "rheva"`.
  - `applyBrief(id: string, mode: "ganti" | "tambah"): Promise<void>`: `OpError("Belum ada rangkuman")` tanpa brief; base = `p.pricing ?? ops.blankPricing(s, p.brief.lang)`; lalu `ops.savePricing` (yang sudah menolak setelah disetujui); log `"Menerapkan rangkuman ide ke daftar pekerjaan (ganti|tambah)"`.
  - helper internal `withDesign(id, fn)`: baca project terbaru, isi `design ??= emptyDesign()`, jalankan fn, simpan dengan `updatedAt`.
- Produces (actions): `pmSendAction(id, text)`, `saveBriefAction(id, brief)`, `applyBriefAction(id, mode)` → `AgentResult`. `pmSendAction` menolak teks kosong atau lebih dari 6000 karakter.

- [ ] **Step 1: Implement** sesuai interface. Instruksi PM (`rules` agen `pm`, Task 2) yang dikirim lewat `ask` mencakup: tanya satu-dua hal per giliran, kejar logika/peran/alur/kasus pinggir, tanyakan stack lebih awal kalau mengarah ke Firebase, tanpa rupiah, rangkuman selalu lengkap.
- [ ] **Step 2: Run** `npm run lint` → tanpa galat.
- [ ] **Step 3: Verify** `grep -n "design" src/lib/public.ts` → kosong (data tidak bocor ke client).

### Task 6: Server: anggota unit, jawaban logika, unduhan

**Files:**
- Modify: `src/lib/rancang/server.ts`
- Modify: `src/app/actions/rancang.ts`
- Create: `src/app/dashboard/p/[id]/rancang/unduh/route.ts`

**Interfaces:**
- Consumes: `memberText`, `DEPENDS`, `staleMembers` (Task 3); `finalizeFiles`, `pushVersion`, `zipFiles` (Task 4); `ask`.
- Produces:
  - `runMember(id: string, m: MemberId): Promise<MemberRun>`. `OpError("Ngobrol dulu sama PM sampai ada rangkuman ide")` tanpa brief. Masukan: facts + brief + jawaban logika (yang belum dijawab ditulis "belum diputuskan: <pertanyaan>") + teks dependensi (`memberText`). Proposal yang disetujui dipakai kalau ada, kalau tidak daftar pekerjaan sekarang dengan catatan "belum disetujui". Anggota yang dimatikan (`agentOn` false) dilewati; PE diberi tahu bagian mana yang tidak dirancang.
    - Skema LG `{ markdown: string; questions: { id: string; text: string }[] }`
    - Skema DB/UX/KM `{ markdown: string }`
    - Skema PE `{ files: { name: string; content: string }[] }`. Hasil → `finalizeFiles(…, brief.stack.db)` → `pushVersion`. `markdown` PE = daftar berkas dan ukurannya.
    - `effort: "high"`, `maxTokens` 16000 (PE 32000).
    - `logAgent(m, "<Nama> selesai untuk <judul>", p.id)`.
  - `saveMemberEdit(id: string, m: MemberId, markdown: string): Promise<void>`: set `edited`, `editedAt`.
  - `saveAnswers(id: string, answers: Record<string, string>): Promise<void>`.
  - Actions: `runMemberAction(id, m)`, `saveMemberEditAction(id, m, markdown)`, `saveAnswersAction(id, answers)`.
  - Route `GET /dashboard/p/[id]/rancang/unduh`:
    - `isFounder()` false → 401
    - tanpa berkas → 404
    - selain itu `application/zip`, `Content-Disposition: attachment; filename="rancang-<number atau id>.zip"`, `Cache-Control: no-store`
    - query `?f=<nama>` mengembalikan satu berkas `text/markdown; charset=utf-8` (`text/plain` untuk `.rules`)

- [ ] **Step 1: Implement** sesuai interface (baca `node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md` dulu).
- [ ] **Step 2: Run** `npm run lint` → tanpa galat.
- [ ] **Step 3: Verify** tanpa login: `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/dashboard/p/<id>/rancang/unduh` → `401`.

### Task 7: Halaman ruang rancang

**Files:**
- Create: `src/app/dashboard/p/[id]/rancang/page.tsx`
- Create: `src/components/dash/rancang/RancangRoom.tsx`, `PmChat.tsx`, `BriefPanel.tsx`, `UnitPanel.tsx`, `FilesPanel.tsx`
- Modify: `src/app/dashboard/p/[id]/page.tsx` (tombol `Ruang rancang` di `.hd .acts`)
- Modify: `src/app/dash.css` (blok `/* Ruang rancang */`, kelas berawalan `rr-`)

**Interfaces:**
- Consumes: semua action Task 5–6; `MEMBER_ORDER`, `staleMembers`, `emptyDesign`, `defaultStack`; `AGENTS` (nama/kode); `modelName("rancang")`.
- Produces: halaman; props `RancangRoom({ id, title, number, approved, design, model, off })`. `design: DesignState`, `off: AgentId[]` = agen rancang yang dimatikan.

- [ ] **Step 1: Implement** halaman.
  - **Dua kolom** (bertumpuk di HP).
  - **Kiri: chat PM.**
    - Riwayat pesan dan isian teks dengan tombol Kirim. Ctrl/Cmd+Enter juga mengirim.
    - Status "PM lagi mikir…".
    - Galat tampil di bawah isian, dan teks yang diketik tidak hilang.
  - **Kanan atas: rangkuman.**
    - Ditampilkan per bagian. Stack punya pilihan database MySQL atau Firebase.
    - Tombol "Ubah" membuka isian per bagian (daftar = satu baris per butir), lalu "Simpan".
    - "Pakai ke daftar pekerjaan" membuka konfirmasi dengan pilihan "Ganti semua" / "Tambahkan", plus ringkasan jumlah pekerjaan dan tahap.
    - Tombol itu nonaktif dengan keterangan kalau `approved`.
  - **Kanan tengah: unit.**
    - Lima kartu sesuai `MEMBER_ORDER`. Status per kartu: belum, sedang kerja, selesai, perlu diulang, galat, dimatikan.
    - "Jalankan semua" memanggil `runMemberAction` berurutan dan berhenti di galat pertama.
    - Tiap kartu: tombol ulang, pratinjau markdown (teks dengan `white-space: pre-wrap`), dan "Ubah" ke textarea lalu Simpan.
    - Kartu LG menampilkan pertanyaan dengan isian jawaban dan "Simpan jawaban".
    - Peringatan "Hasilnya masih draf" kalau belum `approved`.
  - **Kanan bawah: berkas.**
    - Daftar berkas versi terbaru, pratinjau berkas terpilih, tombol "Salin", "Unduh" (pakai `?f=`), dan "Unduh semua (.zip)".
    - Pilihan versi sebelumnya (hanya lihat).
  - Halaman `page.tsx`: `notFound()` kalau project tidak ada; `approved = ["disetujui","berjalan","selesai"].includes(p.stage)`.
- [ ] **Step 2: Run** `npm run lint` dan `npm run build` → lolos.
- [ ] **Step 3: Verify di browser** (CDP, lebar 1280 dan 390, login lokal):
  - halaman tampil tanpa error konsol dan tanpa scroll samping
  - tombol di halaman project membuka ruang rancang
  - "Jalankan semua" tanpa rangkuman menampilkan pesan "Ngobrol dulu sama PM…"

### Task 8: Uji langsung dengan AI dan rapikan

**Files:** tidak ada file baru kecuali perbaikan dari temuan.

- [ ] **Step 1: Backup MySQL lokal** (`mysqldump` tabel `studio_*`) sebelum uji.
- [ ] **Step 2: Uji end-to-end** pada project uji (buat lewat "Isi data contoh", pakai satu request contoh):
  1. Kirim 2 pesan ke PM, lalu pastikan rangkuman terisi dan stack ada.
  2. Ubah stack ke Firebase lewat panel, lalu Simpan.
  3. "Pakai ke daftar pekerjaan" → "Ganti semua", lalu pastikan editor harga berisi pekerjaan dari rangkuman.
  4. "Jalankan semua", lalu pastikan kelima kartu selesai, LG punya pertanyaan, dan berkas berisi `AGENTS.md`, `CLAUDE.md`, `tahap-*.md`, `firestore.rules`.
  5. Unduh zip, lalu `unzip -t` lolos.
  6. Pastikan halaman client project itu tidak memuat teks rangkuman (`curl` halaman `/p/<token>`, cari judul fitur unik).
- [ ] **Step 3: Pulihkan MySQL** dari backup, lalu hapus data contoh.
- [ ] **Step 4: Run** `npm test`, `npm run lint`, `npm run build` → semua lolos.
- [ ] **Step 5: Perbarui memori** `studio-design-direction.md`/`MEMORY.md` hanya kalau ada keputusan baru dari Rheva selama eksekusi.
