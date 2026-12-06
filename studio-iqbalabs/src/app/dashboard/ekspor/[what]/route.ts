import { isFounder } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { STAGE_LABEL, clientName, projectValue } from "@/lib/flow";

export const dynamic = "force-dynamic";

const esc = (v: unknown) => {
  const s = String(v ?? "");
  // Sel yang diawali rumus dinetralkan supaya aman dibuka di Excel
  const safe = /^[=+\-@]/.test(s) ? "'" + s : s;
  return /[",\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" }) : "");
const line = (cells: unknown[]) => cells.map(esc).join(",");

export async function GET(_: Request, { params }: { params: Promise<{ what: string }> }) {
  if (!(await isFounder())) return new Response("Masuk dulu", { status: 401 });
  const { what } = await params;
  const store = getStore();
  const [projects, s] = await Promise.all([store.listProjects(), store.getSettings()]);
  let rows: string[];
  if (what === "project") {
    rows = [
      line(["Nomor", "Judul", "Client", "Email", "Tahap", "Nilai (termasuk PPN)", "Dibuat", "Disetujui", "Mulai", "Selesai", "Jam tercatat", "Pengeluaran"]),
      ...projects
        .filter((p) => !p.sample)
        .map((p) => line([p.number, p.title, clientName(p), p.client.email, STAGE_LABEL[p.stage], Math.round(projectValue(p, s)), day(p.createdAt), day(p.approval?.at), day(p.startedAt), day(p.finishedAt), p.hours.reduce((a, h) => a + h.hours, 0), (p.expenses ?? []).reduce((a, e) => a + e.amount, 0)])),
    ];
  } else if (what === "tagihan") {
    rows = [
      line(["Nomor invoice", "Project", "Client", "Termin", "Jumlah", "Status", "Ditagih", "Jatuh tempo", "Dibayar", "Jumlah diterima"]),
      ...projects
        .filter((p) => !p.sample)
        .flatMap((p) => p.payments.map((x) => line([x.invoiceNo ?? "", p.title, clientName(p), x.label.split(",")[0], x.amount, x.status, day(x.invoicedAt), day(x.dueAt), day(x.paidAt), x.paidAmount ?? ""]))),
    ];
  } else if (what === "pengeluaran") {
    rows = [
      line(["Tanggal", "Project", "Untuk", "Kategori", "Jumlah"]),
      ...projects.filter((p) => !p.sample).flatMap((p) => (p.expenses ?? []).map((e) => line([day(e.at), p.title, e.label, e.category ?? "", e.amount]))),
    ];
  } else return new Response("Tidak ditemukan", { status: 404 });
  return new Response("﻿" + rows.join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="studio-${what}-${day(new Date().toISOString())}.csv"`, "Cache-Control": "no-store" },
  });
}
