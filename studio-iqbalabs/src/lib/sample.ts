import "server-only";
// Data contoh untuk mencoba dashboard. Semua nama dan angka fiktif.
// Setiap project ditandai `sample: true` sehingga bisa dihapus sekaligus.
import type { Analysis, Milestone, Payment, Project, Settings, Stage } from "./types";
import { getStore } from "./store";
import { rid } from "./ids";
import { snapshot } from "./pricing";
import { pricingFromAnalysis } from "./ops";

const DAY = 86400000;
const ago = (d: number, h = 0) => new Date(Date.now() - d * DAY - h * 3600000).toISOString();

interface Spec {
  org: string;
  name: string;
  email: string;
  title: string;
  what: string;
  category: Analysis["category"];
  milestones: string[];
  items: [string, string, number, number][];
  questions?: string[];
  outOfScope?: string[];
  risks?: Analysis["risks"];
  stage: Stage;
  budget?: string;
  createdDaysAgo: number;
  sentDaysAgo?: number;
  approvedDaysAgo?: number;
  msDone?: number; // jumlah tahap selesai
  paid?: number[]; // hari lalu untuk tiap termin yang sudah lunas
  invoiced?: { i: number; daysAgo: number; marked?: boolean };
  logged?: number; // total jam tercatat
  finishedDaysAgo?: number;
}

function build(spec: Spec, s: Settings, n: number): Project {
  const createdAt = ago(spec.createdDaysAgo, 3);
  const a: Analysis = {
    source: "ai",
    model: "contoh",
    at: ago(spec.createdDaysAgo, 2.8),
    summary: spec.what,
    category: spec.category,
    milestones: spec.milestones,
    items: spec.items.map(([title, detail, hours, milestone]) => ({ title, detail, hours, milestone })),
    risks: spec.risks ?? [{ text: "Belum jelas apakah data lama perlu dipindahkan.", level: "sedang" }],
    questions: spec.questions ?? [],
    outOfScope: spec.outOfScope ?? ["Biaya domain dan hosting, dibayar langsung ke penyedianya", "Penulisan konten dan foto"],
    noteForRheva: "Data contoh.",
    clarity: spec.questions?.length ? "perlu_tanya" : "jelas",
  };
  const pricing = pricingFromAnalysis(a, s);
  const p: Project = {
    id: rid(10),
    token: `${spec.org.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${rid(4)}`,
    number: `IQ-${new Date(createdAt).getFullYear()}-${String(n).padStart(3, "0")}`,
    createdAt,
    updatedAt: createdAt,
    stage: spec.stage,
    client: { name: spec.name, email: spec.email, org: spec.org },
    brief: { what: spec.what, lang: "id", budget: spec.budget },
    title: spec.title,
    analysis: a,
    pricing,
    questions: [],
    milestones: [],
    payments: [],
    changes: [],
    updates: [],
    hours: [],
    sample: true,
  };
  if (spec.stage === "tanya") {
    p.questions = (spec.questions ?? []).map((text) => ({ id: rid(6), text, askedAt: ago(1, 4) }));
  }
  if (spec.sentDaysAgo != null) {
    const plan = s.plans.find((x) => x.id === pricing.planId) ?? s.plans[0];
    const sentAt = ago(spec.sentDaysAgo);
    p.proposal = snapshot(pricing, plan, {
      version: 1,
      number: p.number,
      sentAt,
      validUntil: new Date(new Date(sentAt).getTime() + s.proposalValidDays * DAY).toISOString(),
      title: p.title,
    });
  }
  if (spec.approvedDaysAgo != null && p.proposal) {
    p.approval = { at: ago(spec.approvedDaysAgo), name: spec.name };
    p.milestones = pricing.milestones.map(
      (m, i): Milestone => ({ id: m.id, title: m.title, status: "belum", estHours: pricing.items.filter((it) => it.milestone === i).reduce((x, it) => x + it.hours, 0) }),
    );
    p.payments = p.proposal.terms.map((t): Payment => ({ id: rid(6), label: t.label, pct: t.pct, amount: t.amount, trigger: t.trigger, status: "belum" }));
    if (spec.stage === "berjalan" || spec.stage === "selesai") {
      p.startedAt = ago(spec.approvedDaysAgo - 1);
      const done = spec.stage === "selesai" ? p.milestones.length : spec.msDone ?? 0;
      const span = Math.max(1, spec.approvedDaysAgo - (spec.finishedDaysAgo ?? 0));
      p.milestones.forEach((m, i) => {
        if (i < done) {
          m.status = "selesai";
          m.startedAt = ago(spec.approvedDaysAgo! - 1 - (span / p.milestones.length) * i);
          m.doneAt = ago(spec.approvedDaysAgo! - 1 - (span / p.milestones.length) * (i + 1));
          p.updates.unshift({ id: rid(6), at: m.doneAt, milestoneId: m.id, text: `${m.title} sudah selesai dan bisa dicek di alamat uji coba.`, emailed: true });
        } else if (i === done && spec.stage === "berjalan") {
          m.status = "jalan";
          m.startedAt = ago(Math.max(1, (spec.approvedDaysAgo! * (p.milestones.length - done)) / p.milestones.length / 2));
        }
      });
      // jam tercatat dibagi ke tahap yang sudah/ sedang dikerjakan
      let left = spec.logged ?? 0;
      const active = p.milestones.filter((m) => m.status !== "belum");
      for (const m of active) {
        const h = m === active[active.length - 1] ? left : Math.min(left, Math.round(m.estHours * 0.95));
        let rem = h;
        let d = 0;
        while (rem > 0) {
          const chunk = Math.min(rem, 4 + ((d * 7) % 3));
          p.hours.push({ id: rid(6), at: new Date(new Date(m.startedAt ?? p.startedAt!).getTime() + d * DAY + 10 * 3600000).toISOString(), hours: chunk, milestoneId: m.id, note: d === 0 ? "Mulai" : undefined });
          rem -= chunk;
          d++;
        }
        left -= h;
      }
      p.hours.sort((x, y) => y.at.localeCompare(x.at));
    }
    (spec.paid ?? []).forEach((d, i) => {
      const x = p.payments[i];
      if (!x) return;
      x.status = "lunas";
      x.invoicedAt = ago(d + 2);
      x.paidAt = ago(d);
      x.paidAmount = x.amount;
    });
    if (spec.invoiced) {
      const x = p.payments[spec.invoiced.i];
      x.status = "ditagih";
      x.invoicedAt = ago(spec.invoiced.daysAgo);
      if (spec.invoiced.marked) {
        x.clientMarkedAt = ago(0, 2);
        x.clientNote = "Transfer dari rekening BCA a.n. perusahaan";
      }
    }
    if (spec.finishedDaysAgo != null) p.finishedAt = ago(spec.finishedDaysAgo);
  }
  p.updatedAt = ago(0, 1);
  return p;
}

const SPECS: Spec[] = [
  {
    org: "Dinas Perpustakaan Kota Sejahtera",
    name: "Bu Ratna",
    email: "ratna@contoh.id",
    title: "E-arsip surat dinas",
    what: "Arsip digital untuk surat masuk dan keluar, bisa dicari berdasarkan nomor, tanggal, dan perihal. Staf mengunggah hasil pindaian.",
    category: "Sistem internal",
    milestones: ["Kebutuhan dan rancangan", "Unggah dan pencarian arsip", "Hak akses dan laporan", "Uji coba dan serah terima"],
    items: [
      ["Kebutuhan dan rancangan halaman", "Menyepakati alur surat dan kategori", 6, 0],
      ["Unggah dan simpan arsip", "PDF dan gambar hasil pindaian", 14, 1],
      ["Pencarian dan penyaringan", "Nomor, tanggal, perihal, pengirim", 10, 1],
      ["Hak akses staf", "Admin, operator, pimpinan", 8, 2],
      ["Laporan bulanan", "Rekap jumlah surat per bagian", 8, 2],
      ["Uji coba dan serah terima", "Pelatihan singkat untuk operator", 6, 3],
    ],
    stage: "selesai",
    createdDaysAgo: 345,
    sentDaysAgo: 340,
    approvedDaysAgo: 336,
    paid: [334, 300, 262],
    logged: 50,
    finishedDaysAgo: 265,
  },
  {
    org: "Toko Kain Laras",
    budget: "15-30",
    name: "Laras",
    email: "laras@contoh.id",
    title: "Katalog kain online",
    what: "Katalog kain dengan stok dan harga, pembeli bisa memesan lewat WhatsApp dari halaman produk.",
    category: "Website",
    milestones: ["Rancangan", "Katalog dan stok", "Uji coba dan peluncuran"],
    items: [
      ["Rancangan halaman", "Beranda, katalog, produk", 5, 0],
      ["Katalog dan detail produk", "Foto, harga, ukuran", 12, 1],
      ["Pengelolaan stok", "Diubah dari panel admin", 10, 1],
      ["Tombol pesan lewat WhatsApp", "Pesan otomatis berisi kode kain", 3, 1],
      ["Uji coba dan peluncuran", "Termasuk pemasangan di hosting", 4, 2],
    ],
    stage: "selesai",
    createdDaysAgo: 290,
    sentDaysAgo: 286,
    approvedDaysAgo: 282,
    paid: [280, 215],
    logged: 36,
    finishedDaysAgo: 218,
  },
  {
    org: "SMA Harapan Bangsa",
    name: "Pak Hendra",
    email: "hendra@contoh.id",
    title: "Absensi guru dan rekap jam mengajar",
    what: "Guru absen lewat HP dengan lokasi sekolah, rekap jam mengajar per bulan untuk bagian keuangan.",
    category: "Sistem internal",
    milestones: ["Kebutuhan dan rancangan", "Absensi lewat HP", "Rekap dan laporan", "Uji coba dan serah terima"],
    items: [
      ["Kebutuhan dan rancangan", "Alur absen dan aturan keterlambatan", 6, 0],
      ["Login guru dan admin", "Akun per guru", 6, 1],
      ["Absen dengan lokasi", "Hanya bisa di area sekolah", 16, 1],
      ["Jadwal mengajar", "Diimpor dari Excel", 8, 1],
      ["Rekap jam mengajar", "Per guru per bulan, ekspor Excel", 12, 2],
      ["Uji coba dan serah terima", "Dua minggu uji coba", 8, 3],
    ],
    stage: "selesai",
    createdDaysAgo: 200,
    sentDaysAgo: 196,
    approvedDaysAgo: 190,
    paid: [188, 150, 100],
    logged: 59,
    finishedDaysAgo: 102,
  },
  {
    org: "CV Arunika Logistik",
    name: "Dimas Arunika",
    email: "dimas@contoh.id",
    title: "Pelacakan pengiriman",
    what: "Sistem pelacakan paket untuk 12 driver. Driver memperbarui status dari HP, pelanggan bisa cek status dengan nomor resi.",
    category: "Aplikasi web",
    milestones: ["Kebutuhan dan rancangan", "Aplikasi driver", "Halaman cek resi", "Uji coba dan serah terima"],
    items: [
      ["Kebutuhan dan rancangan", "Alur status pengiriman", 6, 0],
      ["Aplikasi driver di HP", "Ambil paket, dalam perjalanan, terkirim", 18, 1],
      ["Foto bukti terima", "Diunggah driver saat paket diterima", 6, 1],
      ["Halaman cek resi", "Untuk pelanggan, tanpa login", 10, 2],
      ["Panel admin", "Data driver, paket, dan rekap harian", 14, 2],
      ["Uji coba dan serah terima", "Bersama driver di lapangan", 7, 3],
    ],
    stage: "berjalan",
    createdDaysAgo: 62,
    sentDaysAgo: 58,
    approvedDaysAgo: 55,
    msDone: 3,
    paid: [53],
    invoiced: { i: 1, daysAgo: 6, marked: true },
    logged: 56,
  },
  {
    org: "RS Mitra Sehat",
    budget: "60-100",
    name: "dr. Wulan",
    email: "humas@contoh.id",
    title: "Website RS Mitra Sehat",
    what: "Website rumah sakit dalam bahasa Indonesia dan Inggris. Pasien bisa melihat jadwal dokter, mengambil nomor antrean dari rumah, dan melihat riwayat kunjungan.",
    category: "Website",
    milestones: ["Kebutuhan dan rancangan halaman", "Profil, layanan, dan jadwal dokter", "Antrean online", "Portal pasien", "Uji coba dan peluncuran"],
    items: [
      ["Kebutuhan dan rancangan halaman", "Daftar halaman dan alur pendaftaran", 8, 0],
      ["Halaman profil, layanan, dan kontak", "Dalam dua bahasa", 12, 1],
      ["Jadwal dokter per poli", "Bisa diubah staf dari panel admin", 10, 1],
      ["Pendaftaran antrean online", "Terhubung dengan nomor antrean di loket", 22, 2],
      ["Portal pasien", "Riwayat kunjungan dan jadwal kontrol", 18, 3],
      ["Panel admin", "Untuk staf humas dan pendaftaran", 10, 3],
      ["Uji coba bersama staf dan peluncuran", "Satu minggu uji coba", 8, 4],
    ],
    stage: "berjalan",
    createdDaysAgo: 30,
    sentDaysAgo: 27,
    approvedDaysAgo: 24,
    msDone: 2,
    paid: [22],
    logged: 49,
  },
  {
    org: "PT Rumah Kopi Nusantara",
    budget: "30-60",
    name: "Andi",
    email: "andi@contoh.id",
    title: "Aplikasi kasir tiga cabang",
    what: "Aplikasi kasir untuk tiga cabang kedai kopi, stok bahan baku, dan laporan penjualan harian ke pemilik.",
    category: "Aplikasi web",
    milestones: ["Kebutuhan dan rancangan", "Kasir dan menu", "Stok dan laporan", "Uji coba di cabang"],
    items: [
      ["Kebutuhan dan rancangan", "Alur transaksi di kasir", 6, 0],
      ["Kasir dan struk", "Tunai dan QRIS (dicatat manual)", 20, 1],
      ["Menu dan harga per cabang", "Diatur dari panel pemilik", 8, 1],
      ["Stok bahan baku", "Berkurang otomatis per transaksi", 14, 2],
      ["Laporan penjualan harian", "Per cabang, dikirim ke email pemilik", 10, 2],
      ["Uji coba di cabang", "Satu cabang dulu, lalu semua", 8, 3],
    ],
    stage: "disetujui",
    createdDaysAgo: 9,
    sentDaysAgo: 5,
    approvedDaysAgo: 0.1,
  },
  {
    org: "Yayasan Pendidikan Al-Ikhlas",
    budget: "30-60",
    name: "Ustadz Fikri",
    email: "fikri@contoh.id",
    title: "Website sekolah dan PPDB online",
    what: "Website untuk TK, SD, dan SMP dengan pendaftaran siswa baru online, unggah berkas, dan pengumuman hasil seleksi.",
    category: "Website",
    milestones: ["Rancangan", "Website sekolah", "PPDB online", "Uji coba dan peluncuran"],
    items: [
      ["Rancangan halaman", "Untuk tiga jenjang", 5, 0],
      ["Website sekolah", "Profil, berita, galeri, kontak", 12, 1],
      ["Formulir pendaftaran", "Data siswa dan orang tua", 8, 2],
      ["Unggah berkas", "Akta, KK, foto", 5, 2],
      ["Pengumuman hasil seleksi", "Dicek dengan nomor pendaftaran", 6, 2],
      ["Uji coba dan peluncuran", "Termasuk pelatihan admin", 4, 3],
    ],
    stage: "proposal",
    createdDaysAgo: 12,
    sentDaysAgo: 10,
  },
  {
    org: "Klinik Gigi Senyum",
    budget: "15-30",
    name: "drg. Maya",
    email: "maya@contoh.id",
    title: "Booking jadwal klinik gigi",
    what: "Pasien bisa memilih dokter dan jam kosong, lalu dapat pengingat sehari sebelumnya.",
    category: "Aplikasi web",
    milestones: ["Rancangan", "Booking", "Pengingat dan admin", "Uji coba"],
    items: [
      ["Rancangan", "Alur booking", 4, 0],
      ["Jadwal dokter dan slot", "Per dokter per hari", 12, 1],
      ["Booking oleh pasien", "Tanpa login, cukup nomor HP", 10, 1],
      ["Pengingat", "Email atau WhatsApp", 8, 2],
      ["Panel admin klinik", "Melihat dan mengubah booking", 10, 2],
      ["Uji coba", "Bersama resepsionis", 4, 3],
    ],
    questions: ["Pengingat lewat WhatsApp atau cukup email?", "Berapa dokter dan berapa cabang klinik?"],
    stage: "tanya",
    createdDaysAgo: 2,
  },
  {
    org: "Koperasi Sinar Baja",
    budget: "30-60",
    name: "Pak Joko",
    email: "joko@contoh.id",
    title: "Aplikasi simpan pinjam koperasi",
    what: "Koperasi karyawan dengan 300 anggota. Butuh pencatatan simpanan, pinjaman dan angsuran, potong gaji otomatis tiap bulan, dan laporan SHU akhir tahun.",
    category: "Sistem internal",
    milestones: ["Kebutuhan dan rancangan", "Anggota dan simpanan", "Pinjaman dan angsuran", "Laporan dan uji coba"],
    items: [
      ["Kebutuhan dan rancangan", "Menyepakati aturan simpanan dan pinjaman", 6, 0],
      ["Data anggota", "Impor dari Excel yang sudah ada", 8, 1],
      ["Simpanan pokok, wajib, sukarela", "Setoran dan penarikan", 14, 1],
      ["Pinjaman dan jadwal angsuran", "Bunga flat, persetujuan pengurus", 16, 2],
      ["Potong gaji bulanan", "File untuk bagian HRD", 8, 2],
      ["Laporan dan SHU", "Neraca sederhana dan pembagian SHU", 14, 3],
      ["Uji coba dan serah terima", "Bersama pengurus", 8, 3],
    ],
    questions: ["Apakah perhitungan SHU mengikuti AD/ART yang sudah ada? Kalau ya, boleh dikirim aturannya?"],
    risks: [
      { text: "Aturan SHU bisa rumit dan berbeda tiap koperasi.", level: "tinggi" },
      { text: "Data lama di Excel mungkin tidak rapi.", level: "sedang" },
    ],
    stage: "review",
    createdDaysAgo: 0.15,
  },
];

export async function seedSample() {
  const store = getStore();
  const s = await store.getSettings();
  const now = new Date();
  let n = 20;
  const made: Project[] = [];
  for (const spec of SPECS) {
    const p = build(spec, s, ++n);
    // Contoh perubahan: RS Mitra Sehat minta pengingat WhatsApp
    if (spec.org === "RS Mitra Sehat") {
      const rate = p.pricing!.rate,
        c = p.pricing!.contingencyPct,
        ppn = p.pricing!.ppnPct;
      const sub = Math.round(14 * rate * (1 + c / 100));
      p.changes.unshift({
        id: rid(6),
        at: ago(0, 5),
        text: "Bisa ditambah pengingat jadwal kontrol lewat WhatsApp untuk pasien sehari sebelumnya?",
        status: "dihitung",
        title: "Pengingat kontrol lewat WhatsApp",
        hours: 14,
        aiHours: 14,
        aiNote: "Perlu akun WhatsApp Business API dari pihak RS. Biaya per pesan tidak termasuk.",
        amount: sub + Math.round((sub * ppn) / 100),
      });
    }
    await store.saveProject(p);
    made.push(p);
  }
  const A = (d: number, h: number, actor: "ai" | "rheva" | "client", text: string, p?: Project, hold?: string) =>
    store.addActivity({ id: rid(12), at: new Date(now.getTime() - d * DAY - h * 3600000).toISOString(), actor, text, projectId: p?.id, hold });
  const by = (org: string) => made.find((p) => p.client.org === org);
  await A(0, 0.1, "client", "Andi menyetujui proposal IQ-2026-026", by("PT Rumah Kopi Nusantara"), "Termin 1 menunggu kamu untuk ditagih");
  await A(0, 1.5, "client", "Dimas Arunika memberi tahu sudah transfer termin 2", by("CV Arunika Logistik"), "Cek mutasi rekening");
  await A(0, 2.5, "ai", "Menganalisis Aplikasi simpan pinjam koperasi: 7 pekerjaan, 74 jam", by("Koperasi Sinar Baja"), "1 pertanyaan untuk client menunggu kamu");
  await A(0, 2.6, "ai", "Mengirim email konfirmasi dan link pelacakan ke Pak Joko", by("Koperasi Sinar Baja"));
  await A(0, 3, "client", "Pak Joko (Koperasi Sinar Baja) mengirim kebutuhan baru", by("Koperasi Sinar Baja"));
  await A(0, 4.8, "ai", 'Menghitung perubahan "Pengingat kontrol lewat WhatsApp" di Website RS Mitra Sehat: 14 jam', by("RS Mitra Sehat"), "Harga menunggu kamu");
  await A(1, 3, "rheva", "Mengirim 2 pertanyaan ke drg. Maya", by("Klinik Gigi Senyum"));
  await A(1, 5, "ai", 'Mengirim kabar "Profil, layanan, dan jadwal dokter" ke dr. Wulan', by("RS Mitra Sehat"));
}

export async function clearSample() {
  const store = getStore();
  const ids = (await store.listProjects()).filter((p) => p.sample).map((p) => p.id);
  if (ids.length) await store.deleteProjects(ids);
}
