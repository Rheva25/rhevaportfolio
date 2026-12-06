import Link from "next/link";
import "./tte/tte.css";

// Halaman 404, gaya "catatan" yang sama dengan halaman validasi TTE (kartu kertas di atas meja bertitik).
export default function NotFound() {
  return (
    <main className="tte">
      <div className="tte-card narrow">
        <div className="tte-top">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Iqbalabs" width={94} height={30} />
          <span>halaman 404</span>
        </div>
        <h1>Halamannya nggak ketemu.</h1>
        <p className="tte-lead">
          Mungkin link-nya kepotong waktu disalin, atau halamannya udah nggak dipakai. Kalau ini link halaman project, coba buka lagi dari email terakhir saya.
        </p>
        <div className="tte-foot">
          <Link href="/">← Ke studio.iqbalabs.id</Link>
        </div>
      </div>
    </main>
  );
}
