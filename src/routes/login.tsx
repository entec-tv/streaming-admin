import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { toast } from "@/lib/notifications";
import { Lock, Mail, TriangleAlert } from "lucide-react";
import { AdminAuthLayout } from "@/components/auth/AdminAuthLayout";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Turnstile, type TurnstileHandle } from "@/components/Turnstile";
import { useAuth } from "@/store/auth";
import { api, endpoints } from "@/services/api";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول — EN TEC Server" },
      { name: "description", content: "تسجيل دخول آمن إلى لوحة إدارة EN TEC Server." },
      { property: "og:title", content: "تسجيل الدخول — EN TEC Server" },
      { property: "og:description", content: "إدارة منصة EN TEC والأجهزة المرتبطة بها." },
    ],
  }),
  component: LoginPage,
});

const schema = z.object({
  email: z.string().trim().email({ message: "البريد الإلكتروني غير صالح" }).max(255),
  password: z.string().min(6, { message: "كلمة المرور يجب ألا تقل عن 6 أحرف" }).max(72),
});

function LoginPage() {
  const { login, isAuthed, ready } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const captchaRef = useRef<TurnstileHandle>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ready && isAuthed) navigate({ to: "/admin" });
  }, [ready, isAuthed, navigate]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    if (!captchaToken) {
      toast.error("يرجى تأكيد أنك لست روبوتاً");
      return;
    }
    setLoading(true);
    api.post(endpoints.login, {
      username: parsed.data.email,
      password: parsed.data.password,
      remember,
      turnstileToken: captchaToken,
    })
      .then((response) => {
        setLoading(false);
        const { access_token, admin } = response.data;
        login(admin.username, access_token, admin.role || "admin");
        toast.success("تم تسجيل الدخول بنجاح");
        navigate({ to: "/admin" });
      })
      .catch((error) => {
        setLoading(false);
        // Turnstile tokens are single-use; get a fresh one for the next attempt.
        captchaRef.current?.reset();
        const errorMsg = error.response?.data?.message || "خطأ في الاتصال بالخادم";
        toast.error(errorMsg);
      });
  };

  return (
    <AdminAuthLayout>
      <div className="al-panel-head">
        <p className="text-xs font-bold tracking-widest text-[#00CC99]">تسجيل الدخول</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-white">مرحباً بعودتك</h1>
        <p className="mt-2 text-sm text-slate-400">سجّل الدخول بحساب الإدارة للمتابعة إلى لوحة التحكم.</p>
      </div>

      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email" className="text-slate-200">البريد الإلكتروني</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            <Input
              id="email"
              type="email"
              dir="ltr"
              className="al-input pr-10 text-right text-white"
              value={email}
              maxLength={255}
              autoComplete="username"
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className="text-slate-200">كلمة المرور</Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              className="al-input pr-10 text-white"
              value={password}
              maxLength={72}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 text-sm">
          <label htmlFor="remember" className="flex cursor-pointer items-center gap-2 text-slate-400">
            <Checkbox id="remember" checked={remember} onCheckedChange={(v) => setRemember(v === true)} />
            تذكرني
          </label>
          <Link to="/forgot-password" className="font-semibold text-[#35BDF2] hover:underline">
            نسيت كلمة المرور؟
          </Link>
        </div>

        <Turnstile ref={captchaRef} onToken={setCaptchaToken} className="flex min-h-[65px] justify-center" />

        <Button type="submit" className="al-submit w-full text-base font-extrabold" disabled={loading || !captchaToken}>
          {loading ? "جارٍ الدخول..." : "تسجيل الدخول"}
        </Button>
      </form>

      {/* Usage notice */}
      <div role="note" className="mt-6 flex gap-3 rounded-xl border border-red-500/30 bg-red-500/[0.07] p-4 text-sm leading-relaxed text-slate-300">
        <TriangleAlert className="mt-0.5 size-5 shrink-0 text-red-400" aria-hidden="true" />
        <p>
          <span className="font-bold text-red-400">تنبيه: </span>
          لوحة <span dir="ltr" className="font-bold text-white">EN TEC Server</span> مخصصة لإدارة وتفعيل الأجهزة فقط. أي استخدام مرتبط بانتهاك حقوق
          الملكية أو المحتوى المحمي يؤدي إلى إيقاف حساب الموزّع فوراً وإلغاء تفعيل الأجهزة المرتبطة به، وفقاً لما ورد في{" "}
          <a href="/app-policies/terms.html" target="_blank" rel="noopener noreferrer" className="font-bold text-red-400 underline underline-offset-2 hover:text-red-300">
            الشروط والأحكام
          </a>
          .
        </p>
      </div>
    </AdminAuthLayout>
  );
}
