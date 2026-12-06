// Sembilan tahap dokumen sepanjang satu project, terutama untuk client instansi.
// "kamu" = dokumen yang dibuat Rheva dan bisa dicetak dari aplikasi.
// "instansi" = dokumen yang diterbitkan pihak client; aplikasi hanya mencatat nomor dan tanggalnya.
import type { Payment, Project } from "./types";
import { DEFAULT_NUMBERING, clientCode, isProvisional, renderNumber, usesSeq, type Numbering } from "./numfmt";

export type DocKind = "penawaran" | "negosiasi" | "laporan" | "addendum" | "bap" | "bast" | "invoice" | "kuitansi";
export type RecordKey = "negosiasi" | "kontrak" | "spmk" | "laporan" | "bap" | "bast" | "faktur" | "bukti_potong" | "ba_bayar" | "penawaran";

export interface DocRow {
  key: string;
  label: string;
  who: "kamu" | "instansi";
  note: string;
  /** Dokumen yang bisa dicetak dari aplikasi. */
  gen?: DocKind[];
  /** Kunci pencatatan nomor dan tanggal. */
  rec?: RecordKey;
}

export interface DocStage {
  n: number;
  title: string;
  rows: DocRow[];
}

export const DOC_STAGES: DocStage[] = [
  { n: 1, title: "Surat penawaran dan proposal", rows: [{ key: "penawaran", label: "Surat penawaran", who: "kamu", note: "Dari proposal yang sudah disusun.", gen: ["penawaran"], rec: "penawaran" }] },
  { n: 2, title: "Berita acara klarifikasi dan negosiasi", rows: [{ key: "negosiasi", label: "Berita acara negosiasi harga", who: "kamu", note: "Draf untuk ditandatangani kedua pihak kalau harga dinegosiasikan.", gen: ["negosiasi"], rec: "negosiasi" }] },
  { n: 3, title: "Kontrak", rows: [{ key: "kontrak", label: "SPK, surat pesanan (PO), atau surat perjanjian", who: "instansi", note: "Diterbitkan instansi. Catat nomor dan tanggalnya.", rec: "kontrak" }] },
  { n: 4, title: "Surat perintah mulai kerja", rows: [{ key: "spmk", label: "SPMK", who: "instansi", note: "Diterbitkan instansi saat pekerjaan boleh dimulai.", rec: "spmk" }] },
  { n: 5, title: "Selama pekerjaan", rows: [
    { key: "laporan", label: "Laporan kemajuan", who: "kamu", note: "Status tiap tahap kerja sampai hari ini.", gen: ["laporan"], rec: "laporan" },
    { key: "addendum", label: "Addendum perubahan pekerjaan", who: "kamu", note: "Satu per permintaan perubahan yang sudah dihitung.", gen: ["addendum"] },
  ] },
  { n: 6, title: "Pemeriksaan dan serah terima", rows: [
    { key: "bap", label: "Berita acara pemeriksaan pekerjaan", who: "kamu", note: "Draf untuk ditandatangani.", gen: ["bap"], rec: "bap" },
    { key: "bast", label: "BAST, berita acara serah terima", who: "kamu", note: "Draf untuk ditandatangani.", gen: ["bast"], rec: "bast" },
  ] },
  { n: 7, title: "Penagihan", rows: [
    { key: "invoice", label: "Invoice", who: "kamu", note: "Satu per termin, nomor dibuat saat tagihan dikirim.", gen: ["invoice"] },
    { key: "kuitansi", label: "Kuitansi", who: "kamu", note: "Satu per termin yang sudah dibayar. Siapkan meterai.", gen: ["kuitansi"] },
  ] },
  { n: 8, title: "Pajak", rows: [
    { key: "faktur", label: "Faktur pajak", who: "kamu", note: "Dibuat lewat e-Faktur kalau kamu PKP. Catat nomornya di sini.", rec: "faktur" },
    { key: "bukti_potong", label: "Bukti potong PPh dari instansi", who: "instansi", note: "Instansi biasanya memotong PPh saat membayar.", rec: "bukti_potong" },
  ] },
  { n: 9, title: "Pembayaran oleh instansi", rows: [{ key: "ba_bayar", label: "Berita acara pembayaran", who: "instansi", note: "Diterbitkan instansi sebelum atau saat membayar.", rec: "ba_bayar" }] },
];

/** Kunci p.docs untuk nomor dokumen ini (addendum satu per perubahan). */
export const docKey = (kind: DocKind, changeIndex?: number) => (kind === "addendum" ? `addendum-${(changeIndex ?? 0) + 1}` : kind);

export const PENDING_NO = "(nomor belum diterbitkan)";

/**
 * Nomor dokumen. Yang sudah diterbitkan atau diubah Rheva dipakai apa adanya; selain itu dibentuk dari format
 * di Pengaturan > Penomoran. Format yang memakai nomor urut ({NO}) harus diterbitkan dulu dari tab Dokumen.
 */
export function docNo(p: Project, kind: DocKind, pay?: Payment, changeIndex?: number, numbering: Numbering = DEFAULT_NUMBERING): string {
  if (kind === "invoice") return pay?.invoiceNo ?? "(nomor dibuat saat tagihan dikirim)";
  // Kuitansi lama belum punya nomor sendiri: dulu dibentuk dari nomor invoice.
  if (kind === "kuitansi") return pay?.receiptNo ?? (pay?.invoiceNo ? pay.invoiceNo.replace(/^INV/, "KW") : "(nomor dibuat saat pembayaran dicatat)");
  const custom = p.docs?.[docKey(kind, changeIndex)]?.no?.trim();
  if (custom) return custom;
  // Nomor addendum lama tersimpan tanpa urutan perubahan.
  if (kind === "addendum" && changeIndex === undefined && p.docs?.addendum?.no?.trim()) return p.docs.addendum.no.trim();
  const cfg = numbering.kinds[kind];
  if (usesSeq(cfg.format)) return PENDING_NO;
  return renderNumber(cfg, {
    project: isProvisional(p.number) ? "" : p.number,
    ke: kind === "addendum" && changeIndex !== undefined ? changeIndex + 1 : undefined,
    client: clientCode(p.client.org || p.client.name),
  });
}

export const DOC_TITLE: Record<DocKind, string> = {
  penawaran: "Surat Penawaran",
  negosiasi: "Berita Acara Klarifikasi dan Negosiasi",
  laporan: "Laporan Kemajuan Pekerjaan",
  addendum: "Addendum Perubahan Pekerjaan",
  bap: "Berita Acara Pemeriksaan Pekerjaan",
  bast: "Berita Acara Serah Terima Pekerjaan",
  invoice: "Invoice",
  kuitansi: "Kuitansi",
};

export function isDocKind(v: string): v is DocKind {
  return v in DOC_TITLE;
}

export const DOC_TITLE_EN: Record<DocKind, string> = {
  penawaran: "Quotation",
  negosiasi: "Minutes of Price Clarification",
  laporan: "Progress Report",
  addendum: "Change Order",
  bap: "Acceptance Inspection Report",
  bast: "Handover Certificate",
  invoice: "Invoice",
  kuitansi: "Payment Receipt",
};
