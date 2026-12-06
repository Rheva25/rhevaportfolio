import type { Numbering, NumKind } from "./numfmt";
import type { DesignState } from "./rancang/types";
// Data model Studio Iqbalabs.
// Satu request dari client tumbuh menjadi satu project. Semua tahapnya
// (request masuk, proposal, dikerjakan, selesai) ada di dokumen yang sama,
// dan client mengaksesnya lewat `token` tanpa akun.

export type Lang = "id" | "en";

export type Stage =
  | "masuk" // baru dikirim client, AI belum selesai menganalisis
  | "review" // analisis AI siap, menunggu Rheva menentukan harga
  | "tanya" // Rheva mengirim pertanyaan ke client
  | "proposal" // proposal terkirim, menunggu jawaban client
  | "revisi" // client minta perubahan proposal
  | "disetujui" // client setuju, project belum dimulai
  | "berjalan" // sedang dikerjakan
  | "selesai" // sudah diserahterimakan
  | "ditolak"; // Rheva tidak mengambil request ini

export type Category =
  | "Website"
  | "Aplikasi web"
  | "Sistem internal"
  | "Aplikasi mobile"
  | "Integrasi"
  | "Lainnya";

export interface ClientInfo {
  name: string;
  email: string;
  org?: string;
  phone?: string;
  // Data untuk dokumen resmi (instansi)
  npwp?: string;
  address?: string;
  signer?: string; // pejabat yang menandatangani, mis. PPK
  signerTitle?: string;
}

export interface DocRecord {
  no?: string;
  date?: string; // YYYY-MM-DD
  note?: string;
}

export interface Brief {
  what: string;
  service?: string; // jenis layanan yang dipilih di form bertahap
  deadline?: string;
  budget?: string;
  lang: Lang;
}

export interface WorkItem {
  id: string;
  title: string;
  detail?: string;
  hours: number;
  milestone: number; // index ke milestones
  aiHours?: number; // estimasi awal AI, untuk perbandingan
  extra?: boolean; // ditambahkan lewat permintaan perubahan
}

export interface MilestonePlan {
  id: string;
  title: string;
}

export interface Analysis {
  source: "ai" | "contoh";
  model?: string;
  at: string;
  summary: string;
  category: Category;
  items: { title: string; detail: string; hours: number; milestone: number }[];
  milestones: string[];
  risks: { text: string; level: "tinggi" | "sedang" | "rendah" }[];
  questions: string[];
  outOfScope: string[];
  noteForRheva: string;
  clarity: "jelas" | "perlu_tanya";
  error?: string;
}

export interface Pricing {
  rate: number;
  contingencyPct: number;
  adjustment: number;
  adjustmentNote?: string;
  ppnPct: number;
  planId: string;
  items: WorkItem[];
  milestones: MilestonePlan[];
  // untuk setiap termin: setelah milestone ke berapa ditagih (null = saat disetujui)
  termTriggers: (number | null)[];
  summary: string;
  outOfScope: string[];
  weeks?: number; // perkiraan lama pengerjaan, dalam minggu
  clauses?: Clause[]; // ketentuan di proposal (revisi, perubahan, dst)
}

export interface Clause {
  title: string;
  body: string;
}

export interface ProposalSnapshot {
  version: number;
  number: string;
  sentAt: string;
  validUntil: string;
  title: string;
  summary: string;
  items: { title: string; detail?: string; hours: number; price: number }[];
  milestones: string[];
  outOfScope: string[];
  subtotal: number;
  ppn: number;
  ppnPct: number;
  total: number;
  terms: { label: string; pct: number; amount: number; trigger: number | null }[];
  weeks?: number;
  clauses?: Clause[];
  note?: string;
}

export type MilestoneStatus = "belum" | "jalan" | "selesai";

export interface Milestone {
  id: string;
  title: string;
  status: MilestoneStatus;
  estHours: number;
  startedAt?: string;
  doneAt?: string;
  target?: string;
}

export type PaymentStatus = "belum" | "ditagih" | "lunas";

export interface Payment {
  id: string;
  label: string;
  pct: number;
  amount: number;
  trigger: number | null; // index milestone; null = saat disetujui
  changeId?: string;
  status: PaymentStatus;
  invoiceNo?: string; // nomor invoice, mis. INV-2026-014, diberikan saat tagihan dikirim
  receiptNo?: string; // nomor kuitansi, diberikan saat pembayaran dicatat lunas (lama: dibentuk dari nomor invoice)
  dueAt?: string; // jatuh tempo
  invoicedAt?: string;
  clientMarkedAt?: string;
  clientNote?: string;
  paidAt?: string;
  paidAmount?: number;
}

export type ChangeStatus = "baru" | "dihitung" | "dikirim" | "disetujui" | "ditolak_client" | "dibatalkan";

export interface ChangeRequest {
  id: string;
  at: string;
  text: string;
  status: ChangeStatus;
  title?: string;
  hours?: number;
  aiHours?: number;
  aiNote?: string;
  amount?: number; // sudah termasuk PPN
  sentAt?: string;
  decidedAt?: string;
}

export type RevisionStatus = "baru" | "dikerjakan" | "selesai";

/** Permintaan revisi dari client atas satu tahap. */
export interface Revision {
  id: string;
  at: string;
  milestoneId: string;
  text: string;
  status: RevisionStatus;
  doneAt?: string;
}

export interface Update {
  id: string;
  at: string;
  milestoneId?: string;
  text: string;
  emailed?: boolean;
}

export interface HoursEntry {
  id: string;
  at: string;
  hours: number;
  note?: string;
  milestoneId?: string;
}

export interface Question {
  id: string;
  text: string;
  askedAt: string;
  answer?: string;
  answeredAt?: string;
}

export interface Expense {
  id: string;
  at: string;
  label: string;
  amount: number;
  category?: string; // mis. domain, hosting, tools, freelance
}

export interface Todo {
  id: string;
  text: string;
  due?: string; // YYYY-MM-DD, WIB
  projectId?: string;
  done: boolean;
  createdAt: string;
}

export interface Project {
  id: string;
  token: string;
  number: string;
  createdAt: string;
  updatedAt: string;
  stage: Stage;
  client: ClientInfo;
  brief: Brief;
  title: string;
  analysis?: Analysis;
  pricing?: Pricing;
  proposal?: ProposalSnapshot;
  proposalHistory?: ProposalSnapshot[];
  revisionNote?: { at: string; text: string };
  approval?: { at: string; name: string };
  rejection?: { at: string; reason: string };
  questions: Question[];
  milestones: Milestone[];
  payments: Payment[];
  changes: ChangeRequest[];
  revisions?: Revision[];
  updates: Update[];
  hours: HoursEntry[];
  docs?: Record<string, DocRecord>; // nomor dan tanggal dokumen, kunci dari lib/docs.ts
  notes?: string; // catatan pribadi Rheva, tidak pernah dilihat client
  source?: "form" | "manual"; // manual: dibuat Rheva sendiri dari dashboard
  agentRuns?: Record<string, AgentRun>; // hasil kerja AI pembantu untuk project ini (konsultan, penjaga perubahan)
  expenses?: Expense[]; // biaya yang kamu keluarkan untuk project ini, untuk menghitung margin
  startedAt?: string;
  finishedAt?: string;
  sample?: boolean;
}

export type Actor = "ai" | "rheva" | "client" | "sistem";

/** Hasil terakhir satu kali kerja AI, disimpan supaya tidak hilang saat halaman dibuka lagi. */
export interface AgentRun {
  at: string;
  data: unknown;
}

export interface Activity {
  id: string;
  agent?: string; // id AI pembantu kalau ini hasil kerjanya
  at: string;
  actor: Actor;
  text: string;
  projectId?: string;
  hold?: string; // kalau AI menahan sesuatu untuk Rheva
}

export interface OutboxEmail {
  id: string;
  at: string;
  to: string;
  subject: string;
  text: string;
  projectId?: string;
  kind: string;
  status: "terkirim" | "lokal" | "gagal";
  error?: string;
}

export interface PaymentPlan {
  id: string;
  label: string;
  splits: number[]; // persen, jumlahnya 100
}

// Isi landing page yang diatur dari dashboard.
export interface Bi {
  id: string;
  en: string;
}

export interface PriceTier {
  id: string;
  name: Bi;
  desc: Bi;
  from: number; // rupiah
  to: number; // 0 = tanpa batas atas
}

export interface SiteSettings {
  whatsapp: string; // angka saja, mis. 62812...; kosong = tombol chat disembunyikan
  priceShow: boolean;
  priceNote: Bi;
  tiers: PriceTier[];
}

// Isi yang bisa diubah Rheva dari dashboard tanpa menyentuh kode.
export interface EmailOverride {
  subject: string;
  text: string;
}

export interface CatalogItem {
  k: string;
  id: string;
  en: string;
  hid?: string; // keterangan singkat (hanya layanan)
  hen?: string;
}

export interface ContentSettings {
  /** Pilihan di form client. Daftar kosong = pakai bawaan (lib/catalog.ts). Anggaran dalam juta rupiah, max 0 = tanpa batas atas. */
  catalog: { services: CatalogItem[]; features: CatalogItem[]; budgets: { min: number; max: number }[] };
  /** Kunci "jenis.bahasa", mis. "proposal.id". Kosong atau tidak ada = pakai bawaan. */
  emails: Record<string, EmailOverride>;
  /** Ketentuan bawaan untuk proposal baru. Daftar kosong = pakai bawaan kode. */
  clauses: { id: Clause[]; en: Clause[] };
}

export interface BusinessInfo {
  name: string; // nama yang tampil di dokumen
  address: string;
  npwp: string;
  phone: string;
  signoff: string; // penutup email, mis. "Rheva\nIqbalabs"
}

export interface IntakeSettings {
  open: boolean; // false = form kebutuhan ditutup, landing menampilkan pesan
  closedNote: Bi;
}

export interface Settings {
  site: SiteSettings;
  todos: Todo[];
  intake: IntakeSettings;
  content: ContentSettings;
  business: BusinessInfo;
  rate: number;
  contingencyPct: number;
  ppnPct: number;
  weeklyCapacity: number;
  monthlyTarget: number;
  proposalValidDays: number;
  revisionLimit: number; // revisi gratis per tahap; 0 = tanpa batas
  invoiceDueDays: number; // jatuh tempo tagihan, dalam hari setelah dikirim
  plans: PaymentPlan[];
  defaultPlanId: string;
  bank: { name: string; account: string; holder: string };
  notifyEmail: string;
  ai: {
    autoAnalyze: boolean;
    autoAck: boolean;
    autoEstimateChanges: boolean;
    draftUpdates: boolean;
    notes: string; // tambahan instruksi untuk analis AI
    agents?: Record<string, { on: boolean; instruction: string }>; // AI pembantu (administrasi dan Ruang rancang): aktif atau tidak, dan instruksi tambahan
    runs?: Record<string, AgentRun>; // hasil terakhir AI yang bekerja lintas project (keuangan, pemantau progres)
  };
  counter: { year: number; n: number }; // hitungan lama nomor proposal, hanya dibaca sekali untuk melanjutkan urutan
  numbering: Numbering; // Pengaturan > Penomoran
}

/** Satu baris di buku nomor: nomor urut yang pernah diterbitkan, tidak pernah dipakai ulang. */
export interface SeqEntry {
  series: string; // "surat" kalau nomor urut bersama, selain itu jenis dokumennya
  period: string; // "2026", "2026-12", atau "semua"
  n: number;
  at: string;
  number: string; // nomor lengkap seperti yang dicetak
  kind: NumKind | "penanda"; // penanda = batas bawah dari "nomor berikutnya", bukan dokumen
  projectId?: string;
  title?: string; // judul project atau keterangan singkat
  voided?: boolean; // ditandai batal; nomornya tetap tidak dipakai lagi
}

export interface CustomInvoiceItem {
  title: string;
  detail?: string;
  amount: number;
}

export interface CustomInvoice {
  id: string;
  token: string;
  number: string;
  lang: Lang;
  clientName: string;
  clientOrg?: string;
  clientAddress?: string;
  clientNpwp?: string;
  title: string;
  items: CustomInvoiceItem[];
  ppnPct: number;
  subtotal: number;
  ppn: number;
  total: number;
  status: "ditagih" | "lunas";
  issuedAt: string;
  dueAt?: string;
  paidAt?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Db {
  projects: Project[];
  activity: Activity[];
  outbox: OutboxEmail[];
  settings: Settings;
  customInvoices?: CustomInvoice[];
  seq?: SeqEntry[];
  designs?: Record<string, DesignState>; // Ruang rancang per project (store.getDesign)
}
