import { projectsAdminRepository } from "@/lib/repositories/projectsAdmin";
import { productsAdminRepository } from "@/lib/repositories/productsAdmin";
import { articlesAdminRepository } from "@/lib/repositories/articlesAdmin";
import { inquiriesAdminRepository } from "@/lib/repositories/inquiriesAdmin";
import { devlogsAdminRepository } from "@/lib/repositories/devlogsAdmin";
import { FolderGit2, AppWindow, FileText, MessageSquare, AlertTriangle, BookOpen, Plus, Settings, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Project } from "@/lib/validations/project";
import { Inquiry } from "@/lib/validations/inquiry";
import { DevlogEntry } from "@/lib/validations/devlog";

function formatDistanceToNow(date: Date) {
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const daysDifference = Math.round((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  
  if (Math.abs(daysDifference) < 1) {
    const hoursDifference = Math.round((date.getTime() - Date.now()) / (1000 * 60 * 60));
    if (Math.abs(hoursDifference) < 1) {
      const minutesDifference = Math.round((date.getTime() - Date.now()) / (1000 * 60));
      return rtf.format(minutesDifference, "minute");
    }
    return rtf.format(hoursDifference, "hour");
  }
  return rtf.format(daysDifference, "day");
}

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  let isFirebaseConfigured = true;
  let errorMsg = "";
  const stats = {
    projects: 0,
    products: 0,
    articles: 0,
    devlogs: 0,
    newInquiries: 0,
  };
  let recentInquiries: Inquiry[] = [];
  let recentProjects: Project[] = [];
  let recentDevlogs: DevlogEntry[] = [];

  try {
    const [projects, products, articles, inquiries, devlogs] = await Promise.all([
      projectsAdminRepository.getProjects(),
      productsAdminRepository.getProducts(),
      articlesAdminRepository.getArticles(),
      inquiriesAdminRepository.getInquiries(),
      devlogsAdminRepository.getDevlogs(),
    ]);

    stats.projects = projects.length;
    stats.products = products.length;
    stats.articles = articles.length;
    stats.devlogs = devlogs.length;
    stats.newInquiries = inquiries.filter(i => i.status === "New").length;

    recentInquiries = inquiries.slice(0, 5);
    recentProjects = projects.slice(0, 5);
    recentDevlogs = devlogs.slice(0, 4);
  } catch (e: unknown) {
    console.error("Dashboard error:", e);
    isFirebaseConfigured = false;
    errorMsg = (e as Error).message || "Unknown error";
  }

  return (
    <div className="space-y-8">
      {/* Studio Header + Quick Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-border">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-muted-foreground">
            <span className="w-1.5 h-1.5 rounded-full bg-[#007BFF]" />
            <span>iqbalabs.id · Studio Overview</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Manage builds, experiments, and Devlog: Unspoken entries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/projects/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 transition-opacity"
          >
            <Plus className="h-3.5 w-3.5 text-[#007BFF]" />
            <span>New Project</span>
          </Link>
          <Link
            href="/admin/devlogs/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-card text-xs font-medium hover:bg-muted transition-colors"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>New Devlog</span>
          </Link>
          <Link
            href="/admin/articles/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-card text-xs font-medium hover:bg-muted transition-colors"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>New Article</span>
          </Link>
          <Link
            href="/admin/settings"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-card text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Settings</span>
          </Link>
        </div>
      </div>
      
      {!isFirebaseConfigured ? (
        <div className="p-6 bg-red-950/20 border border-red-900/50 rounded-xl flex items-start gap-4">
          <AlertTriangle className="h-6 w-6 text-red-500 shrink-0" />
          <div>
            <h3 className="text-lg font-semibold text-red-500 mb-2">Firebase is Not Fully Configured</h3>
            <p className="text-muted-foreground mb-4">
              The application failed to connect to Firestore. Ensure that the Service Account key is configured in the environment variables and the database is accessible.
            </p>
            <div className="p-4 bg-black/50 font-mono text-xs text-red-400 rounded overflow-auto">
              {errorMsg}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link href="/admin/projects" className="group p-5 rounded-xl border border-border bg-card hover:border-foreground/25 transition-all flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between text-muted-foreground font-mono text-[11px] uppercase tracking-wider">
                <span className="flex items-center gap-2">
                  <FolderGit2 className="h-4 w-4 text-[#007BFF]" />
                  Projects
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-bold tracking-tight">{stats.projects}</span>
                <span className="text-xs text-muted-foreground">Builds</span>
              </div>
            </Link>

            <Link href="/admin/apps" className="group p-5 rounded-xl border border-border bg-card hover:border-foreground/25 transition-all flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between text-muted-foreground font-mono text-[11px] uppercase tracking-wider">
                <span className="flex items-center gap-2">
                  <AppWindow className="h-4 w-4 text-[#007BFF]" />
                  Apps &amp; Tools
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-bold tracking-tight">{stats.products}</span>
                <span className="text-xs text-muted-foreground">Experiments</span>
              </div>
            </Link>

            <Link href="/admin/devlogs" className="group p-5 rounded-xl border border-border bg-card hover:border-foreground/25 transition-all flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between text-muted-foreground font-mono text-[11px] uppercase tracking-wider">
                <span className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#007BFF]" />
                  Writing
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-bold tracking-tight">{stats.devlogs + stats.articles}</span>
                <span className="text-xs font-mono text-muted-foreground">{stats.devlogs} devlogs · {stats.articles} articles</span>
              </div>
            </Link>

            <Link href="/admin/inquiries" className="group p-5 rounded-xl border border-border bg-card hover:border-foreground/25 transition-all flex flex-col justify-between gap-4 relative overflow-hidden">
              <div className="flex items-center justify-between text-muted-foreground font-mono text-[11px] uppercase tracking-wider relative z-10">
                <span className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-[#007BFF]" />
                  New Inquiries
                </span>
                {stats.newInquiries > 0 && (
                  <span className="w-2 h-2 rounded-full bg-[#007BFF]" />
                )}
              </div>
              <div className="flex items-baseline justify-between relative z-10">
                <span className="text-3xl font-bold tracking-tight">{stats.newInquiries}</span>
                <span className="text-xs text-muted-foreground">Unread</span>
              </div>
              {stats.newInquiries > 0 && (
                <div className="absolute top-0 right-0 w-24 h-24 bg-[#007BFF]/10 rounded-full blur-2xl -mr-8 -mt-8 pointer-events-none" />
              )}
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent Inquiries */}
            <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden flex flex-col">
              <div className="p-6 border-b border-border flex items-center justify-between">
                <h3 className="font-semibold">Recent Inquiries</h3>
                <Link href="/admin/inquiries" className="text-xs text-primary hover:underline">View All</Link>
              </div>
              <div className="flex-1">
                {recentInquiries.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground text-sm">
                    No inquiries found.
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {recentInquiries.map((inq) => (
                      <Link 
                        key={inq.id} 
                        href={`/admin/inquiries/${inq.id}`}
                        className="p-4 flex flex-col gap-1 hover:bg-muted/50 transition-colors block"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-sm">{inq.name}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                            inq.status === 'New' ? 'bg-blue-500/10 text-blue-500' : 'bg-muted text-muted-foreground'
                          }`}>
                            {inq.status}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground truncate">{inq.inquiryType}</div>
                        {!!inq.createdAt && (
                          <div className="text-[10px] text-muted-foreground/50 mt-1">
                            {formatDistanceToNow(new Date((inq.createdAt as { _seconds?: number })?._seconds ? (inq.createdAt as { _seconds: number })._seconds * 1000 : (inq.createdAt as string | number)))} ago
                          </div>
                        )}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Recent Projects */}
            <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden flex flex-col">
              <div className="p-6 border-b border-border flex items-center justify-between">
                <h3 className="font-semibold">Recent Projects</h3>
                <Link href="/admin/projects" className="text-xs text-primary hover:underline">View All</Link>
              </div>
              <div className="flex-1">
                {recentProjects.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground text-sm">
                    No projects found.
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {recentProjects.map((p) => (
                      <Link 
                        key={p.id} 
                        href={`/admin/projects/${p.id}`}
                        className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors block"
                      >
                        <div className="flex flex-col gap-1">
                          <span className="font-medium text-sm">{(p.title as {id?: string})?.id || ""}</span>
                          <span className="text-xs text-muted-foreground truncate max-w-[200px]">{p.category}</span>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                          p.visibility === 'Published' ? 'bg-green-500/10 text-green-500' : 'bg-muted text-muted-foreground'
                        }`}>
                          {p.visibility}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {/* Recent Devlogs */}
            <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden flex flex-col">
              <div className="p-5 border-b border-border flex items-center justify-between">
                <h3 className="font-semibold text-sm">Devlog: Unspoken</h3>
                <Link href="/admin/devlogs" className="text-xs text-[#007BFF] hover:underline">View All</Link>
              </div>
              <div className="flex-1">
                {recentDevlogs.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground text-sm">
                    No devlogs found.
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {recentDevlogs.map((d) => (
                      <Link
                        key={d.id}
                        href={`/admin/devlogs/${d.id}`}
                        className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors block"
                      >
                        <div className="flex flex-col gap-1 min-w-0 pr-3">
                          <span className="font-medium text-sm truncate">{d.title}</span>
                          <span className="text-xs text-muted-foreground truncate">{d.category}</span>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono shrink-0 ${
                          d.status === 'published' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-muted text-muted-foreground'
                        }`}>
                          {d.status}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
