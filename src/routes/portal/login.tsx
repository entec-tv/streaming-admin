import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "@/lib/notifications";
import { ArrowRight, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BrandMark } from "@/components/BrandMark";
import { PortalBackdrop } from "@/components/portal/PortalBackdrop";
import { api } from "@/services/api";
import { formatMacAddress } from "@/lib/utils";

export const Route = createFileRoute("/portal/login")({
  head: () => ({
    meta: [
      { title: "بوابة المستخدمين — EN TEC" },
    ],
  }),
  component: PortalLogin,
});

function PortalLogin() {
  const [macAddress, setMacAddress] = useState("");
  const [deviceKey, setDeviceKey] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = Route.useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!macAddress || !deviceKey) {
      toast.error("يرجى إدخال الماك أدرس ورمز الجهاز");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/portal/login", { macAddress, deviceKey });

      if (res.status === 200 || res.status === 201) {
        const data = res.data;
        // Save to localStorage
        localStorage.setItem("portal_auth", JSON.stringify({ macAddress, deviceKey, data }));
        toast.success("تم تسجيل الدخول بنجاح");
        navigate({ to: "/portal" });
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "بيانات الدخول غير صحيحة أو حدث خطأ في الاتصال");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pb-shell min-h-screen text-slate-100 flex flex-col items-center justify-center p-4 overflow-hidden" dir="rtl">
      <PortalBackdrop />

      <div className="w-full max-w-md space-y-8 relative z-10">
        <div className="pb-rise text-center space-y-2">
          <div className="flex justify-center mb-5">
            <Link to="/" className="flex flex-col items-center gap-3.5 group focus-visible:outline-none">
              <div className="flex size-20 items-center justify-center rounded-2xl bg-[#131720] shadow-[0_0_40px_-8px_rgba(0,204,153,0.55)] border border-[#00CC99]/25 p-3.5 transition-colors group-hover:border-[#00CC99]/50">
                <BrandMark className="w-full h-full" />
              </div>
              <div className="text-center">
                <p dir="ltr" className="text-2xl font-black tracking-tight text-white">
                  <span className="text-[#00CC99]">EN</span> TEC
                </p>
                <p dir="ltr" className="text-[11px] text-[#00CC99] font-bold tracking-[0.22em] uppercase mt-0.5">
                  PLAYER
                </p>
              </div>
            </Link>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
            بوابة <span className="pb-gradient-text">المستخدمين</span>
          </h1>
          <p className="text-slate-400 text-sm">أدخل بيانات جهازك للتحكم بقوائم التشغيل الخاصة بك</p>
        </div>

        <div className="pb-glass pb-rise pb-rise-2 relative rounded-3xl p-7 sm:p-8">
          <div className="pointer-events-none absolute inset-x-10 -top-px h-px bg-gradient-to-r from-transparent via-[#00CC99] to-transparent" />
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="mac" className="text-slate-200 font-semibold">الماك أدرس (MAC Address)</Label>
              <Input
                id="mac"
                type="text"
                placeholder="00:1A:79:XX:XX:XX"
                value={macAddress}
                onChange={(e) => setMacAddress(formatMacAddress(e.target.value, macAddress))}
                maxLength={17}
                className="h-12 rounded-xl text-center text-lg tracking-widest font-mono bg-black/40 border-white/[0.12] text-white placeholder:text-slate-600 focus-visible:border-[#00CC99] focus-visible:ring-[#00CC99]/30"
                dir="ltr"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="key" className="text-slate-200 font-semibold">رمز الجهاز (Device Key)</Label>
              <Input
                id="key"
                type="text"
                placeholder="123456"
                value={deviceKey}
                onChange={(e) => setDeviceKey(e.target.value)}
                className="h-12 rounded-xl text-center text-lg tracking-widest font-mono bg-black/40 border-white/[0.12] text-white placeholder:text-slate-600 focus-visible:border-[#00CC99] focus-visible:ring-[#00CC99]/30"
                dir="ltr"
                required
              />
            </div>

            <Button
              type="submit"
              className="pb-btn-glow w-full h-12 bg-[#00CC99] hover:bg-[#19DBA9] text-[#081016] font-extrabold text-base rounded-xl"
              disabled={loading}
            >
              {loading ? "جاري التحقق..." : (
                <>
                  <LogIn className="w-5 h-5 ml-2" />
                  دخول إلى البوابة
                </>
              )}
            </Button>
          </form>
        </div>

        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-[#00CC99] transition-colors"
          >
            <ArrowRight className="size-3.5" />
            <span>العودة إلى صفحة التطبيق</span>
          </Link>
        </div>
      </div>

      {/* Copyright — the year follows the current date automatically */}
      <footer className="relative z-10 mt-10 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} <span dir="ltr" className="font-bold text-slate-400"><span className="text-[#00CC99]">EN</span> TEC</span> · جميع الحقوق محفوظة
      </footer>
    </div>
  );
}
