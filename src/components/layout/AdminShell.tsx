"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
  Layers
} from "lucide-react";
import { useState } from "react";
import { logOut } from "@/lib/firebase/auth";
import { useRouter } from "next/navigation";

export function AdminSidebar({ 
  pathname, 
  onNavigate 
}: { 
  pathname: string;
  onNavigate?: () => void;
}) {
  const navGroups = [
    {
      label: "Overview",
      items: [
        { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
      ],
    },
    {
      label: "Build",
      items: [
        { name: "Projects", href: "/admin/projects", icon: FolderKanban },
        { name: "Portfolios", href: "/admin/portfolios", icon: Globe },
        { name: "Apps", href: "/admin/apps", icon: AppWindow },
        { name: "Templates", href: "/admin/templates", icon: Layers },
      ],
    },
    {
      label: "Share",
      items: [
        { name: "Articles", href: "/admin/articles", icon: FileText },
        { name: "Devlog: Unspoken", href: "/admin/devlogs", icon: BookOpen },
      ],
    },
    {
      label: "System",
      items: [
        { name: "Inquiries", href: "/admin/inquiries", icon: MessageSquare },
        { name: "Media", href: "/admin/media", icon: ImageIcon },
        { name: "Settings", href: "/admin/settings", icon: Settings },
      ],
    },
  ];

  return (
    <nav className="flex-1 overflow-y-auto py-4 flex flex-col gap-5 px-3">
      {navGroups.map((group) => (
        <div key={group.label} className="space-y-1">
          <div className="px-3 pb-1 text-[10px] font-mono uppercase tracking-[0.18em] text-muted-foreground/60">
            {group.label}
          </div>
          {group.items.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href || (link.href !== "/admin" && pathname.startsWith(link.href));

            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onNavigate}
                className={`group flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-all ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${isActive ? "text-[#007BFF]" : "text-muted-foreground group-hover:text-foreground"}`} />
                  {link.name}
                </span>
                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#007BFF]" />
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export function AdminHeader({ user, pathname }: { user: { email?: string } | null | undefined; pathname: string }) {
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

  // Generate breadcrumb text
  const segments = pathname.split("/").filter(Boolean);
  const breadcrumbText = segments.map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(" / ");

  return (
    <header className="hidden md:flex h-14 items-center gap-4 border-b bg-background/95 backdrop-blur px-6 sticky top-0 z-30 justify-between">
      <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
        <span className="w-1.5 h-1.5 rounded-full bg-[#007BFF]" />
        <span>{breadcrumbText || "Admin"}</span>
      </div>
      <div className="flex items-center gap-3">
        <Link
          href="/"
          target="_blank"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground border border-border px-2.5 py-1.5 rounded-md transition-colors"
        >
          <span>Live Site</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
        <div className="h-4 w-[1px] bg-border" />
        <span className="text-xs font-mono text-muted-foreground hidden lg:inline">{user?.email}</span>
        <Button variant="ghost" size="sm" onClick={handleSignOut} className="gap-2 cursor-pointer">
          <LogOut className="h-4 w-4" />
          <span className="sr-only lg:not-sr-only">Sign Out</span>
        </Button>
      </div>
    </header>
  );
}

export function AdminShell({ children, user }: { children: React.ReactNode; user?: { email?: string } | null }) {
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

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col fixed inset-y-0 left-0 border-r bg-sidebar">
        <div className="h-14 flex items-center justify-between px-4 border-b">
          <Link href="/admin" className="flex items-center gap-2.5">
            <div className="bg-white rounded-md px-2 py-0.5 border border-border/50">
              <img src="/iqbalabs-logo.png" alt="iqbalabs.id" className="h-6 w-auto object-contain" />
            </div>
          </Link>
          <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-muted text-muted-foreground">CMS</span>
        </div>
        <AdminSidebar pathname={pathname} />
      </aside>

      {/* Mobile Drawer & Header */}
      <div className="md:hidden flex h-14 items-center justify-between px-4 border-b bg-background sticky top-0 z-40">
        <div className="flex items-center gap-4">
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger render={<Button variant="ghost" size="icon" className="-ml-2" />}>
              <Menu className="h-5 w-5" />
              <span className="sr-only">Open admin menu</span>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0 flex flex-col">
              <SheetTitle className="sr-only">Admin Navigation</SheetTitle>
              <div className="h-14 flex items-center justify-between px-4 border-b">
                <div className="bg-white rounded-md px-2 py-0.5 border border-border/50">
                  <img src="/iqbalabs-logo.png" alt="iqbalabs.id" className="h-6 w-auto object-contain" />
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-muted text-muted-foreground">CMS</span>
              </div>
              <AdminSidebar pathname={pathname} onNavigate={() => setIsOpen(false)} />
              <div className="p-4 border-t mt-auto">
                <Button variant="outline" className="w-full justify-start gap-2" onClick={handleSignOut}>
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              </div>
            </SheetContent>
          </Sheet>
          <div className="font-semibold text-sm capitalize">
            {pathname.split("/").pop() || "Dashboard"}
          </div>
        </div>
      </div>

      <div className="md:pl-64 flex flex-col min-h-screen">
        <AdminHeader user={user} pathname={pathname} />
        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
