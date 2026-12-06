// Format nomor dokumen (Pengaturan > Penomoran). Murni, tanpa akses server, supaya pratinjau di browser
// dan nomor yang diterbitkan server dihitung dengan aturan yang sama.

export type NumKind = "proposal" | "invoice" | "kuitansi" | "penawaran" | "negosiasi" | "laporan" | "addendum" | "bap" | "bast" | "custom";
export type Reset = "tahun" | "bulan" | "tidak";

export interface NumKindCfg {
  /** Isi token {KODE}. */
  code: string;
  format: string;
  /** Jumlah digit {NO}, diisi nol di depan. */
  digits: number;
  /** Kapan nomor urut kembali ke 1 (kalau tidak memakai nomor urut bersama). */
  reset: Reset;
}

export interface Numbering {
  /** Satu nomor urut untuk semua surat keluar, seperti buku agenda surat. */
  shared: boolean;
  sharedReset: Reset;
  kinds: Record<NumKind, NumKindCfg>;
}

export const NUM_KINDS: { k: NumKind; label: string; when: string }[] = [
  { k: "proposal", label: "Proposal", when: "Terbit saat proposal pertama kali dikirim. Jadi nomor project." },
  { k: "invoice", label: "Invoice", when: "Terbit saat tagihan termin dikirim" },
  { k: "kuitansi", label: "Kuitansi", when: "Terbit saat pembayaran dicatat lunas" },
  { k: "penawaran", label: "Surat penawaran", when: "Dokumen tahap 1" },
  { k: "negosiasi", label: "BA negosiasi", when: "Dokumen tahap 2" },
  { k: "laporan", label: "Laporan kemajuan", when: "Dokumen tahap 5" },
  { k: "addendum", label: "Addendum", when: "Satu per permintaan perubahan" },
  { k: "bap", label: "BA pemeriksaan", when: "Dokumen tahap 6" },
  { k: "bast", label: "BAST", when: "Dokumen tahap 6" },
  { k: "custom", label: "Custom invoice", when: "Kalau nomornya dikosongkan waktu membuat custom invoice" },
];

export const TOKENS: { t: string; d: string }[] = [
  { t: "{NO}", d: "nomor urut" },
  { t: "{TAHUN}", d: "2026" },
  { t: "{TH}", d: "26" },
  { t: "{BULAN}", d: "12" },
  { t: "{ROMAWI}", d: "bulan romawi, XII" },
  { t: "{KODE}", d: "kode dokumen" },
  { t: "{PROYEK}", d: "nomor project" },
  { t: "{KE}", d: "termin atau perubahan ke berapa" },
  { t: "{KLIEN}", d: "singkatan client" },
];

const k = (code: string, format: string, digits = 3, reset: Reset = "tahun"): NumKindCfg => ({ code, format, digits, reset });

/** Bawaan = format yang dipakai sebelum ada halaman Penomoran, supaya tidak ada yang tiba-tiba berubah. */
export const DEFAULT_NUMBERING: Numbering = {
  shared: false,
  sharedReset: "tahun",
  kinds: {
    proposal: k("IQ", "{KODE}-{TAHUN}-{NO}"),
    invoice: k("INV", "{KODE}-{TAHUN}-{NO}"),
    kuitansi: k("KW", "{KODE}-{TAHUN}-{NO}"),
    penawaran: k("SP", "{KODE}/{PROYEK}"),
    negosiasi: k("BAN", "{KODE}/{PROYEK}"),
    laporan: k("LK", "{KODE}/{PROYEK}"),
    addendum: k("ADD", "{KODE}/{PROYEK}/{KE}"),
    bap: k("BAP", "{KODE}/{PROYEK}"),
    bast: k("BAST", "{KODE}/{PROYEK}"),
    custom: k("INV-EXT", "{KODE}-{TAHUN}-{NO}"),
  },
};

const RESETS: Reset[] = ["tahun", "bulan", "tidak"];
const isReset = (v: unknown): v is Reset => RESETS.includes(v as Reset);

/** Menggabungkan pengaturan tersimpan dengan bawaan; nilai yang rusak diganti bawaan. */
export function normalizeNumbering(v: Partial<Numbering> | undefined): Numbering {
  const out = structuredClone(DEFAULT_NUMBERING);
  if (!v) return out;
  out.shared = Boolean(v.shared);
  if (isReset(v.sharedReset)) out.sharedReset = v.sharedReset;
  for (const { k: kind } of NUM_KINDS) {
    const c = v.kinds?.[kind];
    if (!c) continue;
    const d = out.kinds[kind];
    out.kinds[kind] = {
      code: typeof c.code === "string" ? c.code.trim().slice(0, 20) : d.code,
      format: typeof c.format === "string" && c.format.trim() ? c.format.trim().slice(0, 80) : d.format,
      digits: Math.max(1, Math.min(6, Math.round(Number(c.digits)) || d.digits)),
      reset: isReset(c.reset) ? c.reset : d.reset,
    };
  }
  return out;
}

export const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/** Tahun dan bulan menurut WIB. */
export function wib(d: Date = new Date()) {
  const [y, m] = d.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }).split("-").map(Number);
  return { y, m };
}

export function periodOf(reset: Reset, d: Date = new Date()): string {
  const { y, m } = wib(d);
  return reset === "tahun" ? String(y) : reset === "bulan" ? `${y}-${String(m).padStart(2, "0")}` : "semua";
}

export const usesSeq = (format: string) => /\{NO\}/i.test(format);

/** Seri nomor urut yang dipakai satu jenis dokumen: seri bersama atau seri jenis itu sendiri. */
export function seriesOf(n: Numbering, kind: NumKind): { series: string; reset: Reset } {
  return n.shared ? { series: "surat", reset: n.sharedReset } : { series: kind, reset: n.kinds[kind].reset };
}

/** Singkatan client untuk {KLIEN}: huruf/angka pertama tiap kata, atau 3 huruf pertama kalau satu kata. */
export function clientCode(name: string): string {
  const words = name.toUpperCase().replace(/[^A-Z0-9 ]+/g, " ").split(/\s+/).filter(Boolean);
  if (!words.length) return "X";
  if (words.length === 1) return words[0].slice(0, 3);
  return words.map((w) => w[0]).join("").slice(0, 6);
}

export interface NumVars {
  n?: number;
  project?: string;
  ke?: number;
  client?: string;
  date?: Date;
}

export function renderNumber(cfg: NumKindCfg, v: NumVars): string {
  const { y, m } = wib(v.date);
  const map: Record<string, string> = {
    NO: v.n === undefined ? "?" : String(v.n).padStart(cfg.digits, "0"),
    TAHUN: String(y),
    TH: String(y).slice(-2),
    BULAN: String(m).padStart(2, "0"),
    ROMAWI: ROMAN[m - 1],
    KODE: cfg.code,
    PROYEK: v.project ?? "",
    KE: v.ke === undefined ? "" : String(v.ke),
    KLIEN: v.client ?? "",
  };
  const out = cfg.format.replace(/\{([A-Za-z]+)\}/g, (all, t: string) => map[t.toUpperCase()] ?? all);
  // Token yang kosong (mis. {KE} tanpa perubahan) jangan meninggalkan pemisah dobel atau di ujung.
  return out.replace(/([/.\-_])\1+/g, "$1").replace(/^[/.\-_\s]+|[/.\-_\s]+$/g, "");
}

/**
 * Membaca nomor urut dari nomor yang sudah ada dengan format ini pada periode yang sama.
 * Dipakai sekali saja waktu seri baru pertama kali dipakai, supaya hitungan nyambung dengan nomor lama.
 */
export function seqFrom(cfg: NumKindCfg, number: string, date: Date = new Date()): number {
  const esc = (s: string) => s.replace(/[.*+?^$()|[\]\\]/g, "\\$&");
  const { y, m } = wib(date);
  const fixed: Record<string, string> = {
    TAHUN: String(y),
    TH: String(y).slice(-2),
    BULAN: String(m).padStart(2, "0"),
    ROMAWI: ROMAN[m - 1],
    KODE: esc(cfg.code),
  };
  let src = "";
  let last = 0;
  const re = /\{([A-Za-z]+)\}/g;
  for (let x = re.exec(cfg.format); x; x = re.exec(cfg.format)) {
    src += esc(cfg.format.slice(last, x.index));
    const t = x[1].toUpperCase();
    src += t === "NO" ? "(\\d+)" : fixed[t] ?? ".*?";
    last = x.index + x[0].length;
  }
  src += esc(cfg.format.slice(last));
  if (!src.includes("(\\d+)")) return 0;
  const hit = new RegExp(`^${src}$`).exec(number.trim());
  return hit ? Number(hit[1]) || 0 : 0;
}

/** Nomor sementara untuk request yang belum dikirimi proposal; tidak memakai nomor urut. */
export const isProvisional = (no: string) => /^REQ-/.test(no);
