import { projectsAdminRepository } from "@/lib/repositories/projectsAdmin";
import { productsAdminRepository } from "@/lib/repositories/productsAdmin";
import { articlesAdminRepository } from "@/lib/repositories/articlesAdmin";
import { inquiriesAdminRepository } from "@/lib/repositories/inquiriesAdmin";
import { devlogsAdminRepository } from "@/lib/repositories/devlogsAdmin";
import {
  FolderGit2,
  AppWindow,
  MessageSquare,
  AlertTriangle,
  BookOpen,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { Project } from "@/lib/validations/project";
import { Inquiry } from "@/lib/validations/inquiry";
import { DevlogEntry } from "@/lib/validations/devlog";
import { QuickCommandWindow } from "@/components/layout/QuickCommandWindow";

function formatDistanceToNow(date: Date) {
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const daysDifference = Math.round(
    (date.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );

  if (Math.abs(daysDifference) < 1) {
    const hoursDifference = Math.round(
      (date.getTime() - Date.now()) / (1000 * 60 * 60)
    );
    if (Math.abs(hoursDifference) < 1) {
      const minutesDifference = Math.round(
        (date.getTime() - Date.now()) / (1000 * 60)
      );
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
    stats.newInquiries = inquiries.filter((i) => i.status === "New").length;

    recentInquiries = inquiries.slice(0, 5);
    recentProjects = projects.slice(0, 5);
    recentDevlogs = devlogs.slice(0, 5);
  } catch (e: unknown) {
    console.error("Dashboard error:", e);
    isFirebaseConfigured = false;
    errorMsg = (e as Error).message || "Unknown error";
  }

  return (
    <div className="space-y-8">
      {/* Control Room Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b-2 border-dashed border-[#09090B]">
        <div>
          <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#007BFF]">
            BUILD • EXPERIMENT • SHARE
          </div>
          <h1 className="text-3xl font-black uppercase tracking-tight text-[#09090B] mt-0.5">
            Control Room
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/devlogs/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#007BFF] text-white font-mono text-xs font-black uppercase retromac-btn"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Devlog</span>
          </Link>
          <Link
            href="/admin/projects/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white text-[#09090B] font-mono text-xs font-black uppercase retromac-btn"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Project</span>
          </Link>
          <Link
            href="/admin/articles/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white text-[#09090B] font-mono text-xs font-black uppercase retromac-btn"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Article</span>
          </Link>
        </div>
      </div>

      {!isFirebaseConfigured ? (
        <div className="p-5 bg-red-50 border-2 border-red-600 flex items-start gap-4">
          <AlertTriangle className="h-6 w-6 text-red-600 shrink-0" />
          <div>
            <h3 className="text-base font-black uppercase text-red-700 mb-1">
              Firebase Not Configured
            </h3>
            <p className="text-xs text-red-900/80 mb-3">
              Ensure Service Account credentials are set in environment variables.
            </p>
            <div className="p-3 bg-[#09090B] font-mono text-xs text-red-400 overflow-auto">
              {errorMsg}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Zine Stamp Stats + Interactive QUICK_CMD Window */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
            <div className="xl:col-span-7 grid grid-cols-2 gap-4">
              <Link
                href="/admin/projects"
                className="group border-2 border-[#09090B] p-4 bg-zinc-50 hover:bg-[#09090B] hover:text-white transition-colors flex flex-col justify-between"
              >
                <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider">
                  <span>01 / PROJECTS</span>
                  <FolderGit2 className="h-4 w-4 text-[#007BFF]" />
                </div>
                <div className="mt-4 flex items-baseline justify-between">
                  <span className="text-4xl font-black font-mono">
                    {String(stats.projects).padStart(2, "0")}
                  </span>
                  <span className="font-mono text-[10px] opacity-70">OPEN ↗</span>
                </div>
              </Link>

              <Link
                href="/admin/apps"
                className="group border-2 border-[#09090B] p-4 bg-zinc-50 hover:bg-[#09090B] hover:text-white transition-colors flex flex-col justify-between"
              >
                <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider">
                  <span>02 / APPS</span>
                  <AppWindow className="h-4 w-4 text-[#007BFF]" />
                </div>
                <div className="mt-4 flex items-baseline justify-between">
                  <span className="text-4xl font-black font-mono">
                    {String(stats.products).padStart(2, "0")}
                  </span>
                  <span className="font-mono text-[10px] opacity-70">OPEN ↗</span>
                </div>
              </Link>

              <Link
                href="/admin/devlogs"
                className="group border-2 border-[#09090B] p-4 bg-[#F5F1E8] text-[#24221F] hover:bg-[#09090B] hover:text-white transition-colors flex flex-col justify-between"
              >
                <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider">
                  <span>03 / WRITING</span>
                  <BookOpen className="h-4 w-4" />
                </div>
                <div className="mt-4 flex items-baseline justify-between">
                  <span className="text-4xl font-black font-mono">
                    {String(stats.devlogs + stats.articles).padStart(2, "0")}
                  </span>
                  <span className="font-mono text-[10px] opacity-75">
                    {stats.devlogs}D · {stats.articles}A
                  </span>
                </div>
              </Link>

              <Link
                href="/admin/inquiries"
                className={`group border-2 border-[#09090B] p-4 transition-colors flex flex-col justify-between ${
                  stats.newInquiries > 0
                    ? "bg-[#007BFF] text-white hover:bg-[#09090B]"
                    : "bg-zinc-50 hover:bg-[#09090B] hover:text-white"
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider">
                  <span>04 / INQUIRIES</span>
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div className="mt-4 flex items-baseline justify-between">
                  <span className="text-4xl font-black font-mono">
                    {String(stats.newInquiries).padStart(2, "0")}
                    {stats.newInquiries > 0 ? "!" : ""}
                  </span>
                  <span className="font-mono text-[10px] opacity-80">UNREAD</span>
                </div>
              </Link>
            </div>

            <div className="xl:col-span-5">
              <QuickCommandWindow
                unreadInquiries={stats.newInquiries}
                totalDevlogs={stats.devlogs}
                totalProjects={stats.projects}
              />
            </div>
          </div>

          {/* Classic Finder Directory Lists */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Devlog: Unspoken Directory */}
            <div className="border-2 border-[#09090B] bg-[#F5F1E8]/50 flex flex-col">
              <div className="px-4 py-2.5 border-b-2 border-[#09090B] bg-[#F5F1E8] flex items-center justify-between">
                <span className="font-mono text-xs font-black uppercase">
                  DEVLOG_UNSPOKEN/
                </span>
                <Link
                  href="/admin/devlogs"
                  className="font-mono text-[10px] font-bold underline hover:text-[#007BFF]"
                >
                  VIEW ALL
                </Link>
              </div>
              <div className="divide-y-2 divide-[#09090B] flex-1">
                {recentDevlogs.length === 0 ? (
                  <div className="p-6 text-center font-mono text-xs text-zinc-500">
                    [EMPTY DIRECTORY]
                  </div>
                ) : (
                  recentDevlogs.map((d) => (
                    <Link
                      key={d.id}
                      href={`/admin/devlogs/${d.id}`}
                      className="p-3.5 flex items-center justify-between gap-2 hover:bg-[#09090B] hover:text-white transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-xs truncate">{d.title}</div>
                        <div className="font-mono text-[10px] opacity-60 truncate">
                          {d.category}
                        </div>
                      </div>
                      <span className="font-mono text-[10px] uppercase border border-current px-1.5 py-0.5 shrink-0">
                        {d.status}
                      </span>
                    </Link>
                  ))
                )}
              </div>
            </div>

            {/* Projects Directory */}
            <div className="border-2 border-[#09090B] bg-white flex flex-col">
              <div className="px-4 py-2.5 border-b-2 border-[#09090B] bg-zinc-100 flex items-center justify-between">
                <span className="font-mono text-xs font-black uppercase">
                  PROJECTS/
                </span>
                <Link
                  href="/admin/projects"
                  className="font-mono text-[10px] font-bold underline hover:text-[#007BFF]"
                >
                  VIEW ALL
                </Link>
              </div>
              <div className="divide-y-2 divide-[#09090B] flex-1">
                {recentProjects.length === 0 ? (
                  <div className="p-6 text-center font-mono text-xs text-zinc-500">
                    [EMPTY DIRECTORY]
                  </div>
                ) : (
                  recentProjects.map((p) => (
                    <Link
                      key={p.id}
                      href={`/admin/projects/${p.id}`}
                      className="p-3.5 flex items-center justify-between gap-2 hover:bg-[#09090B] hover:text-white transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-xs truncate">
                          {(p.title as { id?: string })?.id || ""}
                        </div>
                        <div className="font-mono text-[10px] opacity-60 truncate">
                          {p.category}
                        </div>
                      </div>
                      <span className="font-mono text-[10px] uppercase border border-current px-1.5 py-0.5 shrink-0">
                        {p.visibility}
                      </span>
                    </Link>
                  ))
                )}
              </div>
            </div>

            {/* Inquiries Directory */}
            <div className="border-2 border-[#09090B] bg-white flex flex-col">
              <div className="px-4 py-2.5 border-b-2 border-[#09090B] bg-zinc-100 flex items-center justify-between">
                <span className="font-mono text-xs font-black uppercase">
                  INBOX_INQUIRIES/
                </span>
                <Link
                  href="/admin/inquiries"
                  className="font-mono text-[10px] font-bold underline hover:text-[#007BFF]"
                >
                  VIEW ALL
                </Link>
              </div>
              <div className="divide-y-2 divide-[#09090B] flex-1">
                {recentInquiries.length === 0 ? (
                  <div className="p-6 text-center font-mono text-xs text-zinc-500">
                    [NO MESSAGES]
                  </div>
                ) : (
                  recentInquiries.map((inq) => (
                    <Link
                      key={inq.id}
                      href={`/admin/inquiries/${inq.id}`}
                      className="p-3.5 flex flex-col gap-1 hover:bg-[#09090B] hover:text-white transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs truncate">{inq.name}</span>
                        <span
                          className={`font-mono text-[10px] uppercase px-1.5 py-0.5 border shrink-0 ${
                            inq.status === "New"
                              ? "bg-[#007BFF] text-white border-[#09090B]"
                              : "border-current"
                          }`}
                        >
                          {inq.status}
                        </span>
                      </div>
                      <div className="flex items-center justify-between font-mono text-[10px] opacity-65">
                        <span className="truncate">{inq.inquiryType}</span>
                        {!!inq.createdAt && (
                          <span className="shrink-0 ml-2">
                            {formatDistanceToNow(
                              new Date(
                                (inq.createdAt as { _seconds?: number })?._seconds
                                  ? (inq.createdAt as { _seconds: number })._seconds * 1000
                                  : (inq.createdAt as string | number)
                              )
                            )}
                          </span>
                        )}
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
