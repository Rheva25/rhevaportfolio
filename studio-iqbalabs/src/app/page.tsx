import { cookies } from "next/headers";
import Landing from "@/components/landing/Landing";
import { getStore } from "@/lib/store";
import { withDefaults } from "@/lib/defaults";
import type { IntakeSettings, SiteSettings } from "@/lib/types";
import { resolveCatalog, type Catalog } from "@/lib/catalog";
import "./landing.css";
// Contoh "Halaman project" di landing memakai aturan halaman client yang sama.
import "./client.css";

// Form kebutuhan menjalankan analisis AI di belakang layar setelah respons terkirim.
export const maxDuration = 300;
// Nomor WhatsApp dan kisaran biaya diatur dari dashboard, jadi halaman dibaca ulang tiap dibuka.
export const dynamic = "force-dynamic";

export default async function Home({
  searchParams,
}: {
  searchParams?: Promise<{ lang?: string }>;
}) {
  let site: SiteSettings = withDefaults(undefined).site;
  let intake: IntakeSettings = withDefaults(undefined).intake;
  let catalog: Catalog = resolveCatalog(undefined);
  try {
    const st = withDefaults(await getStore().getSettings());
    site = st.site;
    intake = st.intake;
    catalog = resolveCatalog(st);
  } catch {
    // Kalau penyimpanan belum siap, landing tetap tampil tanpa bagian yang diatur dari dashboard.
  }
  const sp = searchParams ? await searchParams : undefined;
  const qLang = sp?.lang === "en" || sp?.lang === "id" ? sp.lang : undefined;
  const jar = await cookies();
  const sharedLang = jar.get("iqbalabs-lang")?.value;
  const studioLang = jar.get("studio-lang")?.value;
  const resolved = qLang ?? (sharedLang === "en" || sharedLang === "id" ? sharedLang : undefined) ?? (studioLang === "en" || studioLang === "id" ? studioLang : undefined);
  const initialLang = resolved ?? "id";
  return <Landing site={site} intake={intake} catalog={catalog} initialLang={initialLang} />;
}
