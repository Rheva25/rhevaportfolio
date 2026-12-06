# Checklist go-live studio.iqbalabs.id

Urutan dari atas ke bawah. Kunci dan password diisi sendiri, jangan dikirim lewat chat. Detail tiap bagian ada di README.

## 1. Coba di laptop dulu

- [ ] `npm install` lalu `npm run dev`, buka http://localhost:3000
- [ ] Isi form di landing page sebagai client (pakai email sendiri), pilih kisaran anggaran
- [ ] Buka http://localhost:3000/dashboard, cek request-nya, coba editor harga
- [ ] Kalau mau lihat dashboard ramai: Pengaturan > Isi data contoh (hapus lagi setelah selesai)

## 2. Repository

- [ ] Buat repository GitHub **privat** baru, misalnya `studio-iqbalabs`
- [ ] Di folder ini: `git init`, `git add .`, `git commit -m "Studio pertama"`, lalu push
- [ ] File ikon dan `Iqbalabs.id Logo Brand Mark.png` di root ikut ter-commit. Kalau tidak mau, pindahkan ke folder lain dulu

## 3. Database MySQL di hosting

Vercel tidak bisa tersambung langsung ke MySQL di hosting, jadi ada satu file PHP sebagai jembatan. Aplikasi memakai Drizzle ORM dan membuat tabelnya sendiri.

- [ ] Di cPanel > MySQL Databases: buat database, buat user, tambahkan user ke database dengan All Privileges. Catat nama database, user, dan passwordnya
- [ ] Buka `php/studio-db-config.php`, isi `name`, `user`, `pass`. Isi `api_key` dengan teks acak panjang (`openssl rand -hex 32`)
- [ ] Upload **dua file** di folder `php/`, yaitu `studio-db.php` dan `studio-db-config.php`, ke satu folder di hosting. Misalnya `public_html/studio-api/`
- [ ] Cek di browser: buka alamat `studio-db.php` tadi. Balasan `{"error":"Gunakan POST."}` artinya file sudah jalan
- [ ] Di Vercel isi `DB_API_URL` (alamat lengkap file itu) dan `DB_API_KEY` (sama persis dengan `api_key`)
- [ ] `schema.sql` tidak wajib diimpor. Tabel `studio_*` dibuat otomatis saat pertama kali dibuka

Login dashboard, pilih salah satu:

- [ ] **Password** (paling cepat): isi `FOUNDER_PASSWORD` dan `SESSION_SECRET` (hasil `openssl rand -base64 32`)
- [ ] **Google** (butuh project Firebase, boleh dilewati): Authentication > Sign-in method > Google aktif. Authorized domains tambah `studio.iqbalabs.id`. Project settings > Your apps > Web app, salin ke `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`. Isi `FOUNDER_EMAIL` dengan email Google kamu

## 4. AI (Gemini atau Claude)

- [ ] Gemini (jatah gratis): aistudio.google.com > Get API key, isi `GEMINI_API_KEY`. Model bawaan `gemini-3.5-flash-lite`. Kalau Staf AI menampilkan "model tidak ditemukan", isi `GEMINI_MODEL` dengan nama model yang ada di AI Studio
- [ ] Atau Claude (berbayar): console.anthropic.com > API Keys, isi `ANTHROPIC_API_KEY`, lalu atur batas pemakaian bulanan di Billing
- [ ] Kalau dua-duanya diisi dan mau pakai Gemini, isi `AI_PROVIDER=gemini`
- [ ] Di versi gratis, Google boleh memakai data yang dikirim untuk melatih model. Pertimbangkan untuk client instansi

## 5. Email (Resend)

- [ ] resend.com > Domains > tambah `iqbalabs.id`
- [ ] Tambahkan record DNS yang ditunjukkan Resend (record baru untuk pengiriman email, record situs utama tidak diubah), tunggu sampai Verified
- [ ] API Keys > buat key, isi `RESEND_API_KEY`
- [ ] `EMAIL_FROM`, misalnya `Rheva dari Iqbalabs <studio@iqbalabs.id>`
- [ ] `EMAIL_REPLY_TO`: email yang kamu baca setiap hari

## 6. Vercel

- [ ] vercel.com > Add New Project > import repository tadi
- [ ] Environment Variables: isi semua dari langkah 3 sampai 5, ditambah `APP_URL=https://studio.iqbalabs.id`
- [ ] Deploy
- [ ] Settings > Domains > tambah `studio.iqbalabs.id`
- [ ] Di pengelola DNS tambahkan **satu** record: `CNAME studio` ke alamat yang ditunjukkan Vercel. Record `iqbalabs.id` dan `www` jangan disentuh

## 7. Isi pengaturan di dashboard

- [ ] Masuk ke https://studio.iqbalabs.id/masuk
- [ ] Pengaturan: rekening bank (bank, nomor, atas nama), email notifikasi, tarif per jam, target bulanan
- [ ] Staf AI: cek tiga sambungan sudah "Tersambung" dan database "MySQL"

## 8. Uji sekali di production

- [ ] Isi form sebagai client dengan email kedua milikmu
- [ ] Cek email konfirmasi masuk, buka link pelacakannya
- [ ] Di dashboard: cek analisis AI, kirim proposal ke email kedua tadi, setujui dari halaman client
- [ ] Setelah selesai, tutup request uji dengan "Tidak diambil" (matikan centang email)

## 9. Teks landing yang masih perlu kamu pastikan

- [ ] Janji balasan dalam 24 jam
- [ ] Pembayaran lewat transfer bank
- [ ] Aturan permintaan perubahan
- [ ] Deskripsi karya dan produk di bagian Karya

Semua teks ada di `src/components/landing/copy.ts` (ID dan EN).
