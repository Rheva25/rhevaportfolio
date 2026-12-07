import Link from "next/link";
import { Locale } from "@/i18n/config";
import { ArrowUpRight, Key, Calculator, FileCheck2, Activity } from "lucide-react";
import { getPublicSiteSettings } from "@/lib/repositories/settingsPublic";
import { getLocalizedText } from "@/lib/utils/localization";
import { FadeUp, StaggerContainer, StaggerItem } from "@/components/ui/motion";

export async function Contact({ locale }: { locale: Locale }) {
  const settings = await getPublicSiteSettings();
  const primaryEmail = settings?.contact?.primaryEmail || "rheva@example.com";
  const availabilityStatus = settings?.contact?.availabilityStatus?.id 
    ? getLocalizedText(settings.contact.availabilityStatus as { id: string; en?: string }, locale)
    : "Open for Q2 2025 projects";

  const studioUrl = `https://studio.iqbalabs.id/?lang=${locale}#mulai`;
  const isId = locale === "id";

  const steps = isId
    ? [
        { icon: Calculator, code: "01", title: "Pilih Kebutuhan & Estimasi", desc: "Hitung kisaran biaya & waktu pengerjaan secara transparan." },
        { icon: FileCheck2, code: "02", title: "Analisis & Proposal Otomatis", desc: "Dapatkan ringkasan arsitektur dan dokumen penawaran resmi." },
        { icon: Activity, code: "03", title: "Live Progress Tracking", desc: "Pantau milestone pengerjaan langsung lewat link privat klien." },
      ]
    : [
        { icon: Calculator, code: "01", title: "Scope & Instant Estimator", desc: "Configure your website requirements and see transparent pricing." },
        { icon: FileCheck2, code: "02", title: "AI Brief & Formal Proposal", desc: "Receive a structured architecture summary and project proposal." },
        { icon: Activity, code: "03", title: "Live Progress Tracking", desc: "Monitor milestones and deliverables via your private client portal." },
      ];

  return (
    <section className="w-full bg-card py-24 md:py-32 border-t border-border" id="contact">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <FadeUp className="rounded-2xl bg-muted/30 border border-border p-8 md:p-14 shadow-sm relative overflow-hidden">
          <div className="relative z-10 space-y-10">
            <div className="max-w-3xl">
              {/* Status + Ecosystem tag */}
              <div className="flex flex-wrap items-center gap-2.5 mb-8">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-sm bg-background border border-border text-foreground font-mono text-[11px] font-medium shadow-sm uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  {availabilityStatus}
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-background border border-border text-muted-foreground font-mono text-[11px] uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#007BFF]"></span>
                  studio.iqbalabs.id
                </div>
              </div>

              <h2 className="text-4xl md:text-6xl font-serif italic text-foreground tracking-tight mb-6">
                {isId ? "Siap membangun website Anda?" : "Have a website or system to build?"}
              </h2>

              <p className="text-lg md:text-xl text-muted-foreground font-light leading-relaxed max-w-2xl">
                {isId
                  ? "Semua konsultasi dan pemesanan website sekarang terpusat di iqbalabs Studio — lengkap dengan kalkulator estimasi, analisis kebutuhan, dan pantauan progres langsung."
                  : "All client inquiries and website builds now run through iqbalabs Studio — complete with an instant scope estimator, structured brief analysis, and live progress tracking."}
              </p>
            </div>

            {/* 3-Step Studio Bridge Preview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {steps.map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.code}
                    className="rounded-xl border border-border bg-background/80 p-5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                      <span>STEP {step.code}</span>
                      <Icon className="h-4 w-4 text-[#007BFF]" />
                    </div>
                    <h3 className="font-semibold text-sm text-foreground">{step.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{step.desc}</p>
                  </div>
                );
              })}
            </div>

            {/* Interactive CTAs */}
            <StaggerContainer delay={0.2} className="flex flex-wrap items-center gap-4">
              <StaggerItem>
                <a
                  href={studioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative flex items-center gap-2.5 px-8 h-14 rounded-lg bg-foreground text-background font-mono text-xs uppercase tracking-widest transition-all hover:bg-foreground/90 overflow-hidden"
                >
                  <span className="relative z-10 flex items-center gap-2">
                    <span>{isId ? "Mulai Buat Website di Studio" : "Launch Project in Studio"}</span>
                    <ArrowUpRight className="h-4 w-4 text-[#007BFF]" />
                  </span>
                  <div className="absolute inset-0 w-0 bg-white/15 transition-all duration-500 ease-out group-hover:w-full"></div>
                </a>
              </StaggerItem>
              <StaggerItem>
                <Link href={`/${locale}/apps`} className="group flex items-center gap-2 px-8 h-14 rounded-lg bg-transparent border border-foreground/20 text-foreground font-mono text-xs uppercase tracking-widest transition-all hover:border-foreground/50 hover:bg-muted/50">
                  <Key className="h-4 w-4" />
                  <span>{isId ? "Jelajahi Produk" : "Explore Products"}</span>
                </Link>
              </StaggerItem>
            </StaggerContainer>

            {/* Direct Inquiries & SLA Footer */}
            <FadeUp delay={0.4} className="pt-8 border-t border-border/50 font-mono text-xs text-muted-foreground flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 uppercase tracking-wider">
              <div>
                Direct email: <a className="text-foreground hover:opacity-70 transition-opacity font-semibold ml-1" href={`mailto:${primaryEmail}`}>{primaryEmail}</a>
              </div>
              <span className="hidden sm:inline text-muted-foreground/30">&bull;</span>
              <div className="text-foreground font-medium opacity-80">Response guaranteed within 24 hours</div>
            </FadeUp>
          </div>
          
          {/* Subtle background decoration */}
          <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-foreground/5 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-0 right-20 w-40 h-40 bg-[#007BFF]/5 rounded-full blur-3xl pointer-events-none"></div>
        </FadeUp>
      </div>
    </section>
  );
}
