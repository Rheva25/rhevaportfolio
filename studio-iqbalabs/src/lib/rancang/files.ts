// Berkas keluaran Ruang rancang: merapikan hasil Penyusun akhir, menyimpan versi, dan membuat zip.
// Hanya impor tipe, supaya bisa diuji langsung dengan node --test.
import type { DbKind, DesignFile, DesignState } from "./types";

const TAHAP = /^tahap-(\d{1,2})\.md$/;

/** Nama berkas yang diizinkan, atau null kalau harus dibuang. "Tahap 1.md" → "tahap-1.md". */
function cleanName(raw: string): string | null {
  const n = raw.trim();
  if (n === "AGENTS.md" || n === "CLAUDE.md") return n;
  const low = n.toLowerCase().replace(/\s+/g, "-");
  if (TAHAP.test(low) || low === "firestore.rules" || low === "storage.rules") return low;
  return null;
}

const rank = (name: string) => {
  if (name === "AGENTS.md") return [0, 0];
  if (name === "CLAUDE.md") return [1, 0];
  const t = TAHAP.exec(name);
  if (t) return [2, Number(t[1])];
  return [3, name === "firestore.rules" ? 0 : 1];
};

/**
 * Merapikan berkas dari Penyusun akhir: hanya AGENTS.md, CLAUDE.md, tahap-N.md, dan rules Firebase (kalau stack Firebase).
 * CLAUDE.md selalu berisi "@AGENTS.md". Tanpa AGENTS.md dianggap gagal.
 */
export function finalizeFiles(files: DesignFile[], db: DbKind): DesignFile[] {
  const byName = new Map<string, DesignFile>();
  for (const f of files) {
    const name = cleanName(f.name);
    if (!name || name === "CLAUDE.md") continue;
    if (name.endsWith(".rules") && db !== "firebase") continue;
    byName.set(name, { name, content: f.content });
  }
  if (!byName.has("AGENTS.md")) throw new Error("Penyusun akhir tidak menulis AGENTS.md, coba ulang");
  byName.set("CLAUDE.md", { name: "CLAUDE.md", content: "@AGENTS.md\n" });
  return [...byName.values()].sort((a, b) => {
    const [x1, y1] = rank(a.name);
    const [x2, y2] = rank(b.name);
    return x1 - x2 || y1 - y2;
  });
}

/** Berkas baru jadi versi terbaru; yang sebelumnya disimpan di versions (terbaru dulu, maksimal keep). */
export function pushVersion(state: DesignState, list: DesignFile[], at: string, keep = 5): DesignState {
  const versions = state.files ? [state.files, ...state.versions].slice(0, keep) : state.versions;
  return { ...state, files: { at, list }, versions };
}

// ---------- Zip (metode store, tanpa kompresi, tanpa dependensi) ----------

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Satu berkas zip berisi semua berkas (nama UTF-8). */
export function zipFiles(files: DesignFile[], when: Date = new Date()): Uint8Array {
  const enc = new TextEncoder();
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1);
  const date = ((when.getFullYear() - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = enc.encode(f.content);
    const crc = crc32(data);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true);
    lh.setUint16(4, 20, true);
    lh.setUint16(6, 0x0800, true); // nama UTF-8
    lh.setUint16(8, 0, true); // store
    lh.setUint16(10, time, true);
    lh.setUint16(12, date, true);
    lh.setUint32(14, crc, true);
    lh.setUint32(18, data.length, true);
    lh.setUint32(22, data.length, true);
    lh.setUint16(26, name.length, true);
    lh.setUint16(28, 0, true);
    const local = concat([new Uint8Array(lh.buffer), name, data]);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true);
    ch.setUint16(4, 20, true);
    ch.setUint16(6, 20, true);
    ch.setUint16(8, 0x0800, true);
    ch.setUint16(10, 0, true);
    ch.setUint16(12, time, true);
    ch.setUint16(14, date, true);
    ch.setUint32(16, crc, true);
    ch.setUint32(20, data.length, true);
    ch.setUint32(24, data.length, true);
    ch.setUint16(28, name.length, true);
    ch.setUint32(42, offset, true);
    centrals.push(concat([new Uint8Array(ch.buffer), name]));
    locals.push(local);
    offset += local.length;
  }
  const cd = concat(centrals);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, cd.length, true);
  end.setUint32(16, offset, true);
  return concat([...locals, cd, new Uint8Array(end.buffer)]);
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of parts) {
    out.set(p, i);
    i += p.length;
  }
  return out;
}
