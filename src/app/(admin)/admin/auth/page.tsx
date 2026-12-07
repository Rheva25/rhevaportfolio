"use client";

import { Button } from "@/components/ui/button";
import { signInWithGoogle } from "@/lib/firebase/auth";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, ShieldCheck, ArrowUpRight, Layers, Sparkles, BookOpen } from "lucide-react";
import Link from "next/link";

export default function AdminAuthPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSignIn = async () => {
    try {
      setLoading(true);
      setError("");
      await signInWithGoogle();
      
      // On success, redirect to admin home.
      // The server layout will perform the superadmin check.
      router.push("/admin");
      router.refresh(); // Force server layout to re-run its checks
    } catch (err: unknown) {
      console.error(err);
      const errorCode = (err as { code?: string }).code;
      if (errorCode === "auth/popup-closed-by-user") {
        setError("Authentication was cancelled.");
      } else {
        setError("Google sign-in failed. Please try again.");
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#050506] text-white">
      {/* Left Brand & Architecture Panel (Desktop) */}
      <div className="hidden lg:flex lg:col-span-7 flex-col justify-between p-12 border-r border-white/10 relative overflow-hidden">
        {/* Subtle monochrome grid + precision blue ambient glow */}
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#007BFF]/15 blur-3xl" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="bg-white rounded-full px-4 py-1.5 inline-flex items-center shadow-sm">
            <img
              src="/iqbalabs-logo.png"
              alt="iqbalabs.id"
              className="h-7 w-auto object-contain"
            />
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-400 hover:text-white transition-colors"
          >
            <span>Public Site</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="relative z-10 max-w-xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs font-mono text-zinc-300">
            <span className="w-2 h-2 rounded-full bg-[#007BFF]" />
            <span>BUILD • EXPERIMENT • SHARE</span>
          </div>
          <h1 className="text-4xl xl:text-5xl font-bold tracking-tight leading-[1.08] text-white">
            Command Center for{" "}
            <span className="text-zinc-400 font-serif italic font-normal">
              iqbalabs.id
            </span>
            <span className="text-[#007BFF]">.</span>
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed max-w-md">
            Manage projects, experimental apps, bilingual site settings, and
            Devlog: Unspoken entries from one unified studio workspace.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-4">
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2">
              <Layers className="h-4 w-4 text-[#007BFF]" />
              <div className="text-xs font-semibold text-white">Build</div>
              <div className="text-[11px] text-zinc-500">Projects &amp; Portfolios</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2">
              <Sparkles className="h-4 w-4 text-[#007BFF]" />
              <div className="text-xs font-semibold text-white">Experiment</div>
              <div className="text-[11px] text-zinc-500">Apps &amp; AI Settings</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2">
              <BookOpen className="h-4 w-4 text-[#007BFF]" />
              <div className="text-xs font-semibold text-white">Share</div>
              <div className="text-[11px] text-zinc-500">Articles &amp; Devlogs</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs font-mono text-zinc-500">
          <span>RHEVA DEVELOPER PLATFORM</span>
          <span>PROTECTED BY FIREBASE AUTH</span>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 sm:p-10 relative">
        <div className="w-full max-w-sm space-y-8">
          {/* Mobile Logo */}
          <div className="lg:hidden flex justify-center">
            <div className="bg-white rounded-full px-4 py-1.5 inline-flex items-center">
              <img
                src="/iqbalabs-logo.png"
                alt="iqbalabs.id"
                className="h-7 w-auto object-contain"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0B0B0E] p-7 sm:p-8 shadow-2xl space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-zinc-400">
                <ShieldCheck className="h-3.5 w-3.5 text-[#007BFF]" />
                <span>Admin Access</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-white">
                Welcome back
              </h2>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Sign in with your authorized Google account to continue to the
                studio dashboard.
              </p>
            </div>

            {error && (
              <div className="p-3 text-xs rounded-lg bg-red-950/50 border border-red-900/70 text-red-400">
                {error}
              </div>
            )}

            <Button
              className="w-full bg-white text-[#050506] hover:bg-zinc-200 h-11 font-semibold rounded-xl cursor-pointer transition-all flex items-center justify-center gap-2.5"
              onClick={handleSignIn}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#007BFF]" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </>
              )}
            </Button>

            <div className="pt-4 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-zinc-500">
              <span>SUPERADMIN ONLY</span>
              <Link href="/" className="hover:text-white transition-colors">
                ← Back to site
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
