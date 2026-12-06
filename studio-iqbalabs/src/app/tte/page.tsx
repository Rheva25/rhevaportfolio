import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import "./tte.css";

export const metadata: Metadata = {
  title: "Validasi Tanda Tangan Elektronik (TTE)",
  description: "Verifikasi keabsahan Tanda Tangan Elektronik dokumen resmi Studio Iqbalabs.",
};

export default function TteLookupPage() {
  async function lookup(fd: FormData) {
    "use server";
    const code = String(fd.get("code") ?? "").trim();
    if (!code) return;
    redirect(`/tte/${encodeURIComponent(code)}`);
  }

  return (
    <main className="tte">
      <div className="tte-card narrow">
        <div className="tte-top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Iqbalabs" width={94} height={30} />
          <span>Validasi TTE</span>
        </div>
        <h1>Verifikasi Tanda Tangan Elektronik</h1>
        <p className="tte-lead">Pindai QR Code pada dokumen resmi Studio Iqbalabs, atau masukkan kode TTE di bawah ini untuk memeriksa keabsahannya.</p>
        <form action={lookup} className="tte-form">
          <label htmlFor="tte-code">
            Kode TTE
          </label>
          <input id="tte-code" name="code" placeholder="Contoh: P.ey... atau C.ey..." required autoComplete="off" spellCheck={false} />
          <button type="submit">Periksa keabsahan TTE</button>
        </form>
        <div className="tte-foot">
          <Link href="/">← Kembali ke Studio Iqbalabs</Link>
        </div>
      </div>
    </main>
  );
}
