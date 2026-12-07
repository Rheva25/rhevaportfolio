"use client";

import { Locale } from "@/i18n/config";

export function SiteSwitcher({
  locale,
  active = "portfolio",
}: {
  locale: Locale;
  active?: "portfolio" | "studio";
}) {
  const studioUrl = `https://studio.iqbalabs.id/?lang=${locale}`;
  const portfolioUrl = `https://iqbalabs.id/${locale}`;

  return (
    <div
      role="group"
      aria-label="Switch site between Portfolio and Studio"
      className="inline-flex items-center p-0.5 rounded-full border border-border bg-muted/70 text-[11px] font-mono"
    >
      {active === "portfolio" ? (
        <span
          aria-current="page"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-foreground text-background font-semibold shadow-xs select-none"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#007BFF]" />
          Portfolio
        </span>
      ) : (
        <a
          href={portfolioUrl}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-muted-foreground hover:text-foreground transition-colors"
        >
          Portfolio
        </a>
      )}

      {active === "studio" ? (
        <span
          aria-current="page"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-foreground text-background font-semibold shadow-xs select-none"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#007BFF]" />
          Studio
        </span>
      ) : (
        <a
          href={studioUrl}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-muted-foreground hover:text-foreground transition-colors"
        >
          Studio
        </a>
      )}
    </div>
  );
}
