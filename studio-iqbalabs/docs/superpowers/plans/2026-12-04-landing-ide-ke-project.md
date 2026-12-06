# Landing "Dari ide ke project" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build ulang landing page studio.iqbalabs.id jadi tempat client langsung menumpahkan idenya, lalu ide itu berjalan jadi draf, proposal, dan project, tanpa tampilan atau kalimat yang terasa buatan AI.

**Architecture:** Halaman tetap satu komponen client `Landing.tsx` yang memanggil `IntakeSteps.tsx`. Bedanya, isian ide (`goals`) sekarang dipegang `Landing` supaya kotak ide di bagian atas dan langkah 1 form adalah field yang sama. Gaya baru ditulis di scope `.lp.lp4` di `landing.css`. Aturan dasar `.lp` dan `.lp.cp` tidak disentuh karena dipakai halaman client `/p/[token]`.

**Tech Stack:** Next.js 16.4.6 (App Router), React 19.3, TypeScript, CSS biasa (tanpa Tailwind di landing), `next/font/google`.

**Spec:** Percakapan 4 Des 2026 dengan Rheva. Ringkasannya ada di bagian "Arah" di bawah, dan itu yang jadi acuan.

## Arah

- **Konsep:** studio tempat client meluapkan ide yang nanti dibangun jadi project. Hal pertama yang dilihat dan dipakai pengunjung adalah kotak untuk menulis idenya, bukan deretan klaim.
- **Gaya visual:** dari hasil `ui-ux-pro-max`, gaya Neubrutalism dipilih karena cocok dengan logo (kartun bergaris hitam tebal) dan dibuat lebih kalem: garis hitam 2px, bayangan keras tanpa blur, sudut 10px mengikuti logo yang membulat, latar putih, dan pola titik ala buku catatan hanya di kotak ide. Saran default skill (latar hitam pekat, Space Grotesk, animasi scroll berat) **ditolak** karena itu tampilan "creative portfolio" pasaran.
- **Warna, hanya dari logo:** tinta `#0B0B0F`, biru logo `#0085FF` untuk aksi, biru tua `#0059B3` untuk teks link (kontras 4.5:1 di atas putih), dan stabilo `#FFE14D` khusus untuk menandai teks ide. Abu-abu cuma dua: `#5A5F6B` (teks pelengkap) dan `#E4E6EA` (garis tipis).
- **Font (hasil pencarian `ui-ux-pro-max`, disaring):** Bricolage Grotesque untuk judul, Public Sans untuk isi.
- **Susunan halaman:** header → kotak ide → "Dari coretan sampai jadi" (4 kartu tahap + contoh proposal dan halaman project) → karya → form detail 4 langkah dengan draf di samping → tanya jawab → footer.
- **Alur form** yang sudah disetujui dipertahankan: simulasi biaya menyatu ke form, ada draf hidup di samping, dan cocok-anggaran. Urutannya berubah: ide dulu, baru jenis dan fitur.

## Global Constraints

- Tidak ada: gradien, bayangan blur, glassmorphism, emoji sebagai ikon, animasi saat scroll, angka prestasi, testimoni, atau logo klien karangan.
- Bayangan hanya `4px 4px 0 #0B0B0F` (saat ditekan `2px 2px 0`, digeser `translate(2px,2px)`). Transisinya 120ms dan mati kalau `prefers-reduced-motion: reduce`.
- Warna hanya dari token di "Arah". Setiap hex ditulis sekali di blok token `.lp.lp4`, lalu komponen memakai `var(--…)`.
- Ukuran minimum: teks isi 16px, target sentuh 44×44px, kontras teks 4.5:1.
- Nama field form yang dikirim ke `submitIntake` tidak berubah: `lang service goals users features featuresOther refs deadline budget name email org phone website`.
- `goals` minimal 15 karakter (aturan server di `src/lib/ops.ts:77`) dan maksimal 3000 (`maxLength={3000}` di semua textarea ide).
- Bahasa: ID dan EN. Sapaan ID memakai **"kamu"** dan gaya santai yang sopan (keputusan ini menunggu konfirmasi Rheva, lihat Handoff).
- **Aturan kalimat (anti kalimat AI)**, berlaku untuk semua teks ID dan EN:
  - Tidak ada pasangan kalimat simetris ("Saya X. Saya juga Y.").
  - Tidak ada daftar tiga sifat atau tiga manfaat berderet.
  - Tidak ada pola "Bukan X, tapi Y", tanda titik dua di judul, atau em dash.
  - Kata yang dilarang: solusi, inovatif, transformasi, seamless, wujudkan, mudah dan cepat, terpercaya, profesional, berkualitas.
  - Kalimat pendek dan konkret, menyebut benda nyata (buku antrean, Excel, loket), bukan konsep.
- Teks ID di Task 2 dan Task 3 adalah teks final. Implementer hanya menerjemahkan ke EN dengan aturan yang sama dan tidak menambah kalimat.
- Jangan commit: folder `studio-iqbalabs` tidak di-track git. Sebelum mengubah apa pun, salin `src` ke `../studio-iqbalabs-backup-<YYYYMMDD-HHMM>`.
- Jangan kirim form sungguhan saat verifikasi, karena masuk ke MySQL lokal dan memicu analisis AI.
- Aturan `AGENTS.md`: panduan font (`node_modules/next/dist/docs/01-app/01-getting-started/13-fonts.md`) sudah dibaca. Baca panduan lain di folder itu sebelum memakai API Next selain `next/font`.

## Review Focus

1. **Ide ditulis lalu bahasa diganti:** teks di kotak ide dan di form tetap ada (state dipegang `Landing`). Dites di Task 3.
2. **Form ditutup dari dashboard (`intake.open = false`):** kotak ide diganti pesan "lagi nggak nerima project", form hilang, halaman tidak error. Dites di Task 2.
3. **Ide sangat panjang (3000 karakter, satu kata panjang tanpa spasi):** draf memotongnya di 160 karakter dengan "…", dan tidak ada scroll ke samping. Dites di Task 3.
4. **HP 375px:** bar draf yang menempel di bawah tidak menutupi tombol "Kirim", dan `scrollWidth === clientWidth`. Dites di Task 4.
5. **Keyboard dan reduced motion:** Tab dari kotak ide sampai tombol "Lanjut" punya fokus yang terlihat, dan dengan `prefers-reduced-motion` tidak ada `transform` di kartu dan tombol. Dites di Task 4.

---

### Task 1: Font dan token gaya

**Files:**
- Modify: `src/app/layout.tsx` (ganti `Source_Serif_4`/`Source_Sans_3` dengan `Bricolage_Grotesque`/`Public_Sans`)
- Modify: `src/app/landing.css` (hapus seluruh blok `.lp.lp3` di akhir file, ganti dengan blok `.lp.lp4` berisi token dan komponen dasar)

**Interfaces:**
- Produces: variabel font `--font-display` (Bricolage Grotesque, weight variable) dan `--font-text` (Public Sans, weight variable) di `<html>`.
- Produces: kelas di dalam `.lp.lp4`:
  - `.b4`: tombol utama, biru, garis 2px tinta, bayangan keras.
  - `.b4.ghost`: putih bergaris.
  - `.b4.lg`: tinggi 56px.
  - `.card4`: kotak putih, garis 2px tinta, radius 10px, bayangan keras.
  - `.hl`: latar stabilo untuk teks ide.
  - `.muted`.
  - `.w`: dipakai dari `.lp`.

- [ ] **Step 1: Backup**

Run: `cp -R src ../studio-iqbalabs-backup-$(date +%Y%m%d-%H%M)/src` (buat foldernya dulu)
Expected: folder backup berisi `src/components/landing/Landing.tsx`.

- [ ] **Step 2: Ganti font di `layout.tsx`**

Pakai `Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" })` dan `Public_Sans({ subsets: ["latin"], variable: "--font-text", display: "swap" })`. Inter dan Playfair tetap ada karena dipakai halaman lain.

- [ ] **Step 3: Tulis blok `.lp.lp4`**

Isinya token (semua hex dari "Arah" sebagai `--ink --blue --link --mark --sub --rule`), `background:#fff`, `font:400 1.0625rem/1.6 var(--font-text)`, judul `h1,h2,h3` memakai `var(--font-display)` dengan weight 700 dan `letter-spacing:-.02em`, fokus `outline:3px solid var(--blue); outline-offset:3px`, `.b4` (min-height 48px, padding 0 22px, radius 10px, `border:2px solid var(--ink)`, bayangan keras, hover `translate(-1px,-1px)` dengan bayangan `5px 5px 0`, aktif `translate(2px,2px)` dengan bayangan `2px 2px 0`), dan `@media (prefers-reduced-motion: reduce)` yang mematikan `transition` dan `transform`.

- [ ] **Step 4: Verifikasi**

Run: `npm run lint`
Expected: lolos (tanpa output error). Halaman `/` boleh belum rapi karena masih memakai kelas `lp3`.

### Task 2: Halaman landing dan teksnya

**Files:**
- Modify: `src/components/landing/copy.ts` (tulis ulang `T.id` dan `T.en`, pertahankan `ITEMS`)
- Modify: `src/components/landing/Landing.tsx` (tulis ulang)
- Modify: `src/app/landing.css` (tambah gaya section ke blok `.lp.lp4`)

**Interfaces:**
- Consumes: kelas dari Task 1, `estimate()` dari `src/components/landing/estimate.ts` (tidak diubah).
- Produces: `Landing` memegang `const [goals, setGoals] = useState("")` dan `const [jump, setJump] = useState(0)`, lalu memanggil `<IntakeSteps L catalog goals={goals} setGoals={setGoals} jump={jump} />` (props baru, dipakai di Task 3).
- Produces: id anchor `#ide`, `#cara`, `#contoh`, `#karya`, `#mulai`, `#tanya`.

**Isi section (teks ID final):**

1. **Header:** logo 44px, menu "Cara kerja" (`#cara`), "Karya", "Tanya", pilihan ID/EN (logika `studio-lang` lama dipertahankan), tombol `.b4` "Mulai dari ide" (`#ide`).
2. **Kotak ide `#ide`:**
   - H1: **"Ceritain ide kamu, seberantakan apa pun."**
   - Paragraf: "Nggak usah pakai istilah teknis. Saya Rheva, yang ngerjain semua project di studio ini. Idenya saya baca sendiri, terus saya kirim proposal lengkap sama harganya sebelum ada yang mulai dikerjain."
   - Di bawahnya `.card4` dengan latar pola titik (`radial-gradient` titik 1px `--rule` tiap 20px. Ini pola, bukan gradien warna, jadi tidak melanggar aturan), berisi textarea berlabel "Ide kamu", `rows={5}`, `maxLength={3000}`, terikat ke `goals`, dengan placeholder "Misalnya: pendaftaran pasien di klinik saya masih pakai buku, sering dobel. Pengennya pasien bisa ambil antrean dari HP."
   - Baris "Contoh ide:" berisi 3 tombol kecil. Masing-masing mengisi `goals` **hanya kalau masih kosong**:
     - "Antrean klinik" → teks placeholder di atas.
     - "Data pegawai sekolah" → "Data guru dan pegawai masih di Excel, tiap mau bikin SK harus cari manual."
     - "Katalog + pesan lewat WA" → "Saya jualan kue, pengennya ada katalog online terus pesanan masuk ke WhatsApp."
   - Tombol `.b4.lg` "Lanjut ke detail" yang menjalankan `setJump(j => j + 1)` dan scroll ke `#mulai`. Kalau `goals.trim().length < 15`, tombol tetap aktif dan langkah 1 form yang menampilkan pesan error.
   - Di bawah tombol, teks `.muted`: "Dibalas paling lambat 1x24 jam lewat email. Nggak perlu bikin akun."
   - Kalau ada nomor WhatsApp: link "Atau ngobrol dulu lewat WhatsApp".
   - Kalau `!intake.open`: card diganti teks "Lagi nggak nerima project baru dulu." ditambah `intake.closedNote[L]`, dan tombol header mengarah ke `#karya`.
3. **`#cara`, "Dari coretan sampai jadi":** 4 `.card4` berjajar (wrap ke bawah di HP), masing-masing dengan label tahap, isi, dan catatan:
   1. "Ide kamu": isinya `<span class="hl">Pasien antre manual, sering salah catat. Pengen daftar dari HP.</span>`, catatan "Kamu, hari ini".
   2. "Saya tanya balik": "Ada berapa poli? Nomor antreannya mau nyambung ke layar di loket?", catatan "Rheva, paling lambat besok".
   3. "Proposal": "5 pekerjaan, total Rp 64.213.500, dibayar 3 kali", catatan "Belum bayar apa-apa". Ada tombol "Lihat proposalnya" yang membuka tab Proposal di bawah.
   4. "Dikerjain": "Tahap 3 dari 5: antrean online", catatan "Bayar tiap tahap selesai". Ada tombol "Lihat halamannya" yang membuka tab Halaman project.
   - Di bawah kartu ada komponen `Example` (isi dari `copy.ts` sekarang: `items`, `ms`, `pays`, `nA`, `nB`, angka `ITEMS`) dengan dua tab dan label "Contoh. Nama klinik, tanggal, dan angkanya karangan." Tab dikendalikan dari `Landing` (`exTab`, `setExTab`) supaya tombol kartu 3 dan 4 bisa memilih tab.
4. **`#karya`, "Yang udah saya bikin":** SIMPEG SMANSAL ("Sistem kepegawaian sekolah. Next.js, TypeScript, Firebase.") dan E-Arsip ("Arsip surat digital untuk instansi. React, Tailwind CSS, Vercel."), masing-masing di `.card4`. Gambar diambil dari `SHOTS` (kosong berarti tanpa gambar). Link "Lihat semua di iqbalabs.id".
5. **Kisaran biaya `#biaya`:** hanya kalau `site.priceShow`. Logika `tiers` dan `range()` lama dipakai, judulnya "Kisaran biaya".
6. **`#mulai`:** H2 "Detail idenya", paragraf "Empat langkah. Yang kamu isi langsung jadi draf di samping, lengkap sama perkiraan biayanya.", lalu `<IntakeSteps …/>` (Task 3).
7. **`#tanya`, "Yang sering ditanyain":** akordeon, semua tertutup di awal:
   - "Idenya masih setengah jadi, boleh?" → "Boleh banget. Tulis aja masalahnya, nanti saya bantu pecah jadi daftar pekerjaan."
   - "Berapa lama jadinya?" → "Tergantung besarnya. Perkiraan minggunya saya tulis di proposal, sebelum kamu setuju apa-apa."
   - "Kalau hasilnya nggak sesuai?" → "Yang beda dari proposal saya benerin. Kalau mau nambah fitur, saya bikinin proposal tambahan dulu."
   - "Kodenya ditulis AI?" → "Nggak. Kodenya saya tulis sendiri. AI cuma bantu urusan administrasi kayak nyusun draf proposal."
   - "Kodenya punya siapa?" → "Punya kamu, lengkap sama dokumentasinya."
   - "Ada biaya lain?" → "Domain dan hosting dibayar langsung ke penyedianya. Perawatan atau fitur baru ada proposalnya sendiri."
8. **Footer:** "© {tahun} Studio Iqbalabs" dan link iqbalabs.id.

Kunci `copy.ts` yang tidak dipakai lagi dihapus. `T` hanya memuat yang dirender `Landing` dan `Example`.

- [ ] **Step 1: Tulis `copy.ts`** dengan teks ID di atas dan terjemahan EN-nya.
- [ ] **Step 2: Tulis `Landing.tsx` dan `Example`** sesuai isi section, tanpa `framer-motion`.
- [ ] **Step 3: Tambah CSS section** ke `.lp.lp4`. Kartu tahap memakai grid `repeat(auto-fit,minmax(220px,1fr))`, satu kolom di 375px.
- [ ] **Step 4: Verifikasi tipe dan build**

Run: `npm run lint && npm run build`
Expected: keduanya lolos.

- [ ] **Step 5: Cek di browser** dengan script CDP `/private/tmp/claude-501/s/084338437282/scratchpad/cdp.mjs` di lebar 1280 dan 390 (ini script cek, bukan bagian project). Kalau scratchpad sudah terhapus, tulis ulang: Chrome headless dengan `--remote-debugging-port`, `Emulation.setDeviceMetricsOverride`, `Runtime.evaluate`, `Page.captureScreenshot`.

Yang harus benar:
- `document.querySelector('#ide textarea').maxLength === 3000`
- Klik "Antrean klinik" saat kosong mengisi textarea, dan klik lagi setelah diketik tidak menimpa.
- Klik "Lihat halamannya" membuat tab "Halaman project" `aria-selected="true"`.
- Tidak ada error di console.
- Review Focus 2: ubah sementara `intake.open` jadi `false` lewat prop di `page.tsx` (balikin setelah dicek). Kotak ide harus hilang, ada teks "Lagi nggak nerima project baru dulu.", dan tidak ada error.

### Task 3: Form 4 langkah dengan ide di depan

**Files:**
- Modify: `src/components/landing/IntakeSteps.tsx`
- Modify: `src/app/landing.css` (rename kelas form/draf dari blok lama ke `.lp.lp4`, gaya baru: input garis 2px, chip anggaran `.card4` kecil)

**Interfaces:**
- Consumes: `estimate`, `budgetFitEstimate`, `svcWeight`, `featWeight` dari `estimate.ts`, dan props dari Task 2.
- Produces: `export default function IntakeSteps(props: { L: "id" | "en"; catalog: Catalog; goals: string; setGoals: (s: string) => void; jump: number })`.
  - `goals` tidak lagi ada di state internal `v`, dan hidden input `goals` membaca props.
  - `useEffect` pada `jump` (abaikan nilai 0) memanggil `go(1)`, sehingga ide yang valid langsung ke langkah jenis dan ide yang kurang dari 15 karakter berhenti di langkah 1 dengan error.

**Langkah (teks ID final):**
1. **"Ide"**: H3 "Idenya apa?", textarea yang sama dengan kotak ide (`goals`, label "Ceritain masalah atau idenya"), "Siapa yang bakal pakai? (boleh kosong)", "Ada contoh atau sistem lama? (boleh kosong)". Error kalau kurang dari 15 karakter: "Ceritain sedikit lagi, satu-dua kalimat cukup."
2. **"Jenis dan fitur"**: H3 "Mau dibikin jadi apa?" berisi radio layanan dengan kisaran harga di kanan. Setelah dipilih muncul "Fiturnya apa aja?" (checkbox dengan "+ Rp a–b jt") dan "Fitur lain (boleh kosong)". Error: "Pilih salah satu dulu ya."
3. **"Waktu dan anggaran"**: H3 "Kapan dan kira-kira berapa?", "Kapan butuhnya? (boleh kosong)", chip anggaran dari `catalog.budgets` ditambah "Belum tahu". Chip yang overlap dengan perkiraan diberi tanda "masuk perkiraan". Teks kecocokan:
   - Di bawah: "Di bawah perkiraan. Santai, nanti saya usulin versi yang muat, atau dibagi jadi beberapa tahap."
   - Masuk: "Masuk perkiraan."
   - Di atas: "Di atas perkiraan. Harga tetap dihitung dari pekerjaannya."
4. **"Kontak"**: H3 "Proposalnya dikirim ke mana?", isian Nama, Email, Instansi atau usaha (boleh kosong), WhatsApp (boleh kosong), dan tombol "Kirim idenya". Error: "Nama sama email-nya diisi yang bener dulu."

**Draf di samping:** judul "Draf project", status "Belum dikirim" / "Udah dikirim, lagi dibaca". Baris-barisnya: "Ide" (teks `goals` dengan latar `.hl`, dipotong 160 karakter), "Jenis dan fitur" (rincian harga, total, minggu, termin), "Pengguna", "Contoh", "Waktu", "Anggaran" (plus teks kecocokan), "Dikirim ke". Isian kosong ditulis "belum diisi". Ada tombol "Ubah" di baris yang langkahnya sudah pernah dibuka. Catatan bawah: "Ini perkiraan kasar, belum termasuk domain dan hosting. Angka pastinya ada di proposal." Di HP (≤760px) draf jadi bar bawah yang menempel ("Perkiraan Rp a–b jt" / "Lihat draf" / "Tutup"), dengan perilaku `data-open` sama seperti sekarang.

**Setelah terkirim:** "Udah masuk, makasih {nama depan}." Lalu "Saya baca dulu, terus saya balas ke {email} paling lambat 1x24 jam. Link halaman project-nya juga ada di email itu.", tombol "Buka halaman project" (`/p/{token}`), dan link "Kirim ide lain" yang juga mengosongkan `goals` lewat `setGoals("")`.

- [ ] **Step 1: Ubah props dan state** sesuai Interfaces, dengan urutan langkah baru.
- [ ] **Step 2: Sesuaikan validasi `check(i)`:** `0` untuk goals, `1` untuk service, `3` untuk nama/email. `onSubmit` mencegah kirim dan loncat ke langkah pertama yang salah.
- [ ] **Step 3: CSS form dan draf** di `.lp.lp4`.
- [ ] **Step 4: Verifikasi tipe**

Run: `npm run lint`
Expected: lolos.

- [ ] **Step 5: Cek alur di browser** (script CDP dengan langkah klik seperti `steps-form.mjs` di scratchpad, disesuaikan urutan baru), di 1280 dan 390.

Yang harus benar:
- Ketik 20 karakter di `#ide textarea` lalu klik "Lanjut ke detail": langkah aktif jadi "2. Jenis dan fitur", dan textarea langkah 1 berisi teks yang sama.
- Ketik 5 karakter lalu klik "Lanjut ke detail": langkah 1 aktif dengan error "Ceritain sedikit lagi…".
- Pilih "Aplikasi web" dan "Panel admin": `.dr-total` = "Rp 23–43 jt".
- Pilih "Rp 15–30 juta": teks "Masuk perkiraan.". Pilih "Di bawah Rp 15 juta": teks "Di bawah perkiraan…".
- Email "budi@contoh" lalu "Kirim idenya": error muncul dan `form` masih ada (form tidak terkirim).
- `FormData` form berisi `goals` = teks ide dan `service=webapp`, `features=admin`.
- Review Focus 1: ketik ide, ganti ke EN lalu balik ke ID, teks masih ada di kotak ide dan langkah 1.
- Review Focus 3: isi ide 3000 karakter tanpa spasi. Panjang teks baris "Ide" di draf ≤ 161 karakter, dan `scrollWidth === clientWidth` di 390.

### Task 4: Pemeriksaan akhir dan anti-slop

**Files:**
- Tidak ada file baru. Perbaikan yang ditemukan dilakukan di file Task 1–3.

- [ ] **Step 1: Build akhir**

Run: `npm run lint && npm run build`
Expected: keduanya lolos.

- [ ] **Step 2: Screenshot penuh** di 1280, 768, dan 375 lewat script CDP, lalu baca gambarnya satu per satu.

- [ ] **Step 3: Review Focus 4 dan 5 di browser**
  - **375px, langkah 4:** `getBoundingClientRect()` tombol "Kirim idenya" tidak bertumpuk dengan `.dr` saat bar tertutup (scroll sampai tombol terlihat), dan `scrollWidth === clientWidth`.
  - **Reduced motion:** `Emulation.setEmulatedMedia({features:[{name:'prefers-reduced-motion',value:'reduce'}]})`, hover dan klik `.b4`, lalu `getComputedStyle(...).transform === 'none'`.
  - **Fokus:** `Input.dispatchKeyEvent` Tab dari textarea ide sampai fokus ada di "Lanjut ke detail", dan `outline-style` elemen yang fokus bukan `none`.

- [ ] **Step 4: Checklist anti-slop.** Baca semua teks yang tampil di ID dan EN, lalu cocokkan dengan "Aturan kalimat" di Global Constraints. Cek juga:
  - Tidak ada gradien warna atau bayangan blur (`grep -nE "blur|linear-gradient|rgba\(.*,\s*0?\.[0-9]+\)\s*\)" src/app/landing.css` di blok `.lp.lp4` tidak boleh ada yang dipakai untuk bayangan).
  - Tidak ada emoji.
  - Warna di blok `.lp.lp4` hanya token.

- [ ] **Step 5: Cek halaman client tidak berubah.** Pastikan `.lp.cp` dan blok `.lp` dasar di `landing.css` identik dengan backup:

Run (`B` = folder backup dari Task 1 Step 1): `diff <(sed -n '/^\.lp\.cp{/,/^}/p' src/app/landing.css) <(sed -n '/^\.lp\.cp{/,/^}/p' "$B/src/app/landing.css")`
Expected: tidak ada output. Ulangi untuk blok pertama `.lp{` (baris 2 sampai `}` penutupnya).
