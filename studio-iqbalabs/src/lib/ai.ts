import "server-only";
import { budgetLabel } from "./budget";
import { z } from "zod";
import { aiConfigured, errorText, generate, modelName } from "./llm";
import { getStore } from "./store";
import type { Analysis, Category, Milestone, Project } from "./types";

// Staf AI. AI membaca kebutuhan, memperkirakan jam kerja, dan menulis draf.
// AI tidak menentukan harga dan tidak menyentuh urusan uang.

export { aiConfigured } from "./llm";
export const MODEL_NAME = modelName;

const CATEGORIES = ["Website", "Aplikasi web", "Sistem internal", "Aplikasi mobile", "Integrasi", "Lainnya"] as const;

const AnalysisSchema = z.object({
  title: z.string().describe("Judul project yang singkat, maksimal 6 kata, dalam bahasa client"),
  summary: z.string().describe("2-3 kalimat ringkasan apa yang akan dibuat, dalam bahasa client, kalimat biasa tanpa jargon pemasaran"),
  category: z.enum(CATEGORIES),
  milestones: z.array(z.string()).describe("3 sampai 5 tahap kerja berurutan, dalam bahasa client"),
  items: z
    .array(
      z.object({
        title: z.string().describe("Nama pekerjaan yang dimengerti client, dalam bahasa client"),
        detail: z.string().describe("Satu kalimat pendek penjelas, dalam bahasa client"),
        hours: z.number().describe("Estimasi jam kerja coding untuk satu developer, tanpa cadangan risiko"),
        milestone: z.number().int().describe("Nomor indeks tahap (mulai dari 0) tempat pekerjaan ini dikerjakan"),
      }),
    )
    .describe("4 sampai 10 pekerjaan"),
  risks: z
    .array(z.object({ text: z.string().describe("Dalam bahasa Indonesia, untuk Rheva"), level: z.enum(["tinggi", "sedang", "rendah"]) }))
    .describe("Hal yang bisa membuat estimasi meleset"),
  questions: z.array(z.string()).describe("Pertanyaan untuk client yang jawabannya mengubah harga. Kosongkan kalau kebutuhannya sudah cukup jelas. Dalam bahasa client"),
  outOfScope: z.array(z.string()).describe("Hal yang tidak termasuk dalam harga, dalam bahasa client"),
  noteForRheva: z.string().describe("Catatan singkat untuk Rheva dalam bahasa Indonesia: asumsi yang dipakai, dan apa yang perlu dicek"),
  clarity: z.enum(["jelas", "perlu_tanya"]),
});

const SYSTEM = `Kamu adalah analis kebutuhan di Iqbalabs, studio software milik Rheva. Rheva bekerja sendiri: ia merancang aplikasinya, membangunnya dengan bantuan alat AI coding, dan memeriksa semua kodenya sendiri. Stack bawaannya Next.js, TypeScript, React, Tailwind CSS, MySQL, dan Vercel; sebagian project memakai Firebase. Kliennya sekolah, instansi, dan usaha kecil-menengah di Indonesia.

Tugasmu: baca kebutuhan yang dikirim client, lalu susun rancangan pekerjaan untuk proposal.

Aturan:
- Estimasi jam untuk satu orang yang menulis kodenya sendiri. Jangan menambahkan cadangan risiko; cadangan dihitung terpisah oleh sistem.
- Jangan menulis harga atau rupiah. Harga ditentukan oleh Rheva.
- Pecah pekerjaan menjadi bagian yang dimengerti client (misalnya "Panel admin", "Pendaftaran antrean online"), bukan istilah teknis.
- Sertakan pekerjaan rancangan di awal dan uji coba serta serah terima di akhir.
- Tulis judul, ringkasan, nama pekerjaan, tahap, pertanyaan, dan daftar yang tidak termasuk dalam bahasa yang dipakai client (lihat kolom bahasa). Risiko dan catatan untuk Rheva selalu dalam bahasa Indonesia.
- Gaya bahasa: kalimat biasa, jelas, tanpa slogan dan tanpa kata-kata pemasaran.
- Kalau ada hal penting yang tidak disebut dan sangat memengaruhi jumlah pekerjaan, tulis sebagai pertanyaan. Maksimal 4 pertanyaan.`;

/** Instruksi dasar ditambah catatan dari Pengaturan > Instruksi AI. */
async function systemPrompt(): Promise<string> {
  const notes = (await getStore().getSettings()).ai.notes?.trim();
  return notes ? `${SYSTEM}\n\nCatatan tambahan dari Rheva (ikuti, tetapi jangan melanggar aturan di atas):\n${notes}` : SYSTEM;
}

function briefText(p: Project, extra?: string) {
  return [
    `Bahasa client: ${p.brief.lang === "en" ? "Inggris" : "Indonesia"}`,
    `Nama: ${p.client.name}`,
    p.client.org ? `Instansi/usaha: ${p.client.org}` : "",
    `Kebutuhan:\n${p.brief.what}`,
    p.brief.deadline ? `Kapan dibutuhkan: ${p.brief.deadline}` : "",
    p.brief.budget ? `Perkiraan anggaran dari client: ${budgetLabel(p.brief.budget, "id")} (jangan dipakai untuk menentukan jam; tulis di noteForRheva kalau cakupannya jelas tidak muat)` : "",
    ...p.questions.filter((q) => q.answer).map((q) => `Pertanyaan Rheva: ${q.text}\nJawaban client: ${q.answer}`),
    extra ?? "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export async function analyzeRequest(p: Project): Promise<Analysis & { title: string }> {
  if (!aiConfigured()) return sampleAnalysis(p);
  try {
    const res = await generate(AnalysisSchema, { system: await systemPrompt(), user: briefText(p), effort: "high", maxTokens: 16000 });
    const o = res.data;
    const nM = Math.max(1, o.milestones.length);
    return {
      source: "ai",
      model: res.model,
      at: new Date().toISOString(),
      title: o.title,
      summary: o.summary,
      category: o.category as Category,
      milestones: o.milestones.length ? o.milestones : ["Pengerjaan"],
      items: o.items.map((it) => ({
        title: it.title,
        detail: it.detail,
        hours: Math.max(1, Math.round(it.hours)),
        milestone: Math.min(nM - 1, Math.max(0, Math.round(it.milestone))),
      })),
      risks: o.risks,
      questions: o.questions,
      outOfScope: o.outOfScope,
      noteForRheva: o.noteForRheva,
      clarity: o.clarity,
    };
  } catch (e) {
    const fallback = sampleAnalysis(p);
    return { ...fallback, error: errorText(e) };
  }
}

const UpdateSchema = z.object({ text: z.string() });

/** Draf kabar untuk client saat satu tahap berubah status. */
export async function draftUpdate(p: Project, m: Milestone, kind: "mulai" | "selesai", notes: string): Promise<string> {
  const next = p.milestones[p.milestones.findIndex((x) => x.id === m.id) + 1];
  const en = p.brief.lang === "en";
  if (!aiConfigured()) {
    if (kind === "mulai") return en ? `I’ve started on ${m.title.toLowerCase()}.${notes ? " " + notes : ""}` : `Saya mulai mengerjakan ${m.title.toLowerCase()}.${notes ? " " + notes : ""}`;
    return en
      ? `${m.title} is finished.${notes ? " " + notes : ""}${next ? ` Next I’m moving on to ${next.title.toLowerCase()}.` : ""}`
      : `${m.title} sudah selesai.${notes ? " " + notes : ""}${next ? ` Berikutnya saya lanjut ke ${next.title.toLowerCase()}.` : ""}`;
  }
  try {
    const res = await generate(UpdateSchema, {
      system: `Kamu menulis kabar singkat untuk client atas nama Rheva, developer yang bekerja sendiri. Tulis sebagai Rheva (orang pertama, "saya"), 2-3 kalimat, bahasa sehari-hari yang sopan, sapa client dengan "Anda". Jangan menyebut AI. Jangan menyebut uang atau tagihan. Jangan memakai salam pembuka atau penutup. Tulis dalam bahasa ${en ? "Inggris" : "Indonesia"}.`,
      user: `Project: ${p.title}\nTahap: ${m.title}\nStatus: ${kind === "mulai" ? "baru dimulai" : "baru selesai"}\n${next ? `Tahap berikutnya: ${next.title}\n` : "Ini tahap terakhir.\n"}Catatan Rheva: ${notes || "(tidak ada)"}`,
      effort: "low",
      maxTokens: 4000,
    });
    return res.data.text.trim() || "";
  } catch {
    return draftUpdateOffline(p, m, kind, notes, next?.title);
  }
}

function draftUpdateOffline(p: Project, m: Milestone, kind: "mulai" | "selesai", notes: string, next?: string) {
  const en = p.brief.lang === "en";
  if (kind === "mulai") return en ? `I’ve started on ${m.title.toLowerCase()}. ${notes}`.trim() : `Saya mulai mengerjakan ${m.title.toLowerCase()}. ${notes}`.trim();
  return en ? `${m.title} is finished. ${notes}${next ? ` Next: ${next.toLowerCase()}.` : ""}`.trim() : `${m.title} sudah selesai. ${notes}${next ? ` Berikutnya ${next.toLowerCase()}.` : ""}`.trim();
}

const ChangeSchema = z.object({
  title: z.string().describe("Nama singkat perubahan, 2-6 kata, dalam bahasa client"),
  hours: z.number().describe("Estimasi jam tambahan untuk satu developer, tanpa cadangan risiko"),
  note: z.string().describe("Catatan untuk Rheva dalam bahasa Indonesia: apa yang terdampak, asumsi"),
});

export async function estimateChange(p: Project, text: string): Promise<{ title: string; hours: number; note: string; source: "ai" | "contoh" }> {
  if (!aiConfigured()) return { ...guessChange(text), source: "contoh" };
  try {
    const scope = (p.pricing?.items ?? []).map((i) => `- ${i.title} (${i.hours} jam)`).join("\n");
    const res = await generate(ChangeSchema, { system: await systemPrompt(), user: `Project yang sedang berjalan: ${p.title}\nBahasa client: ${p.brief.lang === "en" ? "Inggris" : "Indonesia"}\nPekerjaan yang sudah disepakati:\n${scope}\n\nClient meminta perubahan berikut. Perkirakan jam tambahan di luar pekerjaan yang sudah disepakati:\n"${text}"`, effort: "medium", maxTokens: 8000 });
    const o = res.data;
    return { title: o.title, hours: Math.max(1, Math.round(o.hours)), note: o.note, source: "ai" };
  } catch (e) {
    return { ...guessChange(text), note: `Estimasi otomatis gagal (${errorText(e)}). Angka ini tebakan kasar, cek ulang.`, source: "contoh" };
  }
}

// ---------- Cadangan tanpa API key ----------
// Dipakai saat ANTHROPIC_API_KEY belum diatur, supaya alurnya tetap bisa dicoba.
// Hasilnya ditandai "contoh" di dashboard.

const FILLER =
  /^(?:(?:tolong|mohon|minta|bisa|boleh|kami|saya|kita|aku|perlu|butuh|mau|ingin|pengen|dibuatkan|buatkan|bikin|membuat|dibantu|bantu|please|we|i|would|like|need|want|to|could|you|can|a|an|the|our|my)\s+)+/i;

/** Judul pendek dari kalimat client: buang kata pengantar, potong di batas kata. */
export function shortTitle(text: string, maxChars = 52, fallback = "Project baru"): string {
  let t = text.replace(/\s+/g, " ").trim().split(/[.,:;!?\n]/)[0].trim();
  t = t.replace(FILLER, "");
  const parts = t.split(/\s+(?:dan|serta|and|plus)\s+/i);
  if (parts[0].split(" ").length >= 3) t = parts[0];
  if (t.length > maxChars) {
    t = t.slice(0, maxChars + 1);
    t = t.slice(0, t.lastIndexOf(" ") > 12 ? t.lastIndexOf(" ") : maxChars);
  }
  const tail = /\s+(?:dengan|untuk|yang|bisa|dapat|agar|supaya|di|ke|dari|secara|with|for|that|which|can|to|of|on|so)$/i;
  while (tail.test(t)) t = t.replace(tail, "").trim();
  return t.length > 3 ? t[0].toUpperCase() + t.slice(1) : fallback;
}

function guessChange(text: string) {
  const words = text.split(/\s+/).length;
  const hours = Math.min(40, Math.max(4, Math.round(words / 4)));
  const title = shortTitle(text, 48, "Perubahan");
  return { title, hours, note: "Estimasi kasar tanpa AI (API key belum diatur). Cek ulang jamnya." };
}

const RULES: { re: RegExp; id: [string, string]; en: [string, string]; h: number; m: number }[] = [
  { re: /login|akun|masuk|hak akses|role|pengguna|user/i, id: ["Login dan hak akses", "Akun untuk staf dengan peran berbeda"], en: ["Login and access levels", "Staff accounts with different roles"], h: 10, m: 1 },
  { re: /admin|kelola|cms|dashboard/i, id: ["Panel admin", "Untuk mengelola data dan isi"], en: ["Admin panel", "For managing data and content"], h: 18, m: 1 },
  { re: /jadwal|booking|reservasi|antre|antri|janji/i, id: ["Jadwal dan pemesanan", "Pemesanan slot oleh pengguna"], en: ["Scheduling and booking", "Users book a slot online"], h: 18, m: 1 },
  { re: /daftar|pendaftaran|registrasi|formulir|form/i, id: ["Pendaftaran online", "Formulir dengan validasi dan notifikasi"], en: ["Online registration", "Forms with validation and notifications"], h: 12, m: 1 },
  { re: /data|pendataan|pegawai|siswa|anggota|inventaris|stok/i, id: ["Pendataan dan pencarian", "Tambah, ubah, cari, dan saring data"], en: ["Records and search", "Add, edit, search and filter records"], h: 16, m: 1 },
  { re: /laporan|rekap|report|ekspor|excel|pdf|grafik/i, id: ["Laporan dan ekspor", "Rekap dan unduh ke Excel atau PDF"], en: ["Reports and export", "Summaries with Excel or PDF download"], h: 12, m: 2 },
  { re: /bayar|pembayaran|payment|tagihan|invoice|kasir/i, id: ["Pembayaran", "Pencatatan dan konfirmasi pembayaran"], en: ["Payments", "Recording and confirming payments"], h: 16, m: 2 },
  { re: /arsip|dokumen|surat|upload|unggah|file/i, id: ["Arsip dokumen", "Unggah, simpan, dan cari dokumen"], en: ["Document archive", "Upload, store and find documents"], h: 14, m: 1 },
  { re: /notifikasi|whatsapp|wa\b|email|pengingat/i, id: ["Notifikasi", "Pemberitahuan lewat email atau WhatsApp"], en: ["Notifications", "Alerts by email or WhatsApp"], h: 8, m: 2 },
  { re: /website|profil|landing|company|halaman/i, id: ["Halaman profil dan informasi", "Beranda, profil, layanan, dan kontak"], en: ["Profile and information pages", "Home, about, services and contact"], h: 14, m: 1 },
  { re: /mobile|android|ios|aplikasi hp|apk/i, id: ["Tampilan untuk HP", "Dioptimalkan untuk layar ponsel"], en: ["Mobile layout", "Optimised for phone screens"], h: 10, m: 2 },
];

function sampleAnalysis(p: Project): Analysis & { title: string } {
  const en = p.brief.lang === "en";
  const t = p.brief.what;
  const items: Analysis["items"] = [
    { title: en ? "Requirements and page plan" : "Kebutuhan dan rancangan halaman", detail: en ? "Agreeing the page list and flows" : "Menyepakati daftar halaman dan alur", hours: 6, milestone: 0 },
  ];
  for (const r of RULES) if (r.re.test(t)) items.push({ title: (en ? r.en : r.id)[0], detail: (en ? r.en : r.id)[1], hours: r.h, milestone: r.m });
  if (items.length < 3) items.push({ title: en ? "Main features" : "Fitur utama", detail: en ? "As described in the request" : "Sesuai kebutuhan yang dikirim", hours: 24, milestone: 1 });
  items.push({ title: en ? "Testing and handover" : "Uji coba dan serah terima", detail: en ? "Testing with your team, then going live" : "Uji coba bersama tim Anda, lalu dipasang", hours: 8, milestone: 3 });
  const milestones = en
    ? ["Requirements and design", "Core features", "Supporting features", "Testing and launch"]
    : ["Kebutuhan dan rancangan", "Fitur utama", "Fitur pendukung", "Uji coba dan peluncuran"];
  const first = goalOf(t).split(/[.\n]/)[0].trim();
  const cat: Category = /website|profil|landing/i.test(t) ? "Website" : /mobile|android/i.test(t) ? "Aplikasi mobile" : /data|arsip|pegawai|internal|laporan/i.test(t) ? "Sistem internal" : "Aplikasi web";
  return {
    source: "contoh",
    at: new Date().toISOString(),
    title: titleFrom(p),
    summary: en ? `${first}.` : `${first}.`,
    category: cat,
    milestones,
    items,
    risks: [{ text: "Estimasi ini dibuat dari kata kunci, bukan oleh AI. Cek semua jamnya.", level: "sedang" }],
    questions: [],
    outOfScope: en
      ? ["Domain and hosting fees, paid directly to the provider", "Writing content and taking photos"]
      : ["Biaya domain dan hosting, dibayar langsung ke penyedianya", "Penulisan konten dan foto"],
    noteForRheva: "Belum ada API key AI (GEMINI_API_KEY atau ANTHROPIC_API_KEY), jadi ini analisis contoh dari kata kunci. Isi salah satu key supaya AI yang menganalisis.",
    clarity: "jelas",
  };
}

/** Bagian tujuan dari isian form bertahap (yang lain diberi label). Isian lama tanpa label dipakai apa adanya. */
export function goalOf(what: string): string {
  const m = what.match(/(?:^|\n)(?:Tujuan|Goal):\n([\s\S]*?)(?:\n\n|$)/);
  return m ? m[1].trim() : what;
}

export function titleFrom(p: Project): string {
  return shortTitle(goalOf(p.brief.what), 52, p.brief.lang === "en" ? "New project" : "Project baru");
}
