import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { toast } from "@/lib/notifications";
import { ArrowRight, Lock, Mail } from "lucide-react";
import { AdminAuthLayout } from "@/components/auth/AdminAuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Turnstile, type TurnstileHandle } from "@/components/Turnstile";
import { api } from "@/services/api";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [{ title: "استعادة كلمة المرور — EN TEC Server" }],
  }),
  component: ForgotPasswordPage,
});

const RESEND_SECONDS = 60;
const emailSchema = z.string().trim().email({ message: "البريد الإلكتروني غير صالح" }).max(255);

function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const captchaRef = useRef<TurnstileHandle>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const errorMessage = (error: any) => {
    const msg = error?.response?.data?.message;
    if (error?.response?.status === 429) return "محاولات كثيرة، حاول مرة أخرى بعد قليل";
    return (Array.isArray(msg) ? msg[0] : msg) || "خطأ في الاتصال بالخادم";
  };

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    if (!captchaToken) return toast.error("يرجى تأكيد أنك لست روبوتاً");

    setLoading(true);
    try {
      const res = await api.post("/auth/forgot-password", { username: parsed.data, turnstileToken: captchaToken });
      toast.success(res.data?.message || "تم إرسال رمز التحقق إلى بريدك");
      setEmail(parsed.data);
      setStep("code");
      setCooldown(RESEND_SECONDS);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
      captchaRef.current?.reset();
    }
  };

  const resetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) return toast.error("أدخل الرمز المكوّن من 6 أرقام");
    if (password.length < 8) return toast.error("كلمة المرور يجب ألا تقل عن 8 أحرف");
    if (password !== confirm) return toast.error("كلمتا المرور غير متطابقتين");

    setLoading(true);
    try {
      const res = await api.post("/auth/reset-password", { username: email, code, newPassword: password });
      toast.success(res.data?.message || "تم تغيير كلمة المرور بنجاح");
      navigate({ to: "/login" });
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminAuthLayout>
        <div className="al-panel-head">
          <p className="text-xs font-bold tracking-widest text-[#00CC99]">{step === "email" ? "الخطوة 1 من 2" : "الخطوة 2 من 2"}</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-white">استعادة كلمة المرور</h1>
          <p className="mt-2 text-sm text-slate-400">
            {step === "email"
              ? "أدخل بريدك الإلكتروني المسجل وسنرسل لك رمز تحقق"
              : <>أرسلنا رمزاً من 6 أرقام إلى <span dir="ltr" className="font-semibold text-white">{email}</span></>}
          </p>
        </div>

        {step === "email" ? (
          <form onSubmit={sendCode} className="mt-8 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">البريد الإلكتروني</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
                <Input
                  id="email"
                  type="email"
                  dir="ltr"
                  autoComplete="username"
                  className="al-input pr-10 text-right text-white"
                  value={email}
                  maxLength={255}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                />
              </div>
            </div>

            <Turnstile ref={captchaRef} onToken={setCaptchaToken} className="flex min-h-[65px] justify-center" />

            <Button type="submit" className="al-submit w-full text-base font-extrabold" disabled={loading || !captchaToken}>
              {loading ? "جارٍ الإرسال..." : "إرسال رمز التحقق"}
            </Button>
          </form>
        ) : (
          <form onSubmit={resetPassword} className="mt-8 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="code">رمز التحقق</Label>
              <Input
                id="code"
                dir="ltr"
                inputMode="numeric"
                autoComplete="one-time-code"
                className="al-input text-center font-mono text-xl tracking-[0.6em] text-white"
                value={code}
                maxLength={6}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="••••••"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="new-password">كلمة المرور الجديدة</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
                <Input id="new-password" type="password" autoComplete="new-password" className="al-input pr-10 text-white" value={password} maxLength={72} onChange={(e) => setPassword(e.target.value)} placeholder="8 أحرف على الأقل" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">تأكيد كلمة المرور</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
                <Input id="confirm-password" type="password" autoComplete="new-password" className="al-input pr-10 text-white" value={confirm} maxLength={72} onChange={(e) => setConfirm(e.target.value)} placeholder="أعد إدخال كلمة المرور" />
              </div>
            </div>

            <Button type="submit" className="al-submit w-full text-base font-extrabold" disabled={loading}>
              {loading ? "جارٍ الحفظ..." : "تغيير كلمة المرور"}
            </Button>

            <div className="flex items-center justify-between text-sm">
              <button type="button" className="text-slate-400 hover:text-white" onClick={() => { setStep("email"); setCode(""); }}>
                تغيير البريد
              </button>
              <button
                type="button"
                className="font-semibold text-[#35BDF2] hover:underline disabled:cursor-not-allowed disabled:text-slate-500 disabled:no-underline"
                disabled={cooldown > 0}
                onClick={() => { setStep("email"); setCode(""); }}
              >
                {cooldown > 0 ? `إعادة الإرسال بعد ${cooldown} ث` : "إعادة إرسال الرمز"}
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-[#00CC99]">
            <ArrowRight className="size-4" />
            العودة لتسجيل الدخول
          </Link>
        </div>
    </AdminAuthLayout>
  );
}
