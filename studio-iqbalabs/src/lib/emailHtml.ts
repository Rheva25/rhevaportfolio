// Tampilan HTML email ke client. Isinya tetap teks dari templates.ts (yang bisa diubah dari dashboard);
// di sini teks itu dibaca per paragraf lalu disusun jadi email bergaya studio:
// gaya "catatan" yang sama dengan landing: selembar kertas berselotip di atas meja krem, logo di atas,
// link halaman project dan dokumen jadi tombol, rekening dan daftar pertanyaan masuk kertas tempel kuning
// (kuning = ada yang perlu dilakukan client), nama di penutup ditulis tangan.
// Murni (tanpa akses server) supaya pratinjau dashboard sama persis.
// Gaya ditulis inline dan pakai tabel karena banyak aplikasi email membuang <style>.

const INK = "#23211D";
const BLUE = "#0062C4";
const LINK = "#0050A8";
const PEN = "#2450A8";
const STICKY = "#FFE98A";
const SUB = "#5E574A";
const DESK = "#F6F3EC";
const PAPER = "#FFFEFA";
const RULE = "#E6DFD1";
const FONT = "'Figtree',Helvetica,Arial,sans-serif";
const HAND = "'Kalam','Segoe Print','Bradley Hand',cursive";
const URL_RE = /^https?:\/\/\S+$/;

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const short = (u: string) => u.replace(/^https?:\/\//, "").replace(/\/$/, "");

function linkify(line: string) {
  return esc(line).replace(/(https?:\/\/[^\s<]+)/g, (u) => `<a href="${u}" style="color:${LINK};text-decoration:underline">${short(u)}</a>`);
}

function lines(p: string) {
  return p.split("\n").map(linkify).join("<br>");
}

type Lang = "id" | "en";

/** Label tombol dari bentuk link-nya. Link halaman project jadi tombol biru, link dokumen jadi tombol putih. */
function buttonFor(url: string, L: Lang): { label: string; primary: boolean } {
  const path = url.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
  const id = L === "id";
  if (/\/dok\/invoice/.test(path)) return { label: id ? "Buka invoice" : "Open invoice", primary: false };
  if (/\/dok\/kuitansi/.test(path)) return { label: id ? "Buka kuitansi" : "Open receipt", primary: false };
  if (/\/dok\//.test(path)) return { label: id ? "Buka dokumen" : "Open document", primary: false };
  if (/\/proposal$/.test(path)) return { label: id ? "Buka proposal lengkap" : "Open the full proposal", primary: false };
  if (/^\/dashboard/.test(path)) return { label: id ? "Buka di dashboard" : "Open in dashboard", primary: true };
  if (/^\/p\/[^/]+$/.test(path)) return { label: id ? "Buka halaman project" : "Open project page", primary: true };
  return { label: short(url), primary: false };
}

function button(url: string, L: Lang) {
  const b = buttonFor(url, L);
  const cell = b.primary ? `background:${BLUE}` : `background:#FFFFFF;border:1.5px solid ${INK}`;
  const color = b.primary ? "#FFFFFF" : INK;
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 6px"><tr><td style="border-radius:10px;${cell}"><a href="${esc(url)}" style="display:inline-block;padding:13px 22px;font-family:${FONT};font-size:16px;font-weight:700;color:${color};text-decoration:none;border-radius:10px">${esc(b.label)}</a></td></tr></table>
<p style="margin:0 0 20px;font-size:13px;line-height:1.5;color:${SUB};word-break:break-all">${esc(short(url))}</p>`;
}

const para = (html: string, extra = "") => `<p style="margin:0 0 18px;${extra}">${html}</p>`;

function box(html: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px"><tr><td style="background:${STICKY};border-radius:2px;padding:14px 18px;font-family:${FONT};font-size:16px;line-height:1.6;color:${INK}">${html}</td></tr></table>`;
}

function block(p: string, L: Lang): string {
  const ls = p.split("\n");
  // Satu link saja: tombol.
  if (ls.length === 1 && URL_RE.test(ls[0].trim())) return button(ls[0].trim(), L);
  // Daftar bernomor (pertanyaan): kotak.
  if (ls.every((l) => /^\d+\.\s/.test(l.trim()))) return box(ls.map(linkify).join("<br>"));
  // Penutup "Salam," lalu nama.
  if (/^(Salam|Best|Regards|Terima kasih),?$/i.test(ls[0].trim()) && ls.length > 1) {
    const [hi, name, ...rest] = ls;
    return para(`${esc(hi)}<br><span style="font-family:${HAND};font-size:24px;line-height:1.3;font-weight:700;color:${PEN}">${esc(name)}</span>${rest.length ? `<br><span style="color:${SUB}">${rest.map(esc).join("<br>")}</span>` : ""}`, "margin-top:8px");
  }
  // Kalimat lalu link di baris terakhir: kalimatnya, lalu tombol.
  const last = ls[ls.length - 1].trim();
  if (ls.length > 1 && URL_RE.test(last)) return para(lines(ls.slice(0, -1).join("\n")), "margin-bottom:10px") + button(last, L);
  // "Transfer ke:" lalu rekening: label, lalu kotak.
  if (ls.length > 1 && /:\s*$/.test(ls[0])) return para(linkify(ls[0]), "margin-bottom:8px") + box(`<strong>${ls.slice(1).map(linkify).join("<br>")}</strong>`);
  return para(lines(p));
}

/** Bahasa ditebak dari sapaan pembuka kalau tidak diberikan. */
function guessLang(text: string): Lang {
  return /^\s*(Hi|Hello|Dear)\b/.test(text) ? "en" : "id";
}

/** assetBase: asal gambar logo; pratinjau dashboard memakai "" supaya logo diambil dari server yang sedang dibuka. */
export function emailHtml(text: string, opts: { subject?: string; lang?: Lang; base?: string; assetBase?: string } = {}): string {
  const L = opts.lang ?? guessLang(text);
  const base = (opts.base || "https://studio.iqbalabs.id").replace(/\/$/, "");
  const logo = `${(opts.assetBase ?? base).replace(/\/$/, "")}/logo.png`;
  const paras = text.replace(/\r/g, "").trim().split(/\n{2,}/);
  const pre = (paras[1] ?? paras[0] ?? "").replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim().slice(0, 110);
  const body = paras.map((p) => block(p, L)).join("\n");
  return `<!doctype html>
<html lang="${L}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(opts.subject ?? "")}</title>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;700&amp;family=Kalam:wght@700&amp;display=swap" rel="stylesheet"></head>
<body style="margin:0;padding:0;background:${DESK}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(pre)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${DESK}"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px"><tr><td align="center" style="font-size:0;line-height:0"><div style="width:112px;height:20px;margin:0 auto -10px;background:${STICKY};opacity:.9">&nbsp;</div></td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${PAPER};border:1px solid ${RULE};border-radius:4px">
<tr><td style="padding:22px 28px 16px;border-bottom:1.5px dashed #CFC6B4"><img src="${logo}" alt="iqbalabs.id" height="34" style="display:block;height:34px;width:auto;border:0"></td></tr>
<tr><td style="padding:28px 28px 12px;font-family:${FONT};font-size:16px;line-height:1.6;color:${INK}">
${body}
</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px"><tr><td style="padding:14px 4px;font-family:${FONT};font-size:13px;line-height:1.5;color:${SUB}">Studio Iqbalabs · <a href="${base}" style="color:${SUB}">${esc(short(base))}</a></td></tr></table>
</td></tr></table>
</body></html>`;
}
