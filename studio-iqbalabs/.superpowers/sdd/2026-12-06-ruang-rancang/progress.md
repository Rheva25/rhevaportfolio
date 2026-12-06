# SDD ledger — plan: docs/superpowers/plans/2026-12-06-ruang-rancang.md
Spec: docs/superpowers/specs/2026-12-06-ruang-rancang-design.md
Setup: Ruling: no git worktree/commits — folder is untracked inside the portfolio repo and Rheva has not asked for commits — backup at ../studio-iqbalabs-backup-20261206-rancang instead; ledger kept by hand (task-start/task-done scripts need git) — cost if wrong: no per-task diff range, review uses backup diff.
Pre-flight: T1→T2 AiProfile type ok; T2→T5/T6 ask(id, schema, user, {effort,maxTokens,profile}) ok; T3→T5/T6 logic fns ok; T4→T6 finalizeFiles(files, db)/pushVersion/zipFiles ok; no conflicts.
Task 1: complete (no commits per Setup ruling; tests: npm test → 6/6 pass; npm run lint → clean)
Task 2: complete (tests: npm test → 9/9 pass; lint clean; grep "Kodenya ditulis AI" src → empty)
Task 3: Ruling: MEMBER_ORDER/DEPENDS live in src/lib/rancang/logic.ts, not types.ts — node --test cannot load a runtime import from an extensionless "./types", and types.ts stays type-only — cost if wrong: none, later tasks import them from logic.ts.
Task 3: complete (tests: npm test → 21/21 pass; lint clean)
Task 4: Ruling: zipFiles lives in src/lib/rancang/files.ts (no separate zip.ts) — same node --test extensionless-import limit — cost if wrong: none.
Task 4: complete (tests: npm test → 27/27 pass incl. unzip -t; lint clean)
Task 5: complete (lint clean; npm test 27/27; grep design src/lib/public.ts → empty)
Task 6: complete (lint clean; GET /dashboard/p/<id>/rancang/unduh without login → 401)
Task 7: Ruling: "Jalankan semua" and per-card run buttons are disabled until a brief exists (plan said show the server message) — clearer than a red "Gagal" card; the server still rejects with "Ngobrol dulu sama PM…" if called — cost if wrong: none.
Task 7: complete (lint, npm test 27/27, build ok; browser 1280/390: link from project page, 4 panels, no console errors, no h-scroll)
Task 8: complete (live run on sample "Aplikasi simpan pinjam koperasi" with gemini-3.5-flash-lite: PM 2 turns 3-4s, brief db=firebase, 7 items applied (ganti), Jalankan semua 25s all 5 Selesai, LG 5 questions, files AGENTS/CLAUDE/tahap-1..4/firestore.rules, zip unzip -t ok, client page has no design text; MySQL restored from backup; npm test 27/27, lint 0, build ok)
Task 8: Ruling: database pill neutral blue for both MySQL and Firebase (was yellow for Firebase) — yellow means "butuh tindakanmu" in the studio color rules — cost if wrong: none.
Final review: fresh reviewer (opus) — verdict "With fixes": 1 Critical, 5 Important, 12 Minor.
Final: fixed Critical PE max_tokens 32000 rejected by Anthropic SDK non-streaming (>~21.333) — MEMBER_BUDGET all ≤21000, effort medium — test "batas token tiap anggota…" RED→GREEN, suite 34/34
Final: fixed Important #2 page missing requireFounder — added await requireFounder() in rancang/page.tsx — verified by lint/build (no unit test possible for a server page)
Final: fixed Important #3 re-run overwrote Rheva's edits — planRun() runs only missing/stale + dependents; confirm dialog before overwriting edited runs (all-run and per-card) — tests "planRun: …" RED→GREEN, suite 34/34
Final: fixed Important #4 answers not sent to PM / lost after LG re-run — answers stored as {q,a}; answersText() in logic.ts sends all answered + current open; included in PM prompt — tests "answersText: …" RED→GREEN, suite 34/34
Final: fixed Important #5 timeouts/rejections stuck UI and lost chat text — try/catch in UnitPanel.runOne and PmChat; Gemini timeout 240s for rancang profile; friendly timeout text — verified by lint/build + live run (UI paths not unit-testable)
Final: fixed Important #6 design blob inside project doc — moved to store.getDesign/saveDesign (MySQL studio_design table, local db.designs, Firestore studio_design), deleted with projects; capDesign() limits chat 300, versions 3, texts 60k — test "capDesign …" RED→GREEN, suite 34/34; live re-run: design 38 KB in studio_design, 0 projects carry design; "Hapus data contoh" removed the design row
Final: minor (deferred): brief/answers changes don't mark members stale
Final: minor (deferred): finalizeFiles strict names (agents.md, tahap-1-fondasi.md dropped silently, tahap-01 vs tahap-1)
Final: minor (deferred): non-integer stage number in brief form gives generic error
Final: minor (deferred): "Pakai ke daftar pekerjaan" enabled for rejected projects with misleading error
Final: minor (deferred): savePricing silently truncates outOfScope to 20 / clamps term triggers after "ganti"
Final: minor (deferred): Gemini 404 error names GEMINI_MODEL even for rancang profile
Final: minor (deferred): invalid AI_PROVIDER_RANCANG overrides a valid global AI_PROVIDER
Final: minor (deferred): clipboard writeText rejection unhandled in FilesPanel
Final: minor (deferred): PM never logged so Staf AI shows 0 jobs for PM
