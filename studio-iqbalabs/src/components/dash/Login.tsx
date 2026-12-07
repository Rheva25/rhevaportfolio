"use client";
import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { cancel2faAction, loginFirebase, loginPassword, verifyEmailOtpAction, type Result } from "@/app/actions/founder";

export function PasswordForm({ has2fa = false, initialPending = false }: { has2fa?: boolean; initialPending?: boolean }) {
  const [pwState, pwAction, pwPending] = useActionState<Result<{ step?: "email"; maskedEmail?: string }> | null, FormData>(loginPassword, null);
  const [otpState, otpAction, otpPending] = useActionState<Result | null, FormData>(verifyEmailOtpAction, null);
  const [showPw, setShowPw] = useState(false);
  const [cancelled, setCancelled] = useState(false);

  const inOtpStep = !cancelled && ((pwState?.ok && pwState.data?.step === "email") || initialPending);
  const masked = pwState?.ok ? pwState.data?.maskedEmail : undefined;

  return (
    <AnimatePresence mode="wait" initial={false}>
      {!inOtpStep ? (
        <motion.form
          key="step-pw"
          action={pwAction}
          className="lf2"
          initial={{ opacity: 0, x: -10 }}
          animate={pwState && !pwState.ok ? { opacity: 1, x: [0, -10, 10, -8, 8, -4, 0] } : { opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: pwState && !pwState.ok ? 0.42 : 0.18 }}
          onSubmit={() => setCancelled(false)}
        >
          <div className="lgn-hp" aria-hidden="true">
            <label>
              Website
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <label className="fld">
            Password
            <div className="pw-wrap">
              <input
                className="cell"
                type={showPw ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                autoFocus
                required
              />
              <button
                type="button"
                className="pw-eye"
                aria-label={showPw ? "Sembunyikan password" : "Tampilkan password"}
                aria-pressed={showPw}
                onClick={() => setShowPw((v) => !v)}
              >
                {showPw ? (
                  <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.8 21.8 0 0 1 5.06-6.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19M1 1l22 22" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2}>
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </label>
          <motion.button className="btn" disabled={pwPending} style={{ width: "100%" }} whileHover={{ scale: 1.015 }} whileTap={{ scale: 0.97 }}>
            {pwPending ? "Memeriksa..." : has2fa ? "Lanjut verifikasi OTP" : "Masuk"}
          </motion.button>
          {pwState && !pwState.ok ? (
            <p className="msg bad" role="alert">
              {pwState.error}
            </p>
          ) : null}
          <p className="lgn-sec">
            <i aria-hidden="true" />
            <span>{has2fa ? "2FA Email (Resend) & kunci brute-force aktif" : "Proteksi brute-force & sesi terenkripsi aktif"}</span>
          </p>
        </motion.form>
      ) : (
        <motion.form
          key="step-otp"
          action={otpAction}
          className="lf2"
          initial={{ opacity: 0, x: 14 }}
          animate={otpState && !otpState.ok ? { opacity: 1, x: [0, -10, 10, -8, 8, -4, 0] } : { opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 14 }}
          transition={{ duration: otpState && !otpState.ok ? 0.42 : 0.2 }}
        >
          <p className="lgn-2fa-note">
            Kode 6 digit sudah dikirim ke <b>{masked || "email founder"}</b>. Berlaku 5 menit.
          </p>
          <label className="fld">
            Kode OTP
            <input
              className="cell otp-in"
              name="code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              autoComplete="one-time-code"
              placeholder="000000"
              autoFocus
              required
            />
          </label>
          <motion.button className="btn" disabled={otpPending} style={{ width: "100%" }} whileHover={{ scale: 1.015 }} whileTap={{ scale: 0.97 }}>
            {otpPending ? "Memverifikasi..." : "Verifikasi & Masuk"}
          </motion.button>
          <button
            type="button"
            className="btn sec"
            style={{ width: "100%" }}
            onClick={async () => {
              await cancel2faAction();
              setCancelled(true);
            }}
          >
            ← Kembali ke password
          </button>
          {otpState && !otpState.ok ? (
            <p className="msg bad" role="alert">
              {otpState.error}
            </p>
          ) : null}
        </motion.form>
      )}
    </AnimatePresence>
  );
}

export function GoogleLogin({ config }: { config: { apiKey: string; authDomain: string; projectId: string } }) {
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <div className="lf2">
      <button
        type="button"
        className="btn"
        style={{ width: "100%" }}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setErr(null);
          try {
            const { initializeApp, getApps } = await import("firebase/app");
            const { getAuth, GoogleAuthProvider, signInWithPopup, signOut } = await import("firebase/auth");
            const app = getApps()[0] ?? initializeApp(config);
            const auth = getAuth(app);
            const cred = await signInWithPopup(auth, new GoogleAuthProvider());
            const token = await cred.user.getIdToken();
            const r = await loginFirebase(token);
            await signOut(auth);
            if (r.ok) router.replace("/dashboard");
            else setErr(r.error);
          } catch {
            setErr("Login dibatalkan atau gagal.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Menunggu Google..." : "Masuk dengan Google"}
      </button>
      {err ? <p className="msg bad">{err}</p> : null}
    </div>
  );
}
