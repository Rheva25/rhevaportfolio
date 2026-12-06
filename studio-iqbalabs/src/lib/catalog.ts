// Daftar pilihan di form kebutuhan client: layanan, fitur, kisaran anggaran.
// Bawaannya ada di sini. Rheva bisa menggantinya dari Pengaturan > Layanan dan form;
// daftar kosong di pengaturan berarti memakai bawaan.
import type { CatalogItem, Settings } from "./types";
import { type BudgetRange, budgetFromKey, rangeKey } from "./budget";

export const DEFAULT_SERVICES: CatalogItem[] = [
  { k: "website", id: "Website", en: "Website", hid: "Profil, katalog, blog, landing page", hen: "Company site, catalogue, blog, landing page" },
  { k: "webapp", id: "Aplikasi web", en: "Web application", hid: "Pendaftaran, antrean, dashboard, portal", hen: "Registration, queues, dashboards, portals" },
  { k: "internal", id: "Sistem internal", en: "Internal system", hid: "Data pegawai, arsip, laporan, inventaris", hen: "Staff records, archives, reports, inventory" },
  { k: "mobile", id: "Aplikasi mobile", en: "Mobile app", hid: "Untuk Android atau iPhone", hen: "For Android or iPhone" },
  { k: "integration", id: "Integrasi", en: "Integration", hid: "Menghubungkan sistem yang sudah ada", hen: "Connecting systems you already use" },
  { k: "other", id: "Lainnya", en: "Something else", hid: "Belum masuk kategori di atas", hen: "Doesn’t fit the ones above" },
];

export const DEFAULT_FEATURES: CatalogItem[] = [
  { k: "login", id: "Login pengguna", en: "User login" },
  { k: "admin", id: "Panel admin", en: "Admin panel" },
  { k: "forms", id: "Formulir atau pendaftaran online", en: "Online forms or registration" },
  { k: "payment", id: "Pembayaran online", en: "Online payment" },
  { k: "reports", id: "Laporan atau ekspor PDF/Excel", en: "Reports or PDF/Excel export" },
  { k: "notify", id: "Notifikasi WhatsApp atau email", en: "WhatsApp or email notifications" },
  { k: "multilang", id: "Dua bahasa", en: "Two languages" },
  { k: "integrate", id: "Terhubung ke sistem lain", en: "Connects to another system" },
];

/** Kisaran bawaan, dalam juta rupiah. max 0 = tanpa batas atas, min 0 = batas bawah saja. */
export const DEFAULT_BUDGET_PAIRS: { min: number; max: number }[] = [
  { min: 0, max: 15 },
  { min: 15, max: 30 },
  { min: 30, max: 60 },
  { min: 60, max: 100 },
  { min: 100, max: 0 },
];

export interface Catalog {
  services: CatalogItem[];
  features: CatalogItem[];
  budgets: BudgetRange[];
}

export function budgetsFromPairs(pairs: { min: number; max: number }[]): BudgetRange[] {
  return pairs.map((p) => budgetFromKey(rangeKey(p.min, p.max))!).filter(Boolean);
}

export function resolveCatalog(s: Settings | undefined): Catalog {
  const c = s?.content?.catalog;
  return {
    services: c?.services?.length ? c.services : DEFAULT_SERVICES,
    features: c?.features?.length ? c.features : DEFAULT_FEATURES,
    budgets: budgetsFromPairs(c?.budgets?.length ? c.budgets : DEFAULT_BUDGET_PAIRS),
  };
}
