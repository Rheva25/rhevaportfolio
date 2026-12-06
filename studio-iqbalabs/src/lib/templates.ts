// Isi email ke client. Teks bawaan ditulis dengan {kata_kunci}. Rheva bisa menggantinya
// dari dashboard (Pengaturan > Email ke client); yang kosong memakai teks bawaan di sini.
// File ini murni (tanpa akses server) supaya pratinjau di dashboard memakai kode yang sama.
import type { EmailOverride, Lang } from "./types";

export type MailKind = "ack" | "questions" | "proposal" | "rejection" | "invoice" | "receipt" | "update" | "change";

export interface VarDoc {
  key: string;
  note: string;
}

export interface MailDef {
  kind: MailKind;
  label: string;
  when: string;
  vars: VarDoc[];
}

const COMMON: VarDoc[] = [
  { key: "nama", note: "Nama depan client" },
  { key: "judul", note: "Judul project" },
  { key: "link", note: "Link halaman project client" },
  { key: "salam", note: "Penutup dan nama kamu" },
];

export const MAIL_DEFS: MailDef[] = [
  { kind: "ack", label: "Kebutuhan diterima", when: "Langsung setelah client mengirim form", vars: COMMON },
  { kind: "questions", label: "Pertanyaan ke client", when: "Saat kamu perlu bertanya sebelum proposal", vars: [...COMMON, { key: "daftar", note: "Daftar pertanyaan bernomor" }] },
  {
    kind: "proposal",
    label: "Proposal terkirim",
    when: "Saat proposal dikirim, termasuk versi revisi",
    vars: [
      ...COMMON,
      { key: "nomor", note: "Nomor proposal" },
      { key: "total", note: "Total termasuk PPN" },
      { key: "termin", note: "Jumlah termin" },
      { key: "berlaku", note: "Tanggal proposal berlaku sampai" },
      { key: "pembuka", note: "Kalimat pembuka (berbeda untuk proposal revisi)" },
    ],
  },
  { kind: "rejection", label: "Request ditolak", when: "Saat kamu menolak dan memilih memberi tahu client", vars: [...COMMON, { key: "alasan", note: "Alasan yang kamu tulis (boleh kosong)" }] },
  {
    kind: "invoice",
    label: "Tagihan termin",
    when: "Saat tagihan satu termin dikirim",
    vars: [...COMMON, { key: "termin", note: "Nama termin, mis. Termin 1" }, { key: "keterangan", note: "Keterangan lengkap termin" }, { key: "jumlah", note: "Jumlah tagihan" }, { key: "rekening", note: "Rekening dari Pengaturan" }, { key: "dokumen", note: "Link invoice berlogo untuk dicetak atau disimpan PDF" }],
  },
  {
    kind: "receipt",
    label: "Pembayaran diterima",
    when: "Saat kamu mencatat pembayaran dan memilih kirim kuitansi",
    vars: [...COMMON, { key: "termin", note: "Nama termin" }, { key: "jumlah", note: "Jumlah yang diterima" }, { key: "dokumen", note: "Link kuitansi berlogo untuk dicetak atau disimpan PDF" }],
  },
  { kind: "update", label: "Kabar tahap pekerjaan", when: "Saat kabar tahap dikirim ke client", vars: [...COMMON, { key: "kabar", note: "Isi kabarnya" }] },
  {
    kind: "change",
    label: "Harga permintaan perubahan",
    when: "Saat hitungan perubahan dikirim ke client",
    vars: [...COMMON, { key: "perubahan", note: "Judul perubahan" }, { key: "jam", note: "Tambahan jam kerja" }, { key: "jumlah", note: "Biaya tambahan termasuk PPN" }],
  },
];

type Tpl = Record<Lang, { subject: string; text: string }>;

export const DEFAULT_MAILS: Record<MailKind, Tpl> = {
  ack: {
    id: {
      subject: "Kebutuhan kamu udah saya terima: {judul}",
      text: "Halo {nama},\n\nMakasih udah cerita. Kebutuhan kamu udah saya terima dan saya baca paling lambat 1x24 jam. Kalau ada yang belum jelas, saya tanya lewat email. Habis itu saya kirim proposal lengkap sama harganya.\n\nPerkembangannya bisa kamu lihat di halaman project. Nggak perlu bikin akun:\n{link}\n\n{salam}",
    },
    en: {
      subject: "I’ve received your request: {judul}",
      text: "Hi {nama},\n\nThanks for sending this through. I’ve received it and I’ll read it properly within 24 hours. If anything is unclear I’ll ask you by email, and once it’s clear I’ll send you a proposal with the price.\n\nYou can follow the progress on this page. There’s no account to create; the link is enough:\n{link}\n\n{salam}",
    },
  },
  questions: {
    id: {
      subject: "Ada yang mau saya tanyain soal {judul}",
      text: "Halo {nama},\n\nKebutuhan kamu udah saya baca. Sebelum nyusun proposal, ada yang mau saya tanyain dulu biar harganya pas:\n\n{daftar}\n\nJawabnya bisa di halaman project, atau balas aja email ini:\n{link}\n\n{salam}",
    },
    en: {
      subject: "A few questions about {judul}",
      text: "Hi {nama},\n\nI’ve read your request. Before I write the proposal, I need a few answers so the price is accurate:\n\n{daftar}\n\nYou can answer on this page, or just reply to this email:\n{link}\n\n{salam}",
    },
  },
  proposal: {
    id: {
      subject: "Proposal {nomor}: {judul}",
      text: "Halo {nama},\n\n{pembuka} Isinya daftar pekerjaan, harga, dan termin pembayaran. Totalnya {total} udah termasuk PPN, dibayar dalam {termin}.\n\nBaca rinciannya, setujui, atau minta perubahan di sini:\n{link}\n\nDokumen lengkap dengan ketentuan dan versi PDF-nya:\n{link}/proposal\n\nProposal ini berlaku sampai {berlaku}.\n\n{salam}",
    },
    en: {
      subject: "Proposal {nomor}: {judul}",
      text: "Hi {nama},\n\n{pembuka} It lists the work, the price and the payment instalments. The total is {total} including VAT, paid in {termin}.\n\nOpen it here to read the details, approve it or ask for changes:\n{link}\n\nThe full document, with terms and a PDF version, is here:\n{link}/proposal\n\nThe proposal is valid until {berlaku}.\n\n{salam}",
    },
  },
  rejection: {
    id: {
      subject: "Soal kebutuhan kamu: {judul}",
      text: "Halo {nama},\n\nMakasih udah kepikiran ngajak saya. Setelah saya baca, pekerjaan ini belum bisa saya ambil.{alasan}\n\nMaaf belum bisa bantu kali ini.\n\n{salam}",
    },
    en: {
      subject: "About your request: {judul}",
      text: "Hi {nama},\n\nThank you for thinking of me for this. After reading it through, I can’t take it on.{alasan}\n\nI’m sorry I can’t help this time.\n\n{salam}",
    },
  },
  invoice: {
    id: {
      subject: "Tagihan {termin}: {judul}",
      text: "Halo {nama},\n\nIni tagihan buat {keterangan}, jumlahnya {jumlah}.\n\nTransfer ke:\n{rekening}\n\nInvoice resminya, bisa dicetak atau disimpan jadi PDF:\n{dokumen}\n\nHabis transfer, pencet tombol \"Saya udah transfer\" di halaman project biar langsung saya cek:\n{link}\n\n{salam}",
    },
    en: {
      subject: "Invoice: {termin} for {judul}",
      text: "Hi {nama},\n\n{keterangan}. The amount is {jumlah}.\n\nPlease transfer to:\n{rekening}\n\nOfficial invoice (print or save as PDF):\n{dokumen}\n\nAfter transferring, press \"I’ve transferred\" on your project page so I can check it:\n{link}\n\n{salam}",
    },
  },
  receipt: {
    id: {
      subject: "Pembayaran {termin} udah saya terima",
      text: "Halo {nama},\n\nPembayaran {termin} buat {judul} sebesar {jumlah} udah saya terima. Makasih! Udah saya catat juga di halaman project:\n{link}\n\nKuitansi resminya, bisa dicetak atau disimpan jadi PDF:\n{dokumen}\n\n{salam}",
    },
    en: {
      subject: "Payment received: {termin}",
      text: "Hi {nama},\n\nI’ve received {termin} for {judul}, {jumlah}. Thank you. It’s now recorded on your project page:\n{link}\n\nOfficial receipt (print or save as PDF):\n{dokumen}\n\n{salam}",
    },
  },
  update: {
    id: {
      subject: "Kabar terbaru: {judul}",
      text: "Halo {nama},\n\n{kabar}\n\nPerkembangan lengkapnya ada di halaman project:\n{link}\n\n{salam}",
    },
    en: {
      subject: "Update: {judul}",
      text: "Hi {nama},\n\n{kabar}\n\nThe full progress is on your project page:\n{link}\n\n{salam}",
    },
  },
  change: {
    id: {
      subject: "Permintaan perubahan kamu: {perubahan}",
      text: "Halo {nama},\n\nPerubahan yang kamu minta ({perubahan}) udah saya hitung. Tambahannya sekitar {jam} jam kerja, jadi biaya tambahannya {jumlah} udah termasuk PPN.\n\nSetujui atau tolak di halaman project. Saya baru ngerjain setelah kamu setuju:\n{link}\n\n{salam}",
    },
    en: {
      subject: "Your change request: {perubahan}",
      text: "Hi {nama},\n\nI’ve looked at the change you asked for ({perubahan}). It adds about {jam} hours of work, so the extra cost is {jumlah} including VAT.\n\nYou can approve or decline it on your project page. I won’t start on it until you approve:\n{link}\n\n{salam}",
    },
  },
};

export function fill(tpl: string, vars: Record<string, string>): string {
  return tpl.replace(/\{([a-z_]+)\}/g, (m, k: string) => (k in vars ? vars[k] : m));
}

export function mailKey(kind: MailKind, lang: Lang) {
  return `${kind}.${lang}`;
}

/** Teks yang dipakai: ubahan Rheva kalau ada, kalau tidak teks bawaan. Judul dan isi diganti terpisah. */
export function pickTemplate(kind: MailKind, lang: Lang, overrides: Record<string, EmailOverride> | undefined): { subject: string; text: string } {
  const base = DEFAULT_MAILS[kind][lang];
  const o = overrides?.[mailKey(kind, lang)];
  return { subject: o?.subject?.trim() ? o.subject : base.subject, text: o?.text?.trim() ? o.text : base.text };
}

export function renderMail(kind: MailKind, lang: Lang, vars: Record<string, string>, overrides?: Record<string, EmailOverride>) {
  const t = pickTemplate(kind, lang, overrides);
  return { subject: fill(t.subject, vars), text: fill(t.text, vars) };
}

/** Kata kunci yang tidak dikenal untuk jenis email ini, supaya editor bisa memperingatkan. */
export function unknownVars(kind: MailKind, text: string): string[] {
  const def = MAIL_DEFS.find((d) => d.kind === kind)!;
  const ok = new Set(def.vars.map((v) => v.key));
  const bad = new Set<string>();
  for (const m of text.matchAll(/\{([a-z_]+)\}/g)) if (!ok.has(m[1])) bad.add(m[1]);
  return [...bad];
}

/** Contoh isi untuk pratinjau di dashboard. */
export function sampleVars(kind: MailKind, lang: Lang, salam: string): Record<string, string> {
  const id = lang === "id";
  const common = { nama: "Dewi", judul: id ? "Website RS Mitra Sehat" : "Mitra Sehat Hospital Website", link: "https://studio.iqbalabs.id/p/mitra-sehat-7kq2", salam };
  switch (kind) {
    case "questions":
      return { ...common, daftar: id ? "1. Berapa jumlah dokter yang jadwalnya perlu ditampilkan?\n2. Apakah sudah ada sistem antrean di loket?" : "1. How many doctors’ schedules need to be shown?\n2. Is there already a queue system at the counter?" };
    case "proposal":
      return { ...common, nomor: "IQ-2026-031", total: id ? "Rp 57.850.000" : "Rp 57,850,000", termin: id ? "3 termin" : "3 instalments", berlaku: id ? "17 Desember 2026" : "17 December 2026", pembuka: id ? "Ini proposal buat Website RS Mitra Sehat." : "Here’s the proposal for Mitra Sehat Hospital Website." };
    case "rejection":
      return { ...common, alasan: id ? "\n\nJadwal saya penuh sampai awal tahun depan." : "\n\nMy schedule is full until early next year." };
    case "invoice":
      return { ...common, termin: "Termin 1", keterangan: id ? "termin 1, saat proposal disetujui" : "instalment 1, on approval", jumlah: id ? "Rp 17.355.000" : "Rp 17,355,000", rekening: "BCA 1234567890 a.n. Rheva", dokumen: "https://studio.iqbalabs.id/p/contoh/dok/invoice" };
    case "receipt":
      return { ...common, termin: "Termin 1", jumlah: id ? "Rp 17.355.000" : "Rp 17,355,000", dokumen: "https://studio.iqbalabs.id/p/contoh/dok/kuitansi" };
    case "update":
      return { ...common, kabar: id ? "Tahap profil dan jadwal dokter sudah selesai. Sekarang bisa dibuka di alamat uji coba." : "The profile and doctor schedule stage is done. You can open it on the test address now." };
    case "change":
      return { ...common, perubahan: id ? "Tambah halaman berita" : "Add a news page", jam: "12", jumlah: id ? "Rp 9.360.000" : "Rp 9,360,000" };
    default:
      return common;
  }
}
