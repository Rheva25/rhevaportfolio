import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { authMode, email2faActive, isFounder, readPending2faCookie } from "@/lib/auth";
import { loginLocal } from "@/app/actions/founder";
import { PasswordForm, GoogleLogin } from "@/components/dash/Login";
import LoginStage from "@/components/dash/LoginStage";
import "../dash.css";

export const metadata: Metadata = { title: "Masuk", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Masuk() {
  if (await isFounder()) redirect("/dashboard");
  const mode = authMode();
  const has2fa = email2faActive();
  const pending2fa = Boolean(await readPending2faCookie());
  return (
    <div className="ds">
      <LoginStage
        footer={
          <p className="sm mut" style={{ textAlign: "center" }}>
            <a href="/">Kembali ke studio.iqbalabs.id</a>
          </p>
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="Iqbalabs" src="/logo.png" width={125} height={40} />
        <h1>Masuk ke dashboard</h1>
        <p className="lgn-hi">lanjut ngerjain project, yuk</p>
        {mode === "password" ? <PasswordForm has2fa={has2fa} initialPending={pending2fa} /> : null}
        {mode === "firebase" ? (
          <GoogleLogin
            config={{
              apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
              authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
              projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID!,
            }}
          />
        ) : null}
        {mode === "lokal" ? (
          <form action={loginLocal}>
            <p className="sm mut">Aplikasi berjalan di mode lokal dan belum ada password. Isi FOUNDER_PASSWORD di .env.local sebelum dipasang online.</p>
            <button className="btn" style={{ marginTop: 14, width: "100%" }}>
              Masuk (mode lokal)
            </button>
          </form>
        ) : null}
        {mode === "mati" ? <p className="warnbox">Login belum diatur. Isi FOUNDER_PASSWORD, atau pengaturan Firebase dan FOUNDER_EMAIL, di environment variables.</p> : null}
      </LoginStage>
    </div>
  );
}
