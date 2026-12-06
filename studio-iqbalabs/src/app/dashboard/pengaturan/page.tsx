import Link from "next/link";
import { getStore } from "@/lib/store";
import { authMode } from "@/lib/auth";
import SettingsForm from "@/components/dash/SettingsForm";
import SampleButtons from "@/components/dash/SampleButtons";
import WipeData from "@/components/dash/WipeData";
import NumberingSettings from "@/components/dash/NumberingSettings";
import { counters } from "@/lib/numbering";
import { STAGE_LABEL } from "@/lib/flow";
import SiteForm from "@/components/dash/SiteForm";
import CatalogEditor from "@/components/dash/CatalogEditor";
import EmailEditor from "@/components/dash/EmailEditor";
import ClauseEditor from "@/components/dash/ClauseEditor";
import { AiNotes, BusinessForm } from "@/components/dash/TextSettings";
import { requireFounder } from "@/lib/auth";

export const metadata = { title: "Pengaturan" };

// Batas baca untuk menghitung log di bagian Hapus data; lebih dari ini ditulis "5.000+".
const LOG_CAP = 5000;

const SECTIONS = [
  { group: "Isi", items: [
    { k: "situs", label: "Situs dan penerimaan", note: "WhatsApp, kisaran harga, buka atau tutup form" },
    { k: "form", label: "Layanan dan form", note: "Pilihan layanan, fitur, dan anggaran di form client" },
    { k: "email", label: "Email ke client", note: "Teks setiap email, dengan pratinjau" },
    { k: "ketentuan", label: "Ketentuan proposal", note: "Pasal bawaan di proposal baru" },
  ] },
  { group: "Aturan", items: [
    { k: "harga", label: "Harga dan termin", note: "Tarif, PPN, skema termin, rekening" },
    { k: "nomor", label: "Penomoran", note: "Format nomor dokumen, nomor urut, dan buku nomor" },
    { k: "ai", label: "Instruksi AI", note: "Catatan dan instruksi untuk semua AI" },
  ] },
  { group: "Usaha", items: [
    { k: "usaha", label: "Identitas usaha", note: "Nama, alamat, NPWP, penutup email" },
    { k: "akun", label: "Login dan data contoh", note: "" },
    { k: "hapus", label: "Hapus data", note: "Bersihin data uji supaya database nggak penuh" },
  ] },
] satisfies { group: string; items: { k: string; label: string; note: string }[] }[];

export default async function Pengaturan({ searchParams }: { searchParams: Promise<{ b?: string }> }) {
  await requireFounder();
  const { b } = await searchParams;
  const all: { k: string; label: string; note: string }[] = SECTIONS.flatMap((g) => g.items);
  const cur = all.find((x) => x.k === b) ?? all[0];
  const store = getStore();
  const hapus = cur.k === "hapus";
  const [s, projects, invoices, activity, outbox] = await Promise.all([
    store.getSettings(),
    store.listProjects(),
    hapus ? store.listCustomInvoices() : Promise.resolve([]),
    hapus ? store.listActivity(LOG_CAP) : Promise.resolve([]),
    hapus ? store.listOutbox(LOG_CAP) : Promise.resolve([]),
  ]);
  const count = (n: number) => (n >= LOG_CAP ? `${LOG_CAP.toLocaleString("id-ID")}+` : n.toLocaleString("id-ID"));
  const hasSample = projects.some((p) => p.sample);
  const mode = authMode();
  return (
    <>
      <div className="hd">
        <div>
          <h1>Pengaturan</h1>
          <p>Semua yang bisa kamu ubah tanpa membuka kode. Perubahan berlaku untuk yang berikutnya, proposal dan email yang sudah terkirim tidak ikut berubah.</p>
        </div>
      </div>
      <div className="cc">
        <nav className="cc-side t" aria-label="Bagian pengaturan">
          {SECTIONS.map((g) => (
            <div key={g.group}>
              <small>{g.group}</small>
              {g.items.map((it) => (
                <Link key={it.k} href={`/dashboard/pengaturan?b=${it.k}`} aria-current={it.k === cur.k ? "page" : undefined} scroll={false}>
                  {it.label}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <section className="cc-main">
          <div className="cc-title">
            <h2>{cur.label}</h2>
            {cur.note && <p className="sm mut">{cur.note}</p>}
          </div>
          {cur.k === "situs" && <SiteForm site={s.site} intake={s.intake} />}
          {cur.k === "form" && <CatalogEditor initial={s.content.catalog} />}
          {cur.k === "email" && <EmailEditor initial={s.content.emails} signoff={s.business.signoff} />}
          {cur.k === "ketentuan" && <ClauseEditor initial={s.content.clauses} />}
          {cur.k === "harga" && <SettingsForm initial={s} />}
          {cur.k === "ai" && <AiNotes initial={s.ai.notes} agents={s.ai.agents} />}
          {cur.k === "usaha" && <BusinessForm initial={s.business} />}
          {cur.k === "nomor" && <NumberingSettings initial={s.numbering} counters={await counters(s)} register={await store.listSeq(200)} />}
          {cur.k === "hapus" && (
            <WipeData
              projects={projects.map((p) => ({ id: p.id, title: p.title, sub: `${p.client.org || p.client.name} · ${STAGE_LABEL[p.stage]}${p.sample ? " · contoh" : ""}` }))}
              invoices={invoices.map((x) => ({ id: x.id, title: x.number, sub: x.clientOrg || x.clientName }))}
              logs={{ activity: count(activity.length), outbox: count(outbox.length) }}
            />
          )}
          {cur.k === "akun" && (
            <div className="bn">
              <div className="t s6">
                <h2>Login</h2>
                <p className="sm">
                  {mode === "firebase"
                    ? `Login dengan akun Google ${process.env.FOUNDER_EMAIL}.`
                    : mode === "password"
                      ? "Login dengan password dari FOUNDER_PASSWORD."
                      : "Mode lokal: dashboard bisa dibuka tanpa password karena aplikasi berjalan dengan npm run dev. Isi FOUNDER_PASSWORD atau pengaturan Firebase sebelum dipasang di Vercel."}
                </p>
              </div>
              <div className="t s6">
                <h2>Data contoh</h2>
                <p className="sm" style={{ marginBottom: 12 }}>
                  Sembilan project fiktif di berbagai tahap, untuk mencoba dashboard. Semuanya ditandai &ldquo;contoh&rdquo; dan bisa dihapus sekaligus.
                </p>
                <SampleButtons has={hasSample} />
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
