"use client";
import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { loginFirebase, loginPassword, type Result } from "@/app/actions/founder";

export function PasswordForm() {
  const [state, action, pending] = useActionState<Result | null, FormData>(loginPassword, null);
  return (
    <motion.form
      action={action}
      className="lf2"
      key={state && !state.ok ? "err" : "ok"}
      animate={state && !state.ok ? { x: [0, -10, 10, -8, 8, -4, 0] } : { x: 0 }}
      transition={{ duration: 0.45 }}
    >
      <label className="fld">
        Password
        <input className="cell" type="password" name="password" autoComplete="current-password" autoFocus required />
      </label>
      <motion.button className="btn" disabled={pending} style={{ width: "100%" }} whileHover={{ scale: 1.015 }} whileTap={{ scale: 0.97 }}>
        {pending ? "Memeriksa..." : "Masuk"}
      </motion.button>
      {state && !state.ok ? <p className="msg bad">{state.error}</p> : null}
    </motion.form>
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
