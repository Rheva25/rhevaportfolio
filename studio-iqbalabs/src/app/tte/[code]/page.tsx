import type { Metadata } from "next";
import Link from "next/link";
import { verifyTteCode } from "@/lib/tte";
import { rp } from "@/lib/format";
import "../tte.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Hasil Validasi TTE",
  robots: { index: false, follow: false },
};

function fmtDate(d: string | undefined, lang: "id" | "en" = "id") {
  if (!d) return "-";
  return new Date(d.length === 10 ? d + "T12:00:00+07:00" : d).toLocaleDateString(lang === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

export default async function TteVerifyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const res = await verifyTteCode(code);
  const en = res.lang === "en";

  return (
    <main className="tte">
      <div className="tte-card">
        <div className="tte-top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Iqbalabs" width={94} height={30} />
          <span>studio.iqbalabs.id</span>
        </div>

        {res.valid ? (
          <>
            <div className="tte-res" role="status">
              <i aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24">
                  <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </i>
              <div>
                <b>{en ? "Verified Electronic Signature (TTE)" : "Tanda Tangan Elektronik Sah & Terverifikasi"}</b>
                <small>
                  {en ? "Issued and digitally signed by" : "Diterbitkan dan ditandatangani secara elektronik oleh"} {res.businessName}
                </small>
              </div>
            </div>

            <dl className="tte-dl">
              <dt>{en ? "Signer" : "Penandatangan"}</dt>
              <dd className="strong">
                {res.signerName} · {res.businessName}
              </dd>

              <dt>{en ? "Document" : "Dokumen"}</dt>
              <dd className="strong">
                {res.docTitle} ({res.docNo})
              </dd>

              <dt>{en ? "Issued to" : "Diterbitkan untuk"}</dt>
              <dd>{res.clientName}</dd>

              <dt>{en ? "Project / Scope" : "Pekerjaan"}</dt>
              <dd>{res.projectTitle}</dd>

              <dt>{en ? "Document date" : "Tanggal dokumen"}</dt>
              <dd>{fmtDate(res.issuedAt, res.lang)}</dd>

              {typeof res.amount === "number" && (
                <>
                  <dt>{en ? "Amount" : "Nominal"}</dt>
                  <dd className="num">{en ? `IDR ${Math.round(res.amount).toLocaleString("en-US")}` : rp(res.amount)}</dd>
                </>
              )}

              {res.statusLabel && (
                <>
                  <dt>{en ? "Payment status" : "Status bayar"}</dt>
                  <dd>
                    <span className={res.isPaid ? "tte-tag paid" : "tte-tag"}>{res.statusLabel}</span>
                  </dd>
                </>
              )}

              <dt>{en ? "Doc fingerprint" : "Sidik jari dokumen"}</dt>
              <dd className="mono">{res.fingerprint}</dd>
            </dl>
          </>
        ) : (
          <div className="tte-res bad" role="alert">
            <i aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24">
                <path d="M12 6v8M12 18v.01" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
              </svg>
            </i>
            <div>
              <b>Tanda Tangan Elektronik Tidak Valid</b>
              <small>{res.reason === "not_found" ? "Dokumen terkait tidak ditemukan atau sudah dihapus." : "Kode TTE tidak cocok atau telah dimodifikasi."}</small>
            </div>
          </div>
        )}

        <div className="tte-foot">
          <Link href="/tte">Cek kode TTE lain</Link>
          <Link href="/">Studio Iqbalabs →</Link>
        </div>
      </div>
    </main>
  );
}
