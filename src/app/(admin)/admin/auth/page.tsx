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
    <div className="min-h-screen retromac-desktop text-[#09090B] flex flex-col">
      {/* Classic Macintosh Menu Bar */}
      <header className="h-11 bg-white border-b-2 border-[#09090B] px-4 flex items-center justify-between text-xs font-bold">
        <div className="flex items-center gap-4">
          <img
            src="/iqbalabs-logo.png"
            alt="iqbalabs.id"
            className="h-6 w-auto object-contain"
          />
          <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            SYSTEM 7 · CMS WORKSTATION
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#09090B] hover:bg-[#09090B] hover:text-white transition-colors font-mono text-[11px]"
          >
            <span>PUBLIC SITE</span>
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </header>

      {/* Desktop Center Area */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-2xl grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Primary Retro-Mac Auth Window */}
          <div className="md:col-span-7 retromac-window">
            {/* Classic Pinstripe Titlebar */}
            <div className="border-b-2 border-[#09090B] px-2.5 py-1.5 flex items-center gap-2.5 bg-white">
              <span className="w-3.5 h-3.5 border-2 border-[#09090B] bg-white inline-block shrink-0" />
              <div className="flex-1 h-3 retromac-stripes" />
              <span className="font-mono text-[11px] font-black uppercase px-2 bg-white tracking-wider">
                IQBALABS_AUTH.SYS
              </span>
              <div className="flex-1 h-3 retromac-stripes" />
            </div>

            <div className="p-6 sm:p-7 space-y-6">
              <div className="space-y-2 border-b-2 border-dashed border-[#09090B] pb-5">
                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase px-2 py-0.5 bg-[#007BFF] text-white border border-[#09090B]">
                  <ShieldCheck className="h-3 w-3" />
                  <span>SUPERADMIN GATE</span>
                </div>
                <h1 className="text-2xl font-black uppercase tracking-tight text-[#09090B] pt-1">
                  Admin Control Room
                </h1>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Sign in with your authorized Google account to mount the
                  iqbalabs.id CMS desktop.
                </p>
              </div>

              {error && (
                <div className="p-3 text-xs font-mono bg-red-50 border-2 border-red-600 text-red-700 font-bold">
                  [ERROR] {error}
                </div>
              )}

              <Button
                className="w-full h-11 rounded-none bg-[#007BFF] hover:bg-[#0066D6] text-white font-mono text-xs font-black uppercase tracking-wider retromac-btn cursor-pointer flex items-center justify-center gap-2.5"
                onClick={handleSignIn}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>AUTHENTICATING...</span>
                  </>
                ) : (
                  <>
                    <span className="bg-white p-1 border border-[#09090B] inline-flex">
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" aria-hidden="true">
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
                    </span>
                    <span>Continue with Google</span>
                  </>
                )}
              </Button>

              <div className="flex items-center justify-between font-mono text-[10px] text-zinc-500 pt-1">
                <span>BUILD • EXPERIMENT • SHARE</span>
                <Link href="/" className="underline hover:text-[#09090B]">
                  ← EXIT
                </Link>
              </div>
            </div>
          </div>

          {/* Secondary Zine Terminal Window */}
          <div className="md:col-span-5 bg-[#09090B] text-white retromac-window-blue">
            <div className="border-b-2 border-zinc-800 px-3 py-1.5 flex items-center justify-between font-mono text-[11px]">
              <span className="font-bold">BOOT_LOG.TXT</span>
              <span className="text-[#007BFF] font-bold">● ONLINE</span>
            </div>
            <div className="p-4 font-mono text-[11px] space-y-2.5 leading-relaxed">
              <div className="text-zinc-400">&gt; mount iqbalabs.id</div>
              <div className="text-zinc-400">&gt; mount studio.iqbalabs.id</div>
              <div className="text-[#38BDF8]">&gt; firebase_auth: ready</div>
              <div className="pt-3 border-t border-zinc-800 grid grid-cols-1 gap-2 text-[10px] text-zinc-300">
                <div className="flex items-center gap-2">
                  <Layers className="h-3.5 w-3.5 text-[#007BFF]" />
                  <span>01 / BUILD · PROJECTS</span>
                </div>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-[#007BFF]" />
                  <span>02 / EXPERIMENT · APPS</span>
                </div>
                <div className="flex items-center gap-2">
                  <BookOpen className="h-3.5 w-3.5 text-[#007BFF]" />
                  <span>03 / SHARE · UNSPOKEN</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
