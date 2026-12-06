// Angka untuk halaman Analitik. Semua dihitung dari data project, tidak ada angka tetap.
import type { Activity, OutboxEmail, Project, Settings } from "./types";
import { estHours, loggedHours, paidTotal, projectValue, remainingHours } from "./flow";
import { monthKey, TZ } from "./format";

const MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function lastMonths(n: number, now = new Date()) {
  const out: { key: string; label: string }[] = [];
  const y = Number(now.toLocaleDateString("en-CA", { timeZone: TZ, year: "numeric" }));
  const m = Number(now.toLocaleDateString("en-CA", { timeZone: TZ, month: "2-digit" })) - 1;
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - i, 15));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const label = MONTHS_ID[d.getUTCMonth()] + (d.getUTCMonth() === 0 ? ` ${String(d.getUTCFullYear()).slice(2)}` : "");
    out.push({ key, label });
  }
  return out;
}

export function revenueByMonth(projects: Project[], n = 12) {
  const months = lastMonths(n);
  const map = new Map(months.map((m) => [m.key, 0]));
  for (const p of projects)
    for (const x of p.payments)
      if (x.status === "lunas" && x.paidAt) {
        const k = monthKey(x.paidAt);
        if (map.has(k)) map.set(k, map.get(k)! + (x.paidAmount ?? x.amount));
      }
  return months.map((m) => ({ ...m, value: map.get(m.key)! }));
}

export function weekStart(d = new Date()) {
  const local = new Date(d.toLocaleString("en-US", { timeZone: TZ }));
  const day = (local.getDay() + 6) % 7; // Senin = 0
  local.setHours(0, 0, 0, 0);
  local.setDate(local.getDate() - day);
  return local;
}

export function hoursThisWeek(projects: Project[], now = new Date()) {
  const ws = weekStart(now).getTime();
  let total = 0;
  const byProject: { id: string; title: string; hours: number }[] = [];
  for (const p of projects) {
    const h = p.hours.filter((e) => new Date(new Date(e.at).toLocaleString("en-US", { timeZone: TZ })).getTime() >= ws).reduce((a, e) => a + e.hours, 0);
    if (h) byProject.push({ id: p.id, title: p.title, hours: h });
    total += h;
  }
  return { total, byProject };
}

/** Proyeksi beban kerja 8 minggu ke depan kalau project dikerjakan berurutan sesuai kapasitas. */
export function workload(projects: Project[], s: Settings, weeks = 8) {
  const active = projects
    .filter((p) => p.stage === "berjalan" || p.stage === "disetujui")
    .sort((a, b) => (a.approval?.at ?? a.createdAt).localeCompare(b.approval?.at ?? b.createdAt));
  const tentative = projects.filter((p) => p.stage === "proposal" || p.stage === "revisi");
  const cap = s.weeklyCapacity;
  const series = [...active, ...tentative].map((p) => ({
    id: p.id,
    name: p.client.org || p.client.name,
    tentative: !active.includes(p),
    left: p.stage === "proposal" || p.stage === "revisi" ? p.proposal?.items.reduce((a, i) => a + i.hours, 0) ?? 0 : remainingHours(p),
    data: [] as number[],
  }));
  for (let w = 0; w < weeks; w++) {
    let room = cap;
    for (const sr of series) {
      const take = Math.min(room, sr.left);
      sr.data.push(Math.round(take * 10) / 10);
      sr.left -= take;
      room -= take;
    }
  }
  const labels: string[] = [];
  const ws = weekStart();
  for (let w = 0; w < weeks; w++) {
    const d = new Date(ws);
    d.setDate(d.getDate() + w * 7);
    labels.push(w === 0 ? "Minggu ini" : `${d.getDate()} ${MONTHS_ID[d.getMonth()]}`);
  }
  const backlog = active.reduce((a, p) => a + remainingHours(p), 0);
  const tentativeHours = tentative.reduce((a, p) => a + (p.proposal?.items.reduce((x, i) => x + i.hours, 0) ?? 0), 0);
  return { labels, series: series.filter((x) => x.data.some(Boolean)), backlog, tentativeHours, weeksBacklog: backlog / cap };
}

export function summary(projects: Project[], s: Settings, now = new Date()) {
  const thisMonth = monthKey(now.toISOString());
  const paidThisMonth = projects.flatMap((p) => p.payments).filter((x) => x.status === "lunas" && x.paidAt && monthKey(x.paidAt) === thisMonth).reduce((a, x) => a + (x.paidAmount ?? x.amount), 0);
  const yearStart = `${now.toLocaleDateString("en-CA", { timeZone: TZ, year: "numeric" })}-01`;
  const paidYear = projects.flatMap((p) => p.payments).filter((x) => x.status === "lunas" && x.paidAt && monthKey(x.paidAt) >= yearStart).reduce((a, x) => a + (x.paidAmount ?? x.amount), 0);
  const pipeline = projects.filter((p) => p.stage === "proposal" || p.stage === "revisi").reduce((a, p) => a + projectValue(p, s), 0);
  const pipelineCount = projects.filter((p) => p.stage === "proposal" || p.stage === "revisi").length;
  const won = projects.filter((p) => p.approval).length;
  const lost = projects.filter((p) => p.stage === "proposal" && p.proposal && new Date(p.proposal.validUntil) < now).length;
  const decided = won + lost;
  const sent = projects.filter((p) => p.proposal).length;
  const receivable = projects.flatMap((p) => p.payments).filter((x) => x.status === "ditagih").reduce((a, x) => a + x.amount, 0);
  const unbilled = projects
    .filter((p) => ["disetujui", "berjalan", "selesai"].includes(p.stage))
    .flatMap((p) => p.payments)
    .filter((x) => x.status === "belum")
    .reduce((a, x) => a + x.amount, 0);
  // Tarif efektif dari project selesai: nilai kontrak sebelum PPN dibagi jam yang benar-benar dipakai
  const done = projects.filter((p) => p.stage === "selesai" && loggedHours(p) > 0 && p.proposal);
  const effNum = done.reduce((a, p) => a + p.proposal!.subtotal, 0);
  const effDen = done.reduce((a, p) => a + loggedHours(p), 0);
  const effRate = effDen ? effNum / effDen : 0;
  const estVsReal = done.length ? done.reduce((a, p) => a + loggedHours(p), 0) / Math.max(1, done.reduce((a, p) => a + estHours(p), 0)) : 0;
  return { paidThisMonth, paidYear, pipeline, pipelineCount, won, lost, decided, sent, winRate: decided ? won / decided : 0, receivable, unbilled, effRate, effCount: done.length, estVsReal };
}

export function funnel(projects: Project[], sinceDays = 365) {
  const since = Date.now() - sinceDays * 86400000;
  const ps = projects.filter((p) => new Date(p.createdAt).getTime() >= since);
  return [
    { label: "Request masuk", n: ps.length },
    { label: "Proposal dikirim", n: ps.filter((p) => p.proposal).length },
    { label: "Disetujui", n: ps.filter((p) => p.approval).length },
    { label: "Selesai", n: ps.filter((p) => p.stage === "selesai").length },
  ];
}

export function byCategory(projects: Project[], s: Settings) {
  const map = new Map<string, number>();
  for (const p of projects.filter((x) => x.approval)) {
    const c = p.analysis?.category ?? "Lainnya";
    map.set(c, (map.get(c) ?? 0) + projectValue(p, s));
  }
  return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

export function aiStats(activity: Activity[], outbox: OutboxEmail[], days = 30) {
  const since = Date.now() - days * 86400000;
  const recent = activity.filter((a) => a.actor === "ai" && new Date(a.at).getTime() >= since);
  return {
    analyses: recent.filter((a) => a.text.startsWith("Menganalisis") || a.text.startsWith("Membuat analisis")).length,
    emails: outbox.filter((e) => new Date(e.at).getTime() >= since && e.to).length,
    drafts: recent.filter((a) => a.text.startsWith("Menyiapkan draf")).length,
    changes: recent.filter((a) => a.text.startsWith("Menghitung perubahan")).length,
    total: recent.length,
  };
}

export function runningRows(projects: Project[], s: Settings) {
  return projects
    .filter((p) => p.stage === "berjalan" || p.stage === "disetujui")
    .map((p) => ({ p, value: projectValue(p, s), paid: paidTotal(p), est: estHours(p), used: loggedHours(p) }));
}
