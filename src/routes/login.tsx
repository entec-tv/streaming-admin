import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { toast } from "@/lib/notifications";
import { LayoutDashboard, Lock, Mail } from "lucide-react";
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="absolute inset-0 -z-10 opacity-25 [background:radial-gradient(60%_50%_at_50%_0%,var(--primary),transparent)]" />
      <div className="surface-card w-full max-w-md rounded-3xl border border-border/70 p-8">
        <div className="flex flex-col items-center text-center">
          <span className="brand-gradient flex size-14 items-center justify-center rounded-2xl text-primary-foreground">
            <LayoutDashboard className="size-7" />
          </span>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight">EN TEC Server</h1>
          <p className="mt-1 text-sm text-muted-foreground">إدارة منصة EN TEC</p>
        </div>

        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          <div className="space-y-2">
            <Label htmlFor="email">البريد الإلكتروني</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                dir="ltr"
                className="pr-9 text-right"
                value={email}
                maxLength={255}
                autoComplete="username"
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">كلمة المرور</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                className="pr-9"
                value={password}
                maxLength={72}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 text-sm">
            <label htmlFor="remember" className="flex cursor-pointer items-center gap-2 text-muted-foreground">
              <Checkbox id="remember" checked={remember} onCheckedChange={(v) => setRemember(v === true)} />
              تذكرني
            </label>
            <Link to="/forgot-password" className="font-semibold text-primary hover:underline">
              نسيت كلمة المرور؟
            </Link>
          </div>

          <Turnstile ref={captchaRef} onToken={setCaptchaToken} className="flex min-h-[65px] justify-center" />

          <Button type="submit" className="w-full font-bold" disabled={loading || !captchaToken}>
            {loading ? "جارٍ الدخول..." : "تسجيل الدخول"}
          </Button>
        </form>
      </div>

      {/* Copyright — the year follows the current date automatically */}
      <footer className="mt-8 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} <span dir="ltr" className="font-bold"><span className="text-primary">EN</span> TEC</span> · جميع الحقوق محفوظة
      </footer>
    </div>
  );
}
