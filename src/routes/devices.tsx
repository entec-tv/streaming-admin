import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { CalendarPlus, Eye, EyeOff, LoaderCircle, MonitorPlay, MonitorSmartphone, RotateCcw, Search } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AppShell } from "@/components/layout/AppShell";
import { RequireAuth } from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/lib/notifications";
import { api } from "@/services/api";
import type { Customer, Device } from "@/services/types";
import { useData } from "@/store/data-store";
import { useAuth } from "@/store/auth";

export const Route = createFileRoute("/devices")({
  head: () => ({ meta: [{ title: "إدارة الأجهزة — EN TEC Server" }] }),
  component: () => (
    <RequireAuth>
      <DevicesPage />
    </RequireAuth>
  ),
});

/** Shown until the app reports its own platform. */
const DEFAULT_APP_TYPE = "EN TEC PLAYER";

const DURATIONS = [
  { months: 1, label: "شهر واحد" },
  { months: 3, label: "3 شهور" },
  { months: 6, label: "6 شهور" },
  { months: 9, label: "9 شهور" },
  { months: 12, label: "سنة" },
  { months: 24, label: "سنتين" },
] as const;

const normalizeMac = (value: string) => value.toUpperCase().replace(/[^A-F0-9]/g, "");

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" });
};

const formatDay = (date: Date) => date.toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });
const formatShortDay = (date: Date) =>
  `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;

type DeviceStatusKind = "active" | "trial" | "inactive" | "revoked";

const STATUS_LABELS: Record<DeviceStatusKind, string> = {
  active: "مفعّل",
  trial: "فترة تجربة",
  inactive: "غير مفعّل",
  revoked: "محظور",
};

const STATUS_STYLES: Record<DeviceStatusKind, { header: string; text: string }> = {
  active: { header: "bg-success text-white", text: "text-success" },
  trial: { header: "bg-amber-500 text-white", text: "text-amber-500" },
  inactive: { header: "bg-destructive text-white", text: "text-destructive" },
  revoked: { header: "bg-destructive text-white", text: "text-destructive" },
};

type DeviceInfo = {
  kind: DeviceStatusKind;
  /** Date shown as the app activation expiry (trial end while on trial). */
  expiry: Date | null;
  lifetime: boolean;
  /** Paid activation expiry still in the future; new time is added on top of it. */
  activeUntil: Date | null;
};

/** App activation for a device: device activation and admin subscriptions, then the device trial. */
function getDeviceInfo(device: Device | null, customers: Customer[]): DeviceInfo {
  const now = Date.now();
  const none: DeviceInfo = { kind: "inactive", expiry: null, lifetime: false, activeUntil: null };
  if (!device) return none;
  if (device.status === "revoked") return { ...none, kind: "revoked" };
  if (device.lifetimeActivatedAt) return { kind: "active", expiry: null, lifetime: true, activeUntil: null };

  const mac = normalizeMac(device.macAddress);
  const subs = customers.flatMap((customer) => customer.subscriptions.filter((sub) => normalizeMac(sub.macAddress || "") === mac));
  const enabled = subs.filter((sub) => sub.appActive !== false && sub.status !== "blocked");
  if (enabled.some((sub) => !sub.appExpiry)) return { kind: "active", expiry: null, lifetime: true, activeUntil: null };

  const candidates = enabled.map((sub) => new Date(sub.appExpiry as string));
  if (device.activatedUntil) candidates.push(new Date(device.activatedUntil));
  const latest = candidates.filter((d) => !Number.isNaN(d.getTime())).sort((a, b) => b.getTime() - a.getTime())[0] || null;
  const trialEnd = device.trialEndsAt ? new Date(device.trialEndsAt) : null;

  if (latest && latest.getTime() > now) {
    const adminActivated = Boolean(device.activatedUntil && new Date(device.activatedUntil).getTime() > now);
    const isTrial = !adminActivated && trialEnd !== null && latest.getTime() <= trialEnd.getTime() + 60 * 60 * 1000;
    return { kind: isTrial ? "trial" : "active", expiry: latest, lifetime: false, activeUntil: isTrial ? null : latest };
  }
  if (subs.length === 0 && trialEnd && trialEnd.getTime() > now) return { kind: "trial", expiry: trialEnd, lifetime: false, activeUntil: null };
  return none;
}

function addMonths(from: Date, months: number) {
  const next = new Date(from);
  next.setMonth(next.getMonth() + months);
  return next;
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="shrink-0 font-bold text-primary">{label}:</dt>
      <dd className="min-w-0 break-all">{children}</dd>
    </div>
  );
}

function Empty({ text = "—" }: { text?: string }) {
  return <span className="text-muted-foreground">{text}</span>;
}

function DevicesPage() {
  const { customers, searchDevice, restoreDevice } = useData();
  const { role } = useAuth();
  const canManage = role === "owner" || role === "admin";
  const [query, setQuery] = useState("");
  const [foundDevice, setFoundDevice] = useState<Device | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [durationOpen, setDurationOpen] = useState(false);
  const [months, setMonths] = useState("1");

  const handleSearch = async () => {
    const macAddress = query.trim();
    if (!macAddress) {
      setFoundDevice(null);
      setHasSearched(false);
      setSearchFailed(false);
      return;
    }

    setSearching(true);
    setFoundDevice(null);
    setHasSearched(true);
    setSearchFailed(false);
    try {
      const device = await searchDevice(macAddress);
      setFoundDevice(device);
    } catch {
      setSearchFailed(true);
    } finally {
      setSearching(false);
    }
  };

  const deviceInfo = getDeviceInfo(foundDevice, customers);
  // Older servers only count external playlists; count the sources on this MAC from the customer list then.
  const sourceCount = foundDevice
    ? foundDevice.sourceCount ?? customers.reduce(
      (total, customer) => total + customer.subscriptions.filter((sub) => normalizeMac(sub.macAddress || "") === normalizeMac(foundDevice.macAddress)).length,
      0,
    )
    : 0;
  const externalCount = foundDevice ? foundDevice.externalPlaylistCount ?? foundDevice.playlistCount ?? 0 : 0;
  const revoked = foundDevice?.status === "revoked";
  const extensionBase = deviceInfo.activeUntil && deviceInfo.activeUntil.getTime() > Date.now() ? deviceInfo.activeUntil : new Date();
  const newExpiry = addMonths(extensionBase, Number(months));

  const refreshApp = async (macAddress: string) => {
    try {
      await api.post(`/client/devices/${encodeURIComponent(macAddress)}/refresh`);
    } catch {
      // The app picks up the new state on its next check.
    }
  };

  const confirmDuration = async () => {
    if (!foundDevice || saving) return;
    setSaving(true);
    try {
      const { data } = await api.put(`/devices/${encodeURIComponent(foundDevice.macAddress)}/activation`, { months: Number(months) });
      setFoundDevice({ ...foundDevice, activatedUntil: data?.activatedUntil ?? newExpiry.toISOString(), activatedBy: data?.activatedBy ?? foundDevice.activatedBy });
      setDurationOpen(false);
      setMonths("1");
      void refreshApp(foundDevice.macAddress);
      toast.success(`تم تفعيل الجهاز حتى ${formatDay(new Date(data?.activatedUntil ?? newExpiry))}`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "تعذر إضافة مدة التفعيل");
    } finally {
      setSaving(false);
    }
  };

  const restore = async () => {
    if (!foundDevice || saving) return;
    setSaving(true);
    if (await restoreDevice(foundDevice.macAddress)) {
      setFoundDevice({ ...foundDevice, status: "active", revokedAt: null });
      toast.success("أُعيد تفعيل سجل الجهاز");
    }
    setSaving(false);
  };

  return (
    <AppShell title="إدارة الأجهزة" description="ابحث عن جهاز محدد باستخدام عنوان MAC">
      <Card className="surface-card border-border/70 p-0">
        <form
          className="border-b border-border/70 px-5 py-5"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSearch();
          }}
        >
          <label htmlFor="device-mac-search" className="mb-2 block text-sm font-bold">
            البحث بعنوان MAC
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="device-mac-search"
                dir="ltr"
                autoComplete="off"
                spellCheck={false}
                maxLength={512}
                value={query}
                disabled={searching}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setFoundDevice(null);
                  setHasSearched(false);
                  setSearchFailed(false);
                }}
                placeholder="أدخل عنوان MAC كاملًا"
                className="pl-10 font-mono text-left"
              />
            </div>
            <Button type="submit" disabled={searching || !query.trim()}>
              {searching ? <LoaderCircle className="ml-2 size-4 animate-spin" /> : <Search className="ml-2 size-4" />}
              بحث
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">تظهر بيانات الجهاز في نافذة منبثقة بعد البحث.</p>
        </form>

        {searching ? (
          <div className="flex items-center justify-center gap-2 px-5 py-12 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" /> جارٍ البحث عن الجهاز...
          </div>
        ) : searchFailed ? (
          <div className="px-5 py-12 text-center text-sm text-muted-foreground">
            تعذر إتمام البحث. حاول مرة أخرى.
          </div>
        ) : hasSearched && !foundDevice ? (
          <div className="px-5 py-12 text-center text-sm text-muted-foreground">
            لم يتم العثور على جهاز بهذا العنوان.
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 px-5 py-12 text-center text-sm text-muted-foreground">
            <MonitorSmartphone className="size-8 opacity-60" />
            أدخل عنوان MAC كاملًا لعرض بيانات الجهاز وإدارته.
          </div>
        )}
      </Card>

      <Dialog
        open={!!foundDevice}
        onOpenChange={(open) => {
          if (open) return;
          setFoundDevice(null);
          setHasSearched(false);
          setShowKey(false);
          setDurationOpen(false);
        }}
      >
        <DialogContent dir="rtl" className="gap-0 overflow-hidden p-0 sm:max-w-md">
          {foundDevice && (
            <>
              <DialogHeader className={`px-6 py-5 text-right sm:text-right ${STATUS_STYLES[deviceInfo.kind].header}`}>
                <DialogTitle className="text-lg font-extrabold">حالة الجهاز</DialogTitle>
                <DialogDescription className="sr-only">بيانات الجهاز {foundDevice.macAddress}</DialogDescription>
              </DialogHeader>
              <dl className="space-y-3 px-6 py-5 text-sm">
                <InfoRow label="الماك أدرس">
                  <span dir="ltr" className="font-mono font-bold">{foundDevice.macAddress}</span>
                </InfoRow>
                <InfoRow label="انتهاء تفعيل التطبيق">
                  {deviceInfo.lifetime
                    ? "مدى الحياة"
                    : deviceInfo.expiry
                      ? formatDay(deviceInfo.expiry)
                      : <span className="font-bold text-destructive">غير مفعّل</span>}
                </InfoRow>
                <InfoRow label="الحالة">
                  <span className={`font-bold ${STATUS_STYLES[deviceInfo.kind].text}`}>{STATUS_LABELS[deviceInfo.kind]}</span>
                </InfoRow>
                <InfoRow label="نوع التطبيق">{foundDevice.appType || DEFAULT_APP_TYPE}</InfoRow>
                <InfoRow label="مفتاح الجهاز">
                  {foundDevice.deviceKey ? (
                    <span className="inline-flex items-center gap-2">
                      <span dir="ltr" className="font-mono">{showKey && canManage ? foundDevice.deviceKey : "••••••"}</span>
                      {canManage && (
                        <button type="button" onClick={() => setShowKey((v) => !v)} className="text-muted-foreground hover:text-foreground" aria-label={showKey ? "إخفاء المفتاح" : "إظهار المفتاح"}>
                          {showKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                      )}
                    </span>
                  ) : <Empty />}
                </InfoRow>
                <InfoRow label="IP">
                  {foundDevice.lastIp ? <span dir="ltr" className="font-mono">{foundDevice.lastIp}</span> : <Empty />}
                </InfoRow>
                <InfoRow label="العميل المرتبط">{foundDevice.activatedBy || <Empty />}</InfoRow>
                <InfoRow label="آخر ظهور">{formatDate(foundDevice.lastActive)}</InfoRow>
                <InfoRow label="قوائم التشغيل">
                  <span className="font-bold">{externalCount + sourceCount}</span>
                  {externalCount + sourceCount > 0 && (
                    <span className="text-muted-foreground"> ({sourceCount} مصدر، {externalCount} قائمة خارجية)</span>
                  )}
                </InfoRow>
              </dl>
              <DialogFooter className="flex-row flex-wrap justify-start gap-2 border-t border-border/70 px-6 py-4 sm:justify-start sm:space-x-0">
                {canManage && revoked && (
                  <Button size="sm" variant="outline" disabled={saving} onClick={() => void restore()}>
                    <RotateCcw className="ml-1 size-4" /> إعادة تفعيل السجل
                  </Button>
                )}
                {canManage && !revoked && !deviceInfo.lifetime && (
                  <Popover open={durationOpen} onOpenChange={setDurationOpen}>
                    <PopoverTrigger asChild>
                      <Button size="sm">
                        <CalendarPlus className="ml-1 size-4" /> إضافة مدة تفعيل
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="start" side="top" dir="rtl" className="w-80 space-y-4">
                      <div className="space-y-1">
                        <p className="text-sm font-extrabold">إضافة مدة تفعيل</p>
                        <p className="text-xs text-muted-foreground">
                          {deviceInfo.activeUntil ? "تُضاف المدة إلى تاريخ الانتهاء الحالي." : "تبدأ المدة من اليوم."}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">مدة الاشتراك</Label>
                          <Select value={months} onValueChange={setMonths}>
                            <SelectTrigger className="h-10">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent dir="rtl">
                              {DURATIONS.map((d) => (
                                <SelectItem key={d.months} value={String(d.months)}>{d.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">تاريخ انتهاء الاشتراك</Label>
                          <div dir="ltr" className="flex h-10 items-center justify-center rounded-md border border-input bg-muted/40 font-mono text-sm">
                            {formatShortDay(newExpiry)}
                          </div>
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setDurationOpen(false)} disabled={saving}>إلغاء</Button>
                        <Button size="sm" onClick={() => void confirmDuration()} disabled={saving}>
                          {saving ? <LoaderCircle className="ml-1 size-4 animate-spin" /> : null}
                          تأكيد
                        </Button>
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
                {canManage && !revoked && (
                  <Button size="sm" variant="outline" asChild>
                    <Link to="/user-portal" search={{ mac: foundDevice.macAddress }}>
                      <MonitorPlay className="ml-1 size-4" /> فتح البوابة
                    </Link>
                  </Button>
                )}
                <DialogClose asChild>
                  <Button size="sm" variant="secondary" className="ms-auto">إغلاق</Button>
                </DialogClose>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
