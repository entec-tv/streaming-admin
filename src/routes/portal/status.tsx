import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useMemo } from "react";
import { ArrowRight, MonitorSmartphone, CheckCircle2, XCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/services/api";
import { getPortalAppState, formatPortalDate } from "@/lib/portal-app-state";
import { PortalBackdrop } from "@/components/portal/PortalBackdrop";

export const Route = createFileRoute("/portal/status")({
  head: () => ({
    meta: [
      { title: "حالة التطبيق — EN TEC" },
    ],
  }),
  component: AppStatusPage,
});

function AppStatusPage() {
  const navigate = Route.useNavigate();
  const [authData, setAuthData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<any[]>([]);

  useEffect(() => {
    const checkAuth = async () => {
      const stored = localStorage.getItem("portal_auth");
      if (!stored) {
        navigate({ to: "/portal/login" });
        return;
      }
      try {
        const parsed = JSON.parse(stored);
        if (!parsed.macAddress || !parsed.deviceKey) {
          throw new Error("Invalid auth data");
        }
        setAuthData(parsed);

        // Silently refresh data to get latest subscription status
        api.post("/portal/login", { macAddress: parsed.macAddress, deviceKey: parsed.deviceKey })
          .then((res) => {
            if (res.status === 200 || res.status === 201) {
              const newAuthData = { macAddress: parsed.macAddress, deviceKey: parsed.deviceKey, data: res.data };
              setAuthData(newAuthData);
              localStorage.setItem("portal_auth", JSON.stringify(newAuthData));
            }
          })
          .catch((err) => {
            if (err.response?.status === 401) {
              localStorage.removeItem("portal_auth");
              navigate({ to: "/portal/login", replace: true });
            }
          });
      } catch {
        localStorage.removeItem("portal_auth");
        navigate({ to: "/portal/login" });
      }
    };
    checkAuth();
  }, [navigate]);

  useEffect(() => {
    if (authData) {
      api.get("/plans").then(res => {
        setPlans(res.data.plans || []);
      }).catch(err => {
        console.error("Failed to fetch plans", err);
      }).finally(() => {
        setLoading(false);
      });
    }
  }, [authData]);

  const appState = useMemo(() => {
    const state = getPortalAppState(authData?.data);
    return { ...state, isActive: state.kind !== "inactive" };
  }, [authData]);

  if (loading || !authData) return null;

  const device = authData.data?.device;

  const handleSubscribe = () => {
    window.open("https://wa.me/?text=مرحباً، أود الاشتراك في باقة التطبيق", "_blank");
  };

  return (
    <div className="pb-shell min-h-screen text-slate-100" dir="rtl">
      <PortalBackdrop />
      {/* Header */}
      <header className="pb-header backdrop-blur-lg sticky top-0 z-50">
        <div className="container max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" asChild className="text-slate-400 hover:text-white">
              <Link to="/portal"><ArrowRight className="w-5 h-5" /></Link>
            </Button>
            <h1 className="font-bold text-lg text-white">حالة التطبيق والاشتراك</h1>
          </div>
          <div className="flex items-center gap-2 text-sm font-mono bg-white/[0.04] px-3 py-1.5 rounded-xl border border-white/[0.1] text-slate-200" dir="ltr">
            <span className="pb-dot size-2 rounded-full bg-[#00CC99] text-[#00CC99]" />
            {device?.macAddress}
          </div>
        </div>
      </header>

      <main className="container max-w-3xl mx-auto px-4 py-8 space-y-8">
        
        {/* Status Card */}
        <Card className={`pb-rise rounded-3xl p-6 sm:p-7 border text-slate-100 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.9)] relative overflow-hidden ${appState.isActive ? 'border-[#00CC99]/30 bg-gradient-to-b from-[#00CC99]/[0.1] to-[#00CC99]/[0.02]' : 'border-red-500/30 bg-gradient-to-b from-red-500/[0.12] to-red-950/10'}`}>
          <div className="flex items-center gap-4">
            <div className={`p-4 rounded-full ${appState.isActive ? 'bg-[#00CC99]/15 text-[#00CC99]' : 'bg-red-500/20 text-red-500'}`}>
              <MonitorSmartphone className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-1 flex items-center gap-2">
                {appState.isActive ? (
                  appState.kind === "trial"
                    ? <><Clock className="w-6 h-6 text-amber-300" /> فترة تجربة</>
                    : <><CheckCircle2 className="w-6 h-6 text-[#00CC99]" /> التطبيق مفعل</>
                ) : (
                  <><XCircle className="w-6 h-6 text-red-500" /> التطبيق غير مفعل</>
                )}
              </h2>
              {appState.isActive ? (
                <p className="text-slate-400 flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  {appState.expiry ? `ينتهي في: ${formatPortalDate(appState.expiry)}${appState.daysLeft !== null ? ` (متبقي ${appState.daysLeft} يوم)` : ""}` : "اشتراك دائم (لا ينتهي)"}
                </p>
              ) : (
                <p className="text-red-400/80">
                  انتهت فترة اشتراكك في التطبيق، يرجى تجديد الاشتراك للاستمرار في المشاهدة.
                </p>
              )}
            </div>
          </div>
        </Card>

        {/* Pricing Plans */}
        {!appState.isActive && (
          <section className="space-y-6 pt-4">
            <div className="text-center space-y-2 mb-8">
              <h3 className="text-3xl font-black pb-gradient-text">اختر باقتك</h3>
              <p className="text-slate-400">جدد اشتراكك الآن للعودة للاستمتاع بجميع ميزات التطبيق</p>
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              {plans.length > 0 ? plans.map(plan => (
                <Card key={plan._id} className={`pb-glass pb-card relative rounded-3xl p-6 flex flex-col text-slate-100 ${plan.isPopular ? "border-[#00CC99]/50 shadow-[0_0_60px_-20px_rgba(0,204,153,0.6)]" : ""}`}>
                  {plan.isPopular && (
                    <div className="absolute top-0 right-1/2 translate-x-1/2 -translate-y-1/2 bg-[#00CC99] text-[#081016] text-xs font-extrabold px-3 py-1 rounded-full">
                      الأكثر طلباً
                    </div>
                  )}
                  <h4 className="text-xl font-bold mb-2 text-white">{plan.name}</h4>
                  <div className="flex items-baseline gap-1 mb-4">
                    <span className="text-3xl font-black text-[#00CC99]">{plan.price}</span>
                    <span className="text-slate-400 text-sm">/ {plan.duration}</span>
                  </div>
                  
                  <ul className="space-y-3 mb-6 flex-1">
                    {plan.features?.map((feat: string, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                        <CheckCircle2 className="w-4 h-4 text-[#00CC99] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <Button onClick={handleSubscribe} className="pb-btn-glow w-full rounded-xl bg-[#00CC99] text-[#081016] hover:bg-[#19DBA9] font-extrabold">
                    الاشتراك الآن
                  </Button>
                </Card>
              )) : (
                <div className="pb-glass col-span-full text-center py-8 text-slate-400 rounded-2xl border-dashed">
                  لا توجد باقات متاحة حالياً. يرجى التواصل مع الدعم الفني.
                </div>
              )}
            </div>
            
            <div className="text-center pt-4">
               <Button onClick={handleSubscribe} variant="outline" className="border-white/[0.12] hover:bg-white/[0.05]">
                 تواصل مع الدعم الفني للمساعدة
               </Button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
