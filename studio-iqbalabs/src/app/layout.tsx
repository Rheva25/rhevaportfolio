import type { Metadata, Viewport } from "next";
import { Figtree, Kalam } from "next/font/google";
import "./globals.css";

// Gaya "catatan" (landing, halaman client, dashboard, login): Kalam untuk tulisan tangan, Figtree untuk isi.
const hand = Kalam({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-hand", display: "swap" });
const text = Figtree({ subsets: ["latin"], variable: "--font-text", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "https://studio.iqbalabs.id"),
  title: { default: "Studio Iqbalabs", template: "%s · Studio Iqbalabs" },
  description: "Ceritain ide aplikasi kamu, seberantakan apa pun. Rheva baca sendiri, terus kirim proposal lengkap sama harganya sebelum mulai dikerjain.",
  openGraph: { title: "Studio Iqbalabs", description: "Ceritain ide kamu, Rheva yang ngerjain dari awal sampai jadi.", siteName: "Studio Iqbalabs", locale: "id_ID", type: "website" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#F6F3EC" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${hand.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}
