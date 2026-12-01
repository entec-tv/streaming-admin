import { Link } from "@tanstack/react-router";
import { LayoutDashboard, MonitorSmartphone, Server, LogOut, Package, Users, Download, Smartphone, ClipboardList, CircleDollarSign, Bell, MonitorPlay } from "lucide-react";
import { useAuth } from "@/store/auth";
import { BrandMark } from "@/components/BrandMark";

const nav = [
  { to: "/admin", label: "الرئيسية", icon: LayoutDashboard, exact: true },
  { to: "/customers", label: "إدارة العملاء", icon: MonitorSmartphone, exact: false },
  { to: "/devices", label: "إدارة الأجهزة", icon: Smartphone, exact: false },
  { to: "/user-portal", label: "بوابة المستخدمين", icon: MonitorPlay, exact: false },
  { to: "/alerts", label: "التنبيهات", icon: Bell, exact: false },
  { to: "/billing", label: "الفوترة والدفعات", icon: CircleDollarSign, exact: false },
  { to: "/hosts", label: "السيرفرات", icon: Server, exact: false },
  { to: "/plans", label: "باقات التطبيق", icon: Package, exact: false },
  { to: "/app-updates", label: "تحديث التطبيق", icon: Download, exact: false },
  { to: "/audit-logs", label: "سجل التدقيق", icon: ClipboardList, exact: false },
  { to: "/admin-users", label: "مستخدمين اللوحة", icon: Users, exact: false },
] as const;

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { logout, email, role } = useAuth();
  const visibleNav = nav.filter(({ to }) => {
    if (to === "/billing") return role === "owner" || role === "admin";
    if (to === "/admin-users") return role === "owner";
    if (to === "/audit-logs") return role === "owner" || role === "admin";
    if (to === "/alerts") return role === "owner" || role === "admin";
    if (to === "/user-portal") return role === "owner" || role === "admin";
    return true;
  });

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-5">
        {/* Official EN TEC logo tile */}
        <span className="flex size-10 items-center justify-center rounded-xl border border-[#00CC99]/25 bg-[#131720] p-1.5 shadow-[0_0_20px_-6px_rgba(0,204,153,0.55)]">
          <BrandMark className="h-full w-full" />
        </span>
        <div>
          <p className="text-base font-extrabold tracking-tight">EN TEC Server</p>
          <p className="text-xs text-sidebar-foreground/60">لوحة إدارة المنصة</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {visibleNav.map(({ to, label, icon: Icon, exact }) => (
          <Link
            key={to}
            to={to}
            onClick={onNavigate}
            activeOptions={{ exact }}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-primary"
          >
            <Icon className="size-[18px]" />
            {label}
          </Link>
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <p className="px-3 pb-2 text-xs text-sidebar-foreground/60">{email ?? "مدير النظام"}</p>
        <button
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-sidebar-foreground/75 transition-colors hover:bg-destructive/15 hover:text-destructive"
        >
          <LogOut className="size-[18px]" />
          تسجيل الخروج
        </button>
      </div>
    </div>
  );
}
