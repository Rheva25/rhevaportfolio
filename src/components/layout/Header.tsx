import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Menu, User, ArrowUpRight } from "lucide-react";
import { getPublicSiteSettings } from "@/lib/repositories/settingsPublic";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { SiteSwitcher } from "./SiteSwitcher";

import { getDictionary } from "@/i18n/getDictionary";
import { Locale } from "@/i18n/config";

import { getLocalizedText } from "@/lib/utils/localization";

export async function Header({ locale }: { locale: Locale }) {
  const settings = await getPublicSiteSettings();
  const siteName = settings?.siteName || "RHEVA";
  const t = await getDictionary(locale);

  // Use dynamic navigation from CMS, fallback to dictionary if CMS is empty
  const navItems = settings?.publicSite?.navigation?.filter(item => item.visible)?.sort((a, b) => Number(a.order || 0) - Number(b.order || 0)) || [];
  
  const links = navItems.length > 0 
    ? navItems.map(item => ({
        name: getLocalizedText(item.label as { id: string, en?: string }, locale),
        href: item.href.startsWith('http') ? item.href : `/${locale}${item.href.startsWith('/') ? item.href : `/${item.href}`}`
      }))
    : [
        { name: t.navigation.projects, href: `/${locale}/projects` },
        { name: t.navigation.apps, href: `/${locale}/apps` },
        { name: "Templates", href: `/${locale}/templates` },
        { name: t.navigation.services, href: `/${locale}/services` },
        { name: "Devlog: Unspoken", href: `/${locale}/devlog-unspoken` },
        { name: t.navigation.articles, href: `/${locale}/articles` },
        { name: t.navigation.about, href: `/${locale}/about` },
      ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
        <div className="flex items-center gap-3 shrink-0">
          <Link href={`/${locale}`} className="flex items-center gap-2.5 focus:outline-none">
            <img
              src="/iqbalabs-logo.png"
              alt={siteName}
              className="h-9 md:h-10 w-auto object-contain"
            />
          </Link>
          <div className="hidden lg:block">
            <SiteSwitcher locale={locale} active="portfolio" />
          </div>
        </div>
        <nav className="hidden md:flex items-center gap-7">
          <Link href={`/${locale}`} className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors py-5">
            {t.navigation.home}
          </Link>
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors py-5">
              {link.name}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4 shrink-0">
          <div className="hidden sm:block">
            <LanguageSwitcher currentLocale={locale} />
          </div>
          <a
            href={`https://studio.iqbalabs.id/?lang=${locale}#mulai`}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline", className: "hidden lg:inline-flex items-center gap-1.5 font-mono" })}
          >
            <span>{locale === "id" ? "Buat Website" : "Start a Project"}</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#007BFF]" />
          </a>
          <div className="hidden md:flex w-8 h-8 rounded-full bg-primary items-center justify-center">
            <User className="text-primary-foreground h-4 w-4" />
          </div>
          <Sheet>
            <SheetTrigger render={<Button variant="ghost" size="icon" className="md:hidden" />}>
              <Menu className="h-6 w-6" />
              <span className="sr-only">Toggle navigation menu</span>
            </SheetTrigger>
            <SheetContent side="right" className="flex flex-col gap-6 pt-12 w-3/4 sm:max-w-sm">
              <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
              <SheetDescription className="sr-only">Mobile navigation links</SheetDescription>
              
              {/* Mobile Site & Language Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SiteSwitcher locale={locale} active="portfolio" />
                <LanguageSwitcher currentLocale={locale} />
              </div>
              
              <nav className="flex flex-col gap-4 text-lg font-medium">
                <Link href={`/${locale}`} className="text-muted-foreground hover:text-foreground">
                  {t.navigation.home}
                </Link>
                {links.map((link) => (
                  <Link key={link.href} href={link.href} className="text-muted-foreground hover:text-foreground">
                    {link.name}
                  </Link>
                ))}
              </nav>
              <a
                href={`https://studio.iqbalabs.id/?lang=${locale}#mulai`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ size: "lg", className: "w-full mt-auto font-mono flex items-center justify-center gap-2" })}
              >
                <span>{locale === "id" ? "Buat Website di Studio" : "Start a Project in Studio"}</span>
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
