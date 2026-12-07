"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import {
  Menu,
  LayoutDashboard,
  FolderKanban,
  AppWindow,
  FileText,
  MessageSquare,
  Image as ImageIcon,
  Settings,
  LogOut,
  Globe,
  BookOpen,
  ArrowUpRight,
  Layers,
} from "lucide-react";
import { useState } from "react";
import { logOut } from "@/lib/firebase/auth";

export function AdminSidebar({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  const navGroups = [
    {
      label: "OVERVIEW",
      items: [{ name: "Dashboard", href: "/admin", icon: LayoutDashboard }],
    },
    {
      label: "BUILD",
      items: [
        { name: "Projects", href: "/admin/projects", icon: FolderKanban },
        { name: "Portfolios", href: "/admin/portfolios", icon: Globe },
        { name: "Apps", href: "/admin/apps", icon: AppWindow },
        { name: "Templates", href: "/admin/templates", icon: Layers },
      ],
    },
    {
      label: "SHARE",
      items: [
        { name: "Articles", href: "/admin/articles", icon: FileText },
        { name: "Devlog: Unspoken", href: "/admin/devlogs", icon: BookOpen },
      ],
    },
    {
      label: "SYSTEM",
      items: [
        { name: "Inquiries", href: "/admin/inquiries", icon: MessageSquare },
        { name: "Media", href: "/admin/media", icon: ImageIcon },
        { name: "Settings", href: "/admin/settings", icon: Settings },
      ],
    },
  ];

  return (
    <nav className="flex-1 overflow-y-auto py-3 px-2.5 flex flex-col gap-4">
      {navGroups.map((group) => (
        <div key={group.label} className="space-y-1">
          <div className="px-2 pb-1 text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-500 border-b border-dashed border-zinc-300">
            {group.label}
          </div>
          {group.items.map((link) => {
            const Icon = link.icon;
            const isActive =
              pathname === link.href ||
              (link.href !== "/admin" && pathname.startsWith(link.href));

            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onNavigate}
                className={`group flex items-center justify-between px-2.5 py-1.5 text-xs font-bold transition-colors border ${
                  isActive
                    ? "bg-[#09090B] text-white border-[#09090B]"
                    : "bg-transparent text-[#09090B] border-transparent hover:bg-[#09090B] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-3.5 w-3.5 ${
                      isActive ? "text-[#007BFF]" : "text-zinc-600 group-hover:text-[#007BFF]"
                    }`}
                  />
                  <span>{link.name}</span>
                </span>
                {isActive && (
                  <span className="font-mono text-[10px] text-[#38BDF8]">●</span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export function AdminShell({
  children,
  user,
}: {
  children: React.ReactNode;
  user?: { email?: string } | null;
}) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();

  const handleSignOut = async () => {
    try {
      await logOut();
      router.push("/admin/auth");
      router.refresh();
    } catch (error) {
      console.error("Sign out failed", error);
    }
  };

  const segments = pathname.split("/").filter(Boolean);
  const windowTitle =
    segments.length <= 1
      ? "IQBALABS_CMS // CONTROL_ROOM.EXE"
      : `IQBALABS_CMS // ${segments.slice(1).join("_").toUpperCase()}`;

  return (
    <div className="min-h-screen retromac-desktop text-[#09090B] flex flex-col">
      {/* Classic Macintosh Top Menu Bar */}
      <header className="sticky top-0 z-40 h-12 bg-white border-b-2 border-[#09090B] px-3 sm:px-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-5 min-w-0">
          {/* Mobile Finder Drawer Trigger */}
          <div className="lg:hidden">
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-none border-2 border-[#09090B] hover:bg-[#09090B] hover:text-white"
                  />
                }
              >
                <Menu className="h-4 w-4" />
                <span className="sr-only">Open admin menu</span>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-64 p-0 flex flex-col bg-white border-r-2 border-[#09090B] rounded-none"
              >
                <SheetTitle className="sr-only">Admin Navigation</SheetTitle>
                <div className="border-b-2 border-[#09090B] px-3 py-2 flex items-center gap-2 bg-white">
                  <span className="w-3 h-3 border-2 border-[#09090B] inline-block" />
                  <div className="flex-1 h-2.5 retromac-stripes" />
                  <span className="font-mono text-[10px] font-black">FINDER.DIR</span>
                  <div className="flex-1 h-2.5 retromac-stripes" />
                </div>
                <AdminSidebar pathname={pathname} onNavigate={() => setIsOpen(false)} />
                <div className="p-3 border-t-2 border-[#09090B] mt-auto">
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full py-2 px-3 bg-white font-mono text-xs font-bold uppercase flex items-center justify-center gap-2 retromac-btn cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </SheetContent>
            </Sheet>
          </div>

          <Link href="/admin" className="inline-flex items-center shrink-0">
            <img
              src="/iqbalabs-logo.png"
              alt="iqbalabs.id"
              className="h-6 sm:h-7 w-auto object-contain"
            />
          </Link>

          {/* Classic Menu Bar Links */}
          <nav className="hidden md:flex items-center gap-1 text-xs font-bold">
            <Link
              href="/admin"
              className="px-2 py-1 hover:bg-[#09090B] hover:text-white transition-colors"
            >
              Desk
            </Link>
            <Link
              href="/admin/projects"
              className="px-2 py-1 hover:bg-[#09090B] hover:text-white transition-colors"
            >
              Projects
            </Link>
            <Link
              href="/admin/devlogs"
              className="px-2 py-1 hover:bg-[#09090B] hover:text-white transition-colors"
            >
              Devlog
            </Link>
            <Link
              href="/admin/settings"
              className="px-2 py-1 hover:bg-[#09090B] hover:text-white transition-colors"
            >
              Settings
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            href="/"
            target="_blank"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 border border-[#09090B] font-mono text-[11px] font-bold hover:bg-[#09090B] hover:text-white transition-colors"
          >
            <span>LIVE</span>
            <ArrowUpRight className="h-3 w-3" />
          </Link>
          <a
            href="https://studio.iqbalabs.id"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 border border-[#09090B] bg-[#007BFF] text-white font-mono text-[11px] font-bold hover:bg-[#0066D6] transition-colors"
          >
            <span>STUDIO</span>
            <ArrowUpRight className="h-3 w-3" />
          </a>
          <span className="hidden xl:inline font-mono text-[11px] text-zinc-500">
            {user?.email}
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 border-2 border-[#09090B] bg-white hover:bg-[#09090B] hover:text-white font-mono text-[11px] font-bold transition-colors cursor-pointer"
            title="Sign Out"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">EXIT</span>
          </button>
        </div>
      </header>

      {/* Desktop Workspace: Floating Finder Window + Active CMS Window */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto p-3 sm:p-5 lg:p-6 flex items-start gap-6">
        {/* Desktop Floating Finder Sidebar Window */}
        <aside className="hidden lg:flex w-60 shrink-0 flex-col retromac-window sticky top-18 max-h-[calc(100vh-6rem)]">
          <div className="border-b-2 border-[#09090B] px-2.5 py-1.5 flex items-center gap-2 bg-white">
            <span className="w-3 h-3 border-2 border-[#09090B] bg-white inline-block shrink-0" />
            <div className="flex-1 h-2.5 retromac-stripes" />
            <span className="font-mono text-[10px] font-black px-1.5 bg-white">
              FINDER.DIR
            </span>
            <div className="flex-1 h-2.5 retromac-stripes" />
          </div>
          <AdminSidebar pathname={pathname} />
          <div className="border-t-2 border-[#09090B] px-3 py-1.5 bg-zinc-50 font-mono text-[10px] text-zinc-500 flex items-center justify-between">
            <span>IQBALABS OS</span>
            <span className="text-[#007BFF] font-bold">● OK</span>
          </div>
        </aside>

        {/* Active Main Content Window */}
        <div className="flex-1 min-w-0 retromac-window">
          {/* Pinstripe Window Titlebar */}
          <div className="border-b-2 border-[#09090B] px-3 py-1.5 flex items-center gap-3 bg-white">
            <span className="w-3.5 h-3.5 border-2 border-[#09090B] bg-white inline-block shrink-0" />
            <div className="flex-1 h-3 retromac-stripes" />
            <span className="font-mono text-[11px] font-black uppercase px-2 bg-white truncate max-w-[65%] tracking-wider">
              {windowTitle}
            </span>
            <div className="flex-1 h-3 retromac-stripes" />
          </div>

          <main className="p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
