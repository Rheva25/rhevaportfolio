// Data Ruang rancang (per project). Tanpa impor runtime, supaya dipakai server, halaman, dan test.

export type MemberId = "lg" | "db" | "ux" | "km" | "pe";
export type DbKind = "mysql" | "firebase";

export interface Stack {
  framework: string;
  db: DbKind;
  auth: string;
  hosting: string;
  storage: string;
}

export interface BriefItem {
  title: string;
  detail: string;
  hours: number;
  /** Indeks ke `milestones` di rangkuman. */
  milestone: number;
}

/** Rangkuman ide yang disusun PM dan bisa diubah Rheva. Selalu lengkap, bukan selisih. */
export interface DesignBrief {
  stack: Stack;
  goal: string;
  users: string[];
  must: string[];
  later: string[];
  flows: string[];
  rules: string[];
  open: string[];
  milestones: string[];
  items: BriefItem[];
  outOfScope: string[];
}

export interface ChatMsg {
  role: "rheva" | "pm";
  text: string;
  at: string;
}

export interface LogicQuestion {
  id: string;
  text: string;
}

export interface MemberRun {
  at: string;
  model: string;
  markdown: string;
  /** Versi yang sudah diubah Rheva; anggota berikutnya memakai ini kalau ada. */
  edited?: string;
  editedAt?: string;
  questions?: LogicQuestion[];
}

export interface DesignFile {
  name: string;
  content: string;
}

export interface DesignState {
  chat: ChatMsg[];
  brief?: DesignBrief;
  briefAt?: string;
  briefBy?: "pm" | "rheva";
  /** Jawaban Rheva atas pertanyaan logika, kunci = id pertanyaan. Teks pertanyaannya ikut disimpan supaya
   * jawaban tetap terkirim walaupun LG diulang dan pertanyaan itu tidak muncul lagi. */
  answers: Record<string, { q: string; a: string }>;
  runs: Partial<Record<MemberId, MemberRun>>;
  files?: { at: string; list: DesignFile[] };
  versions: { at: string; list: DesignFile[] }[];
}
