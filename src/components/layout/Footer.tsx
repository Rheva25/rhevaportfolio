import Link from "next/link";
import { getPublicSiteSettings } from "@/lib/repositories/settingsPublic";

import { Locale } from "@/i18n/config";

import { getDictionary } from "@/i18n/getDictionary";

import { getLocalizedText } from "@/lib/utils/localization";

export async function Footer({ locale }: { locale: Locale }) {
  const settings = await getPublicSiteSettings();
  const siteName = settings?.siteName || "RHEVA";
  const year = new Date().getFullYear();
  const fullName = settings?.profile?.fullName || "Rheva Iqbal Abdillah";
  const t = await getDictionary(locale);

  const defaultSocials = [
    { platform: "GitHub", url: "https://github.com/rheva25" },
    { platform: "LinkedIn", url: "https://linkedin.com/in/raden-rheva25" }
  ];
  const socials = settings?.socialLinks?.length ? settings.socialLinks : defaultSocials;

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
      { name: t.navigation.articles, href: `/${locale}/articles` },
    ];

  return (
    <footer className="w-full border-t border-border bg-background py-8 md:py-12 mt-auto">
      <div className="max-w-7xl mx-auto px-4 md:px-6 flex flex-col md:flex-row items-center justify-between gap-6 text-sm text-muted-foreground">
        <div className="flex items-center gap-3">
          <Link href={`/${locale}`} className="inline-flex items-center focus:outline-none">
            <img
              src="/iqbalabs-logo.png"
              alt={siteName}
              className="h-7 w-auto object-contain"
            />
          </Link>
          <span>&copy; {year} {fullName}.</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-6">
          {links.map(link => (
            <Link key={link.href} href={link.href} className="hover:text-foreground transition-colors">{link.name}</Link>
          ))}
          <a
            href={`https://studio.iqbalabs.id/?lang=${locale}#mulai`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground transition-colors font-medium text-foreground/90"
          >
            Studio ↗
          </a>
          {socials.map(social => (
            <a key={social.platform} href={social.url} target="_blank" rel="noopener noreferrer" className="hover:text-foreground transition-colors capitalize">
              {social.platform}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
