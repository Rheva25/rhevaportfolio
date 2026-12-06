// Ketentuan standar di proposal. Ini draf awal; Rheva mengubahnya per proposal di editor harga.
import type { Clause, Lang } from "./types";

export function defaultClauses(lang: Lang): Clause[] {
  if (lang === "en")
    return [
      { title: "Revisions", body: "Your satisfaction comes first. I show you each stage, and I adjust and polish what I’ve built until it matches what we agreed in this proposal. If a revision changes the direction of the work instead of refining it, I’ll treat it as a change request." },
      { title: "Changes along the way", body: "If you want to add something once work has started, I’ll first work out the extra hours and cost and send it to you. I only start on it after you approve." },
      { title: "Payment", body: "I send each instalment by email and you pay by bank transfer. I move on to the next stage once the previous instalment has arrived." },
      { title: "What I need from you", body: "Text, logos, photos and data for the project come from you. If they arrive late, the schedule moves by the same number of days." },
      { title: "Ownership", body: "Once everything is paid, the finished work is yours. I may show the project in my portfolio unless you tell me you’d rather I didn’t." },
      { title: "After handover", body: "Bugs found within 14 days of handover are fixed at no cost. New features and ongoing maintenance are quoted separately." },
    ];
  return [
    { title: "Revisi", body: "Kepuasan Anda yang utama. Setiap tahap saya perlihatkan, lalu saya sesuaikan dan rapikan sampai sesuai dengan yang kita sepakati di proposal ini. Kalau revisinya mengubah arah pekerjaan dan bukan menyempurnakan, saya hitung sebagai permintaan perubahan." },
    { title: "Perubahan di tengah jalan", body: "Kalau Anda ingin menambah sesuatu setelah pekerjaan berjalan, saya hitung dulu jam dan biayanya lalu saya kirim ke Anda. Saya baru mengerjakannya setelah Anda setuju." },
    { title: "Pembayaran", body: "Setiap termin saya tagih lewat email dan dibayar dengan transfer bank. Tahap berikutnya saya lanjutkan setelah termin sebelumnya saya terima." },
    { title: "Bahan dari Anda", body: "Teks, logo, foto, dan data yang dibutuhkan project ini datang dari Anda. Kalau bahannya terlambat, jadwal bergeser sebanyak hari keterlambatannya." },
    { title: "Hak atas hasil kerja", body: "Setelah semua pembayaran lunas, hasil kerjanya menjadi milik Anda. Saya boleh menampilkan project ini di portofolio, kecuali Anda minta tidak." },
    { title: "Setelah serah terima", body: "Bug yang ditemukan dalam 14 hari setelah serah terima saya perbaiki tanpa biaya. Fitur baru dan perawatan berkala dihitung terpisah." },
  ];
}

/** Perkiraan minggu kerja dari total jam dan kapasitas mingguan Rheva. */
export function weeksFor(hours: number, weeklyCapacity: number): number {
  const cap = weeklyCapacity > 0 ? weeklyCapacity : 30;
  return Math.max(1, Math.ceil(hours / cap));
}
