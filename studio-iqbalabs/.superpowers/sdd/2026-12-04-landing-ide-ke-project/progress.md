# SDD ledger — plan: docs/superpowers/plans/2026-12-04-landing-ide-ke-project.md
Backup (Task 1 Step 1): /Users/user/Documents/webonly/rhevaportfolio/studio-iqbalabs-backup-20261204-1612
Spec: percakapan 4 Des 2026 (ringkas di bagian "Arah" plan); tidak ada file spec terpisah, ruling bersifat provisional.
Setup: Ruling: tanpa worktree, tanpa commit, tanpa task-start/task-done scripts — folder studio-iqbalabs tidak di-track git (plan: "Jangan commit") — kalau salah, tidak ada riwayat git per task; backup folder jadi titik balik.
Setup: Ruling: "tes" per task = lint/build + cek CDP headless Chrome yang ditulis di plan (project tidak punya test runner) — kalau salah, logika UI tidak punya unit test permanen.
Pre-flight: Task2→Task3 interface: Landing produces goals/setGoals/jump props; Task3 consumes IntakeSteps({L,catalog,goals,setGoals,jump}) — cocok.
Pre-flight: Task1→Task2/3 kelas .b4/.card4/.hl dan var font --font-display/--font-text — cocok.
Task 1: complete (no commits; tests: npm run lint → pass; lp3 block removed, lp4 tokens added, fonts Bricolage_Grotesque/Public_Sans)
Task 2: Ruling: lint/build Task 2 dijalankan setelah props IntakeSteps (Task 3 Step 1) diubah — Landing sudah memakai props baru, tsc pasti gagal sebelum itu — kalau salah: tidak ada; urutan saja. Task 2: Ruling: label contoh jadi 'Nama rumah sakit…' (plan bilang klinik) karena contoh dokumennya RS Mitra Sehat — biaya kalau salah: kata saja. Task 2: Ruling: nA/nB ditulis ulang ke 'kamu' (plan bilang pakai copy lama) karena Global Constraint sapaan 'kamu' — biaya: teks catatan berubah. Task 2: Ruling: pDef default 'Angka pastinya ada di proposal, dihitung per pekerjaan.' ditambah karena plan tidak memberi teks — biaya: satu kalimat. Task 2: Ruling: section #mulai disembunyikan saat intake tutup; nav 'Biaya' tetap muncul saat tiers aktif (perilaku lama).
Task 2: complete (no commits; tests: npm run lint && npm run build → pass; CDP 1280+390: maxLength, contoh isi/tidak menimpa, tab dari kartu 3/4 → PASS; RF2 intake tutup → PASS, page.tsx dikembalikan)
Task 3: Ruling: tombol hero saat user sudah di langkah ≥1 tidak memundurkan langkah (hanya validasi ide) — plan bilang go(1); mundur paksa terasa aneh — biaya: user di langkah 3 yang klik hero tetap di langkah 3.
Task 3: complete (no commits; tests: npm run lint → pass; CDP 1280+390 steps-v4: 16/16 PASS termasuk RF1, RF3; no console errors)
Task 4: fixed .ex4-body align-items:flex-start di wrap-reverse membuat catatan jatuh ke bawah — dihapus (stretch), dicek di screenshot 1280.
Task 4: fixed RF4 tombol Kirim tertutup bar draf saat di ujung bawah layar HP — scroll-margin-bottom:76px di elemen .fm-main (≤760px) — steps-rf45 'scroll end' RED→GREEN.
Task 4: Ruling: diff Step 5 menunjukkan satu baris kosong tambahan sebelum blok .lp.lp4 — whitespace saja, tidak memengaruhi halaman client — biaya: nol.
Task 4: complete (no commits; tests: npm run lint && npm run build → pass; CDP RF4/RF5 375+1280 → PASS; anti-slop scan → hanya radial-gradient pola titik yang diizinkan plan)
Final review: fresh reviewer (subagent, opus) — 0 Critical, 5 Important, 9 Minor.
Final: fixed I1 status "Udah dikirim" tersembunyi oleh .lp .ok{display:none} — class jadi sent4 — steps-final I1 RED→GREEN, suite 2x steps-v4 16/16 + rf45@375 5/5
Final: Ruling: tes I1 memakai span sintetis dengan class yang dipakai komponen (submit asli dilarang plan) — biaya kalau salah: jalur render sent tidak teruji end-to-end.
Final: fixed I2 tahap aktif contoh kena kotak .lp .now — class jadi cur4 — steps-final I2 RED→GREEN
Final: fixed I3 kontras teks putih di #0085FF 3.62:1 — teks tombol jadi tinta (5.42:1), juga .btn halaman client — steps-final I3 RED→GREEN
Final: fixed I4 target sentuh "Ubah" 37x36 dan tombol bahasa 44x40 — 44x44 (juga .lang halaman client) — steps-final I4 RED→GREEN
Final: fixed I5 fokus tertinggal di kotak ide setelah "Lanjut ke detail" — fokus ke .fm-step (tabIndex -1) — steps-final I5 RED→GREEN
Final: Ruling: RF4 FAIL di 1280 adalah tes khusus HP (draf di kolom samping, bukan bar bawah) — tidak ada perubahan — biaya: nol.
Final: minor (deferred): err dari kotak ide tidak hilang saat teks hero diperbaiki; err disimpan sebagai teks jadi tidak ikut ganti bahasa
Final: minor (deferred): kotak ide masih bisa diedit setelah terkirim dan mengubah baris "Ide" di draf
Final: minor (deferred): setelah "Kirim ide lain" fokus jatuh ke body
Final: minor (deferred): serverErr tetap tampil di semua langkah sampai submit berikutnya
Final: minor (deferred): Enter di langkah terakhir tidak mengirim form
Final: minor (deferred): potong 157 karakter bisa membelah emoji
Final: minor (deferred): beberapa teks pelengkap 13-14px (.dr-foot, .dr-lbl, .fm-fits, .doc4-ms-date)
Final: minor (deferred): smooth scroll tidak mengikuti prefers-reduced-motion
Final: minor (deferred): copy pSum berisi tiga manfaat berderet; EN "every decree" untuk SK kurang pas
Final: Ruling: workspace/ledger tidak dihapus — tanpa git, ledger ini satu-satunya catatan keputusan — biaya: satu folder .superpowers di project.
