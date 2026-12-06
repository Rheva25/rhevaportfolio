# Ruang rancang: Project Manager AI dan Unit Prompt Engineer

Tanggal: 6 Desember 2026
Status: rancangan, menunggu persetujuan Rheva

## 1. Maksud dan alasan

Rheva membangun aplikasi client dengan alat AI coding (Antigravity, VS Code, Claude Code, tergantung mood), lalu memeriksa semua kodenya sendiri dan memutuskan mana yang diperbaiki. Rheva tetap pemegang keputusan tertinggi di studio.

Saat review, tiga hal paling sering harus ia perbaiki:

1. **UI/UX**: hasil AI generik ("AI slop").
2. **Keamanan.**
3. **Logika Rheva sendiri** yang belum pernah tertulis, jadi baru ia masukkan sendiri ke kode waktu review.

Tujuan fitur ini: memindahkan kerja itu ke depan. Ide project dimatangkan lewat obrolan dengan AI, lalu sekelompok AI spesialis menyusun prompt pembuatan aplikasi yang sudah memuat arah desain, keamanan, dan logika Rheva. Dengan begitu hasil alat AI coding lebih benar sejak awal dan review Rheva lebih ringan. Kata Rheva: "2026 mau ke 2027, ada AI ngapain gua harus capek."

Alurnya:

```
Request client masuk
  → 1. Project Manager AI ⇄ Rheva: ngobrol sampai ide matang → rangkuman ide
  → 2. Rheva menerapkan rangkuman ke daftar pekerjaan → proposal → dikirim → disetujui
  → 3. Unit Prompt Engineer (beberapa spesialis) → AGENTS.md + CLAUDE.md + prompt per tahap
  → 4. Rheva mengeksekusi dengan alat AI coding, lalu review
```

## 2. Tujuan, bukan tujuan, dan yang harus dihindari

**Tujuan**
- Project Manager AI (PM) yang bisa diajak ngobrol bolak-balik per project. PM mengingat percakapan, membaca data project, dan aktif menanyakan logika yang masih ada di kepala Rheva.
- Rangkuman ide yang terus diperbarui PM, bisa diubah Rheva, dan bisa diterapkan ke daftar pekerjaan dengan satu tombol (keputusan Rheva: pilihan A).
- Unit Prompt Engineer berisi beberapa spesialis. Hasil tiap spesialis bisa dibaca, diubah, dan diulang satu per satu sebelum disusun jadi berkas final.
- Berkas keluaran yang netral alat: `AGENTS.md`, `CLAUDE.md` (berisi `@AGENTS.md`), dan satu prompt per tahap kerja.

**Bukan tujuan (untuk sekarang)**
- Menjalankan alat AI coding dari dashboard, atau menulis kode aplikasi client.
- Client melihat atau ikut mengobrol di ruang rancang.
- Streaming jawaban per kata (boleh menyusul).

**Yang harus dihindari** (kalau terjadi, fitur ini gagal walaupun "jalan")
- AI mengubah proposal, harga, atau mengirim apa pun ke client tanpa Rheva menekan tombol.
- Arah UI/UX yang generik. Kalau hasilnya tetap AI slop, fitur ini kehilangan alasan utamanya.
- Prompt yang mengarang fitur di luar proposal yang disetujui, atau melewatkan daftar "belum termasuk".
- Logika yang ditebak AI ditulis seolah keputusan Rheva. Yang belum jelas harus muncul sebagai pertanyaan, bukan asumsi diam-diam.

## 3. Batasan

- Stack bawaan Rheva (sudah tercatat di `src/lib/ai.ts`): Next.js, TypeScript, React, Tailwind CSS, MySQL, Vercel. **Database tidak selalu MySQL; kadang Rheva memakai Firebase.** Jadi stack ditetapkan per project (lihat 6.1, bagian "Stack" di rangkuman), dan semua spesialis mengikuti stack project itu, bukan bawaan.
- Hosting di Vercel: satu permintaan server maksimal 300 detik (`maxDuration`). Satu panggilan AI per aksi; rangkaian spesialis dijalankan berurutan dari browser, bukan satu aksi panjang.
- Penyimpanan lewat antarmuka `Store` yang sudah ada (MySQL lewat jembatan PHP, Firestore, file lokal). Semua data ruang rancang ikut di objek project.
- Penyedia AI lewat `src/lib/llm.ts` (Claude atau Gemini). Kerja unit ini berat; model murah akan terasa lemah, jadi model unit ini harus bisa diatur terpisah.
- Semua AI hanya menyusun saran dan draf (prinsip yang sama dengan tujuh AI pembantu sekarang).
- Data ruang rancang tidak boleh ikut ke halaman client (`toPublic`), ke email, atau ke ekspor yang dilihat client.

## 4. Pendekatan yang dipertimbangkan

1. **Ruang rancang di dalam dashboard** (dipilih Rheva). Halaman per project berisi chat PM, rangkuman ide, dan unit spesialis. Semua tersimpan di project, bisa diubah dan diulang, dan ikut pola Staf AI. Paling banyak kerjanya, dan biaya API per pemakaian.
2. **Satu karyawan, bukan sub-unit.** Lebih murah dan cepat dibangun, tapi dangkal tepat di tiga area yang paling sering Rheva perbaiki, dan jawaban sepanjang itu rawan terpotong.
3. **Ekspor "mega prompt" ke Claude.ai/Claude Code.** Paling murah (langganan Rheva sendiri), tapi keputusan tidak kembali ke project dan pilihan A ("Pakai ke daftar pekerjaan") tidak bisa jalan.

Dipilih nomor 1 karena hanya itu yang sejalan dengan pilihan A dan benar-benar menjaga tiga area kritis.

## 5. Keputusan Rheva

- Database project bisa MySQL atau Firebase, tergantung project. Spesialis harus mengikuti stack per project.
- Alat AI coding: Antigravity, VS Code, Claude Code, berganti-ganti. Keluaran harus netral alat.
- PM adalah teman ngobrol ("tektokan sampai ketemu idenya"), berbeda dari Konsultan (saran krusial sekali jalan) dan Pembuat proposal (draf teks).
- Rangkuman PM diterapkan ke proposal lewat tombol, Rheva yang menerapkan (pilihan A).
- Dibangun di dalam dashboard (pendekatan 1).
- Item FAQ landing **"Kodenya ditulis AI?"** dihapus (versi ID dan EN), tanpa pengganti.

## 6. Rancangan

### 6.1 Project Manager AI (kode PM)

**Di mana:** halaman baru `/dashboard/p/[id]/rancang`, kolom kiri. Tautan "Ruang rancang" dari halaman project (dekat judul atau di kartu yang relevan). Bisa dipakai sejak request masuk sampai project selesai; paling berguna sebelum proposal.

**Konteks yang dibaca PM tiap giliran:** kebutuhan client (`brief`), pertanyaan dan jawaban client, analisis awal dan saran Konsultan kalau ada, daftar pekerjaan sekarang, proposal yang sudah dikirim atau disetujui kalau ada, rangkuman ide terakhir, dan percakapan terbaru.

**Perilaku**
- Bertanya satu-dua hal per giliran, konkret, dalam bahasa Indonesia santai seperti Rheva (orang kedua "kamu"/"lu" mengikuti gaya Rheva di obrolan).
- Aktif mengejar logika: peran pengguna, alur utama, aturan bisnis, kasus pinggir ("kalau guru pindah sekolah, datanya dihapus atau diarsip?").
- Menyarankan pembagian wajib vs nanti, dan tahap kerja yang masuk akal.
- Tidak menulis harga rupiah. Jam per pekerjaan boleh diperkirakan sebagai usulan.

**Bentuk jawaban tiap giliran** (terstruktur):
- `reply`: teks balasan untuk Rheva.
- `brief`: rangkuman ide terbaru, lengkap (bukan selisih), dengan bagian:
  - **stack project**: framework, database (**MySQL** atau **Firebase/Firestore**), autentikasi (misalnya login sendiri atau Firebase Auth), hosting, penyimpanan berkas. Awalnya diisi stack bawaan Rheva. PM menanyakannya lebih awal kalau kebutuhannya bisa mengarah ke pilihan lain (misalnya butuh data realtime atau aplikasi HP), dan Rheva bisa mengubahnya langsung di rangkuman.
  - tujuan aplikasi dan masalah yang diselesaikan
  - pengguna dan peran
  - fitur wajib dan fitur nanti
  - alur utama
  - aturan/logika yang sudah disepakati
  - pertanyaan yang masih terbuka
  - usulan tahap kerja
  - usulan daftar pekerjaan (judul, detail, jam, tahap)
  - yang belum termasuk

**Panjang percakapan:** yang dikirim ke AI cukup rangkuman terakhir ditambah sekitar 20 pesan terakhir. Pesan lama tetap tersimpan dan tampil, tapi diwakili rangkuman. Batas tepatnya diserahkan ke builder.

**Rangkuman ide** tampil di kolom kanan atas dan bisa diubah Rheva langsung. Ubahan Rheva menang: giliran PM berikutnya membaca versi yang sudah diubah.

### 6.2 Tombol "Pakai ke daftar pekerjaan"

- Mengisi editor harga dari usulan daftar pekerjaan, tahap kerja, dan "belum termasuk" di rangkuman.
- Sebelum diterapkan, Rheva memilih **ganti semua** atau **tambahkan ke yang ada**, dan melihat ringkasan perubahannya.
- Jam yang masuk ditandai sebagai usulan AI (pakai `aiHours` yang sudah ada) supaya bisa dibandingkan. Tarif, cadangan risiko, dan termin tidak disentuh.
- Hanya bisa sebelum proposal disetujui. Setelah disetujui, perubahan lewat alur "permintaan perubahan" yang sudah ada.
- Tercatat di aktivitas.

### 6.3 Unit Prompt Engineer

Berisi lima anggota. Komposisi ini **usulan Claude** dan boleh diubah Rheva. Semuanya membaca rangkuman ide, jawaban Rheva atas pertanyaan logika, dan proposal (yang disetujui kalau ada, kalau belum, daftar pekerjaan sekarang dengan tanda "belum disetujui").

| Kode | Nama | Tugas | Membaca juga |
|---|---|---|---|
| LG | Analis logika & alur | Peran dan hak akses, alur per fitur, aturan bisnis, kasus pinggir, kriteria selesai per pekerjaan. Menulis **pertanyaan untuk Rheva** untuk hal yang tidak bisa disimpulkan. | – |
| DB | Perancang database | Mengikuti database di stack project. **MySQL**: tabel, kolom, tipe, relasi, indeks, batasan, data awal, urutan migrasi. **Firebase/Firestore**: struktur koleksi dan dokumen, subkoleksi, denormalisasi yang disengaja dan cara menjaga datanya tetap sinkron, indeks komposit yang dibutuhkan query, batas ukuran dokumen, data awal. Diturunkan dari hasil LG. | LG |
| UX | Perancang UI/UX | Arah desain khusus client ini (pengguna, karakter instansi, bahasa), daftar halaman dan tata letak per halaman, komponen, keadaan kosong/memuat/galat, aksesibilitas, tampilan HP, dan larangan pola generik AI. | LG |
| KM | Penjaga keamanan | Ancaman yang relevan untuk aplikasi ini, matriks peran × aksi, validasi input, unggah berkas, data pribadi (UU PDP: NIK, data siswa/pegawai), log aktivitas, batas percobaan login, rahasia di env, dan daftar periksa keamanan per tahap. Kalau stack-nya Firebase: **Firestore Security Rules** dan Storage Rules lengkap per koleksi sesuai matriks peran, custom claims untuk peran, App Check, dan larangan logika keamanan yang hanya dijaga di sisi browser. | LG, DB |
| PE | Penyusun akhir (prompt engineer) | Menyusun berkas final dari semua hasil di atas (lihat 6.4). Tidak menambah fitur. | semua |

**Pertanyaan logika:** pertanyaan dari LG tampil di kartu LG dengan kolom jawaban. Jawaban Rheva disimpan dan dibaca DB, UX, KM, PE, serta PM di giliran berikutnya. Yang belum dijawab tetap masuk ke berkas final sebagai "belum diputuskan", bukan ditebak.

**Menjalankan:**
- Tombol "Jalankan semua" menjalankan berurutan LG → DB → UX → KM → PE, satu aksi server per anggota, dengan status per kartu (menunggu, sedang kerja, selesai, gagal).
- Tiap kartu punya tombol ulang sendiri. Kalau satu anggota diulang, anggota yang membaca hasilnya ditandai "perlu diulang" (tidak otomatis jalan).
- Hasil tiap anggota disimpan dalam bentuk terstruktur dan sebagai teks markdown yang bisa diubah Rheva. Anggota berikutnya dan PE memakai versi yang sudah diubah Rheva.

**Kapan bisa dipakai:** setelah rangkuman ide ada. Kalau proposal belum disetujui, tampil peringatan bahwa hasilnya draf dan bisa berubah.

### 6.4 Berkas keluaran

Netral alat, markdown biasa:

- `AGENTS.md`: berkas panduan utama untuk alat AI coding. Isinya:
  - konteks project dan client
  - stack project (termasuk MySQL atau Firebase)
  - aturan bisnis dan logika (termasuk "belum diputuskan")
  - skema database
  - arah UI/UX dan larangan pola generik
  - aturan keamanan
  - batas pekerjaan: daftar pekerjaan yang disetujui dan daftar "belum termasuk", dengan larangan tegas menambah fitur di luar daftar
  - konvensi kode
  - cara Rheva me-review (alat AI diminta berhenti dan bertanya kalau ragu, bukan menebak)

  Ditulis supaya juga bisa langsung ditempel ke chat kalau alatnya tidak membaca berkas ini otomatis.
- `CLAUDE.md`: satu baris `@AGENTS.md`.
- Kalau stack-nya Firebase: `firestore.rules` (dan `storage.rules` kalau ada unggah berkas) sebagai draf dari KM, untuk Rheva periksa sebelum dipasang.
- `tahap-1.md`, `tahap-2.md`, …, satu per tahap kerja proposal. Isinya:
  - tujuan tahap
  - pekerjaan yang masuk tahap ini
  - kriteria selesai
  - bagian skema, halaman, dan aturan keamanan yang relevan
  - yang **tidak** boleh dikerjakan di tahap ini
  - daftar periksa review untuk Rheva

Di halaman: pratinjau tiap berkas, tombol salin per berkas, unduh per berkas, dan satu tombol unduh semua sekaligus. Cara unduh sekaligus diserahkan ke builder, tanpa dependensi berat.

Setiap penyusunan ulang menyimpan versi sebelumnya (cukup beberapa versi terakhir) supaya Rheva bisa membandingkan.

### 6.5 Staf AI dan pengaturan

- Halaman Staf AI mendapat kelompok baru **"Ruang rancang"** berisi PM dan lima anggota unit, dengan pola yang sama: tombol nyala/mati, instruksi bawaan yang terlihat, instruksi tambahan dari Rheva, dan hitungan kerja 30 hari.
- Teks yang menyebut "tujuh AI" disesuaikan.
- Model AI untuk ruang rancang bisa diatur terpisah lewat environment variable. Contoh nama: `AI_PROVIDER_RANCANG`, `ANTHROPIC_MODEL_RANCANG`, `GEMINI_MODEL_RANCANG`. Kalau kosong, ikut pengaturan global. Model yang dipakai tampil di Staf AI dan di ruang rancang.
- Instruksi dasar semua AI (`BASE` di `src/lib/agents.ts` dan teks sejenis di `src/lib/ai.ts`) diubah dari "Rheva menulis semua kode secara manual" menjadi gambaran yang benar: Rheva merancang, membangun dengan bantuan alat AI coding, dan memeriksa semua kode sendiri.

### 6.6 Data

Tambahan opsional di `Project`, misalnya `design?: { … }`. Nama dan bentuk detail diserahkan ke builder. Isinya:
- pesan chat PM (peran, teks, waktu)
- rangkuman ide terakhir dan kapan terakhir diubah, oleh PM atau Rheva
- jawaban Rheva atas pertanyaan logika
- hasil tiap anggota unit (terstruktur dan markdown versi Rheva, waktu, model, tanda "perlu diulang")
- berkas final dan beberapa versi sebelumnya

`toPublic` dan semua yang dilihat client tidak boleh menyertakan data ini. Menghapus project (Pengaturan > Hapus data) ikut menghapusnya karena tersimpan di objek project.

### 6.7 Perubahan lain

- Hapus item FAQ "Kodenya ditulis AI?" di `src/components/landing/copy.ts` (ID dan EN).
- Setiap kerja PM dan anggota unit dicatat di aktivitas seperti AI pembantu lain (`logAgent`). Kerja ruang rancang tidak menahan apa pun untuk client.

## 7. Keputusan Claude (boleh dikoreksi Rheva)

- **Komposisi unit**: lima anggota (LG, DB, UX, KM, PE) seperti tabel 6.3.
- **Bahasa berkas keluaran**: bahasa Indonesia, karena Rheva yang membaca dan me-review, dan alat AI coding membacanya dengan baik. Teks tampilan aplikasi client (label, pesan) mengikuti bahasa client (`brief.lang`).
- **Pertanyaan logika yang belum dijawab** tidak menghentikan "Jalankan semua". Anggota tetap jalan, dan hal itu masuk berkas final sebagai "belum diputuskan" dengan pertanyaannya.
- **Anggota yang dimatikan di Staf AI** dilewati. PE menulis di berkas final bagian mana yang tidak dirancang.
- **Aktivitas**: obrolan PM tidak dicatat per pesan. Yang dicatat: rangkuman diterapkan ke daftar pekerjaan, dan tiap kali anggota unit atau PE selesai bekerja.
- **Hanya Rheva** (dashboard) yang bisa membuka ruang rancang.

## 8. Diserahkan ke builder

- Tata letak persis halaman ruang rancang dan tampilan di HP, mengikuti gaya "catatan" (lihat memori arah desain dan `dash.css`).
- Skema Zod tiap anggota, batas panjang jawaban, dan jumlah pesan chat yang dikirim ke AI.
- Nama field data, cara menyimpan versi berkas, dan cara unduh sekaligus.
- Teks instruksi bawaan tiap anggota, mengikuti aturan bahasa studio (kalimat konkret, tanpa slogan) dan isi bagian 6.
- Penanganan galat dan jawaban terpotong (pola `errorText` yang sudah ada).
