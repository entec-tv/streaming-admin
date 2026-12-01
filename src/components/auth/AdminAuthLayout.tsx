import type { ReactNode } from "react";
import { Bell, MonitorSmartphone, Server } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import "./admin-auth.css";

/**
 * "Command Center" layout for the admin auth screens (login, forgot password).
 * Brand side: official logo inside an animated radar. Form side: the page's form.
 */
export function AdminAuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="al-root" dir="rtl">
      <aside className="al-brand">
        <div className="al-dots" aria-hidden="true" />
        <div className="al-scan" aria-hidden="true" />

        <div className="relative z-10 flex items-center justify-between">
          <span className="al-chip"><i />لوحة الإدارة</span>
          <span dir="ltr" className="text-sm font-black tracking-tight text-white">
            <span className="text-[#00CC99]">EN</span> TEC
          </span>
        </div>

        <div className="relative z-10 my-8 lg:my-0">
          <div className="al-radar" aria-hidden="true">
            <span className="al-static-ring r2" />
            <span className="al-static-ring r1" />
            <span className="al-sweep" />
            <span className="al-ring" />
            <span className="al-ring" />
            <span className="al-ring" />
            <span className="al-orbit"><i /></span>
            <span className="al-orbit slow"><i /></span>
            <div className="al-logo-tile">
              <BrandMark className="h-full w-full" />
            </div>
          </div>

          <div className="mt-6 text-center">
            <h2 className="text-3xl font-black tracking-tight text-white lg:text-4xl">EN TEC Server</h2>
            <p className="mt-2 text-sm text-slate-400 lg:text-base">مركز التحكم في منصة EN TEC</p>
          </div>
        </div>

        <ul className="relative z-10 hidden gap-3 lg:grid">
          <li className="al-feature"><span><MonitorSmartphone className="size-4" /></span>إدارة العملاء والأجهزة والتفعيل</li>
          <li className="al-feature"><span><Server className="size-4" /></span>مراقبة السيرفرات والباقات وتحديثات التطبيق</li>
          <li className="al-feature"><span><Bell className="size-4" /></span>التنبيهات والفوترة وسجل التدقيق</li>
        </ul>
      </aside>

      <main className="al-form-side">
        <div className="al-panel al-rise">{children}</div>

        {/* Copyright — the year follows the current date automatically */}
        <footer className="mt-10 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} <span dir="ltr" className="font-bold text-slate-400"><span className="text-[#00CC99]">EN</span> TEC</span> · جميع الحقوق محفوظة
        </footer>
      </main>
    </div>
  );
}
