import type { Activity, CustomInvoice, OutboxEmail, Project, SeqEntry, Settings } from "../types";
import type { DesignState } from "../rancang/types";

export interface Store {
  mode: "lokal" | "firestore" | "mysql";
  listProjects(): Promise<Project[]>;
  getProject(id: string): Promise<Project | null>;
  getProjectByToken(token: string): Promise<Project | null>;
  saveProject(p: Project): Promise<void>;
  /** Menghapus project beserta aktivitas, email terkirim, dan ruang rancangnya. */
  deleteProjects(ids: string[]): Promise<void>;
  /** Ruang rancang satu project, disimpan terpisah dari project supaya daftar project tetap ringan. */
  getDesign(projectId: string): Promise<DesignState | null>;
  saveDesign(projectId: string, d: DesignState): Promise<void>;
  /** Menghapus aktivitas dan email terkirim yang tidak terkait project mana pun (mis. "Mengubah pengaturan"). */
  deleteLooseRecords(): Promise<void>;
  /** Menghapus seluruh riwayat aktivitas dan/atau seluruh arsip email terkirim, termasuk milik project yang masih ada. */
  clearLogs(opts: { activity: boolean; outbox: boolean }): Promise<void>;
  listActivity(limit?: number): Promise<Activity[]>;
  addActivity(a: Activity): Promise<void>;
  listOutbox(limit?: number): Promise<OutboxEmail[]>;
  addOutbox(e: OutboxEmail): Promise<void>;
  getSettings(): Promise<Settings>;
  saveSettings(s: Settings): Promise<void>;
  /** Menaikkan nomor urut proposal tahun berjalan dan mengembalikan nomor baru. Lama: sekarang lewat buku nomor. */
  nextNumber(): Promise<string>;
  /** Nomor urut proposal terbesar dari cara lama (tabel studio_numbers / settings.counter), untuk melanjutkan urutan. */
  legacyProposalMax(year: number): Promise<number>;
  /**
   * Buku nomor: mengambil nomor urut berikutnya (paling kecil floor + 1) di satu seri dan periode, lalu mencatatnya.
   * Aman dipanggil bersamaan; nomor yang sudah tercatat tidak pernah dipakai lagi.
   */
  issueSeq(series: string, period: string, floor: number, build: (n: number) => Omit<SeqEntry, "series" | "period" | "n">): Promise<SeqEntry>;
  /** Nomor urut terbesar yang sudah tercatat di satu seri dan periode (0 kalau belum ada). */
  peekSeq(series: string, period: string): Promise<number>;
  listSeq(limit?: number): Promise<SeqEntry[]>;
  voidSeq(series: string, period: string, n: number, voided: boolean): Promise<void>;
  /** Mengatur nomor berikutnya: catatan dengan nomor >= next dihapus, lalu dipasang penanda next - 1 kalau perlu. */
  setSeqNext(series: string, period: string, next: number): Promise<void>;
  listCustomInvoices(): Promise<CustomInvoice[]>;
  getCustomInvoice(id: string): Promise<CustomInvoice | null>;
  getCustomInvoiceByToken(token: string): Promise<CustomInvoice | null>;
  saveCustomInvoice(inv: CustomInvoice): Promise<void>;
  deleteCustomInvoice(id: string): Promise<void>;
}
