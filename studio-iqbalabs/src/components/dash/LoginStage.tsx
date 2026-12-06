import "@/app/login.css";
import type { ReactNode } from "react";

// Halaman masuk dashboard: satu kartu di tengah, gaya yang sama dengan dashboard dan landing.
export default function LoginStage({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  return (
    <div className="lgn">
      <main className="lgn-card">
        {children}
        {footer}
      </main>
    </div>
  );
}
