import { AdminShell } from "@/components/layout/AdminShell";
import { verifySuperadmin } from "@/lib/auth/admin";
import { redirect } from "next/navigation";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthorized, user } = await verifySuperadmin();

  if (!isAuthorized) {
    if (!user) {
      // Not authenticated at all or session expired
      redirect("/admin/auth");
    } else {
      // Authenticated but not authorized (wrong email)
      return (
        <div className="min-h-screen retromac-desktop flex items-center justify-center p-4 text-[#09090B]">
          <div className="max-w-md w-full retromac-window">
            <div className="border-b-2 border-[#09090B] px-3 py-1.5 flex items-center gap-2 bg-white">
              <span className="w-3 h-3 border-2 border-[#09090B] inline-block" />
              <div className="flex-1 h-2.5 retromac-stripes" />
              <span className="font-mono text-[10px] font-black text-red-600 px-1.5 bg-white">
                ACCESS_DENIED.ERR
              </span>
              <div className="flex-1 h-2.5 retromac-stripes" />
            </div>
            <div className="p-6 text-center space-y-5">
              <h1 className="text-xl font-black uppercase text-red-600">Access Denied</h1>
              <p className="text-xs font-mono text-zinc-600 leading-relaxed">
                Your Google account ({user.email}) is authenticated, but it is not authorized to access the iqbalabs.id CMS.
              </p>
              <form action="/api/auth/logout" method="POST">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center px-4 py-2 bg-[#09090B] text-white font-mono text-xs font-bold uppercase retromac-btn cursor-pointer"
                >
                  Sign Out
                </button>
              </form>
            </div>
          </div>
        </div>
      );
    }
  }

  return <AdminShell user={user}>{children}</AdminShell>;
}
