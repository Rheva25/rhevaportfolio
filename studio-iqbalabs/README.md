# Studio Iqbalabs

Aplikasi di **studio.iqbalabs.id**: jembatan antara Rheva dan client, dari kebutuhan masuk sampai project selesai.

> AI menganalisis, mesin harga menghitung, Rheva yang memutuskan.

`iqbalabs.id` (domain utama) tidak disentuh sama sekali. Aplikasi ini berdiri sendiri dan hanya dipasang di subdomain `studio`.

## Isi aplikasi

| Alamat | Untuk siapa | Isi |
|---|---|---|
| `/` | Calon client | Landing page (ID/EN) dengan form kebutuhan yang langsung masuk ke dashboard |
| `/p/[token]` | Client | Halaman project lewat link unik, tanpa akun: status, proposal, setuju atau minta revisi, jawab pertanyaan, tahap kerja, pembayaran, permintaan perubahan |
| `/masuk` | Rheva | Login dashboard |
| `/dashboard` | Rheva | Dashboard kerja: keputusan yang menunggu, papan kerja, agenda, jam minggu ini, aktivitas |
| `/dashboard/p/[id]` | Rheva | Detail satu request atau project: analisis AI, editor harga dan proposal, tahap kerja, tagihan, jam kerja, perubahan, kabar |
| `/dashboard/analitik` | Rheva | Uang masuk per bulan, beban kerja 8 minggu, antrean, funnel, nilai per jenis |
| `/dashboard/request`, `/project`, `/keuangan`, `/client` | Rheva | Daftar lengkap dengan filter |
| `/dashboard/staf-ai` | Rheva | Apa yang boleh dikerjakan AI sendiri, status sambungan, log, kotak keluar email |
| `/dashboard/pengaturan` | Rheva | Tarif, cadangan risiko, PPN, skema termin, kapasitas, target, rekening |

## Alur 8 langkah

1. Client mengisi kebutuhan di landing page dan langsung dapat link pelacakan (juga dikirim lewat email).
2. AI membaca kebutuhan, memecahnya jadi pekerjaan dan jam, mencatat risiko dan pertanyaan. Mesin harga menghitung: jam × tarif × (1 + cadangan risiko) + penyesuaian + PPN.
3. Rheva cek di dashboard: ubah jam, tahap, termin, atau tanya client dulu, atau tolak.
4. Rheva kirim proposal. Client menerima email dengan link.
5. Client setuju (mengetik nama) atau minta revisi di halaman project.
6. Rheva mulai project dan mengerjakan kodenya sendiri. Jam kerja dicatat per tahap.
7. Pembayaran per termin sesuai skema. Client menekan "Saya sudah transfer", Rheva cek mutasi lalu mencatatnya. **Aplikasi tidak pernah memindahkan uang.**
8. Tiap tahap selesai, AI menulis draf kabar, Rheva yang memutuskan dikirim atau tidak. Permintaan perubahan dihitung AI, harganya dicek Rheva, lalu disetujui client.

Yang boleh dikerjakan AI sendiri bisa diatur di halaman Staf AI. Harga, proposal, tagihan, dan pembayaran selalu menunggu Rheva.

## Menjalankan di laptop

Butuh Node.js 20 atau lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Tanpa pengaturan apa pun aplikasi berjalan dalam **mode lokal**:

- Data disimpan di `.data/studio.json` (tidak ikut git).
- Dashboard terbuka tanpa password, hanya saat `npm run dev`.
- Email tidak benar-benar dikirim, isinya bisa dibaca di Staf AI > Kotak keluar.
- Tanpa `ANTHROPIC_API_KEY`, analisis memakai contoh dari kata kunci (ditandai "contoh, tanpa AI").

Untuk mencoba dashboard yang ramai, buka Pengaturan > Data contoh > **Isi data contoh**. Sembilan project fiktif akan muncul dengan tanda "contoh", dan bisa dihapus sekaligus.

Untuk menyalakan AI dan email, salin `.env.example` menjadi `.env.local` lalu isi kuncinya.

```bash
cp .env.example .env.local
```

Perintah lain: `npm run lint` (cek TypeScript), `npm run build`, `npm start`.

## Memasang di Vercel (studio.iqbalabs.id)

1. Push folder ini ke repository GitHub baru, lalu import di Vercel sebagai project baru.
2. Isi Environment Variables di Vercel (lihat bagian di bawah). Di Vercel, **database MySQL wajib** (`DB_API_URL` dan `DB_API_KEY`), karena file lokal di sana tidak permanen.
3. Di Vercel > Settings > Domains, tambahkan `studio.iqbalabs.id`.
4. Di pengelola DNS, tambahkan **satu record baru saja**: `CNAME studio → cname.vercel-dns.com` (atau yang ditunjukkan Vercel). Record untuk `iqbalabs.id` dan `www` jangan diubah.
5. Isi `APP_URL=https://studio.iqbalabs.id` supaya link di email benar.

Route yang memanggil AI memakai `maxDuration = 300`, jadi analisis panjang tidak terpotong di Vercel.

## Pengaturan

### Login

Pilih salah satu:

- **Password**: isi `FOUNDER_PASSWORD` dan `SESSION_SECRET` (string acak, contoh `openssl rand -base64 32`).
- **Google lewat Firebase**: isi `FOUNDER_EMAIL`, konfigurasi Firebase server, dan tiga variabel `NEXT_PUBLIC_FIREBASE_*`. Aktifkan Google di Firebase Console > Authentication > Sign-in method, lalu tambahkan `studio.iqbalabs.id` di Authorized domains. Hanya `FOUNDER_EMAIL` yang bisa masuk.

Di production tanpa salah satu di atas, dashboard terkunci.

### Database (MySQL + Drizzle ORM)

Data disimpan di MySQL lewat Drizzle ORM (`src/lib/store/schema.ts`, `mysql.ts`). Tabelnya `studio_projects`, `studio_activity`, `studio_outbox`, `studio_settings`, `studio_numbers`, dibuat otomatis saat pertama kali tersambung. Setiap baris menyimpan objek lengkapnya sebagai JSON di kolom `data`, plus beberapa kolom untuk urutan dan pencarian.

Ada dua cara tersambung, dipilih dari variabel lingkungan (urutan: MySQL, lalu Firestore lama, lalu file lokal):

1. **Lewat jembatan PHP** (untuk Vercel + hosting biasa): upload `php/studio-db.php` dan `php/studio-db-config.php` ke hosting, isi `DB_API_URL` dan `DB_API_KEY`. Langkahnya ada di `GO-LIVE.md` bagian 3. File PHP hanya menjalankan SELECT, INSERT, UPDATE, DELETE, dan CREATE TABLE IF NOT EXISTS ke tabel `studio_*`, dan menolak permintaan tanpa kunci yang cocok.
2. **Langsung**: isi `DATABASE_URL=mysql://user:pass@host:3306/nama` kalau server MySQL mengizinkan sambungan dari luar. `npx drizzle-kit push` bisa dipakai kalau mau membuat tabel manual.

Firebase sekarang hanya dipakai kalau mau login Google di `/masuk`; boleh dilewati dan pakai `FOUNDER_PASSWORD`.

### Email (Resend)

Daftar di resend.com, verifikasi domain pengirim (misalnya `iqbalabs.id`, cukup menambah record DNS yang diminta Resend, record lain tidak berubah), lalu isi `RESEND_API_KEY`, `EMAIL_FROM`, dan `EMAIL_REPLY_TO`. Email yang gagal terkirim tercatat di kotak keluar dengan status "gagal".

### AI (Gemini atau Claude)

Isi `GEMINI_API_KEY` (ada jatah gratis; model bawaan `gemini-3.5-flash-lite`, ganti lewat `GEMINI_MODEL`) atau `ANTHROPIC_API_KEY`. Kalau dua-duanya ada, `AI_PROVIDER=gemini` atau `anthropic` yang menentukan. Semua panggilan lewat `src/lib/llm.ts`. AI dipakai untuk: analisis kebutuhan, estimasi permintaan perubahan, dan draf kabar per tahap. AI tidak pernah menentukan harga; harga selalu dihitung `src/lib/pricing.ts` dari jam × tarif di Pengaturan.

## Struktur kode

```
src/
  app/
    page.tsx                landing page
    p/[token]/page.tsx      halaman client
    masuk/page.tsx          login
    dashboard/...           semua halaman dashboard
    actions/client.ts       aksi dari client (form, setuju, revisi, transfer, perubahan)
    actions/founder.ts      aksi dari dashboard (semua cek login dulu)
    landing.css, dash.css   gaya, masing-masing dibatasi di .lp dan .ds
  components/
    landing/                landing page dan teks ID/EN (copy.ts)
    client/ClientView.tsx   halaman client
    dash/                   komponen dashboard (editor harga, panel project, grafik)
  lib/
    ops.ts                  semua perubahan data dan aturan alur
    pricing.ts              mesin harga dan termin
    ai.ts                   analisis AI dan cadangan tanpa API key
    mail.ts, email.ts       isi email dan pengiriman lewat Resend
    flow.ts, analytics.ts   status, keputusan yang menunggu, angka dashboard
    public.ts               data yang boleh dilihat client (tanpa jam, tarif, catatan AI)
    store/                  penyimpanan: MySQL (Drizzle), Firestore lama, atau file lokal
    sample.ts               data contoh
```

Aturan penting di kode:

- Client tidak pernah melihat jam kerja, tarif per jam, cadangan risiko, atau catatan AI. Semua lewat `toPublic()` di `src/lib/public.ts`.
- Semua tanggal ditampilkan dalam WIB.
- Nomor project berformat `IQ-TAHUN-NNN`.
