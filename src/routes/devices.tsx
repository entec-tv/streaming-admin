import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import { Eye, EyeOff, Infinity, LoaderCircle, MonitorPlay, MonitorSmartphone, RotateCcw, Search, Trash2 } from "lucide-react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AppShell } from "@/components/layout/AppShell";
import { RequireAuth } from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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

type DeviceAction = { device: Device; action: "revoke" | "restore" | "lifetime" } | null;

const normalizeMac = (value: string) => value.toUpperCase().replace(/[^A-F0-9]/g, "");

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" });
};

type DeviceStatusKind = "active" | "trial" | "expired" | "revoked";

const STATUS_LABELS: Record<DeviceStatusKind, string> = {
  active: "مفعّل",
  trial: "فترة تجربة",
  expired: "منتهي",
  revoked: "محظور",
};

const STATUS_STYLES: Record<DeviceStatusKind, { header: string; text: string }> = {
  active: { header: "bg-success text-white", text: "text-success" },
  trial: { header: "bg-amber-500 text-white", text: "text-amber-500" },
  expired: { header: "bg-destructive text-white", text: "text-destructive" },
  revoked: { header: "bg-destructive text-white", text: "text-destructive" },
};

const formatDay = (date: Date) => date.toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });

type DeviceInfo = { kind: DeviceStatusKind; expiry: Date | null; lifetime: boolean };

/** App activation for a device: admin subscriptions first, then the device trial. */
function getDeviceInfo(device: Device | null, customers: Customer[]): DeviceInfo {
  const now = Date.now();
  if (!device) return { kind: "expired", expiry: null, lifetime: false };
  if (device.status === "revoked") return { kind: "revoked", expiry: null, lifetime: false };
  if (device.lifetimeActivatedAt) return { kind: "active", expiry: null, lifetime: true };

  const mac = normalizeMac(device.macAddress);
  const subs = customers.flatMap((customer) => customer.subscriptions.filter((sub) => normalizeMac(sub.macAddress || "") === mac));
  const enabled = subs.filter((sub) => sub.appActive !== false && sub.status !== "blocked");
  if (enabled.some((sub) => !sub.appExpiry)) return { kind: "active", expiry: null, lifetime: true };

  const expiries = enabled.map((sub) => new Date(sub.appExpiry as string)).filter((d) => !Number.isNaN(d.getTime()));
  const latest = expiries.sort((a, b) => b.getTime() - a.getTime())[0] || null;
  const trialEnd = device.trialEndsAt ? new Date(device.trialEndsAt) : null;
  if (latest && latest.getTime() > now) {
    const isTrial = trialEnd !== null && latest.getTime() <= trialEnd.getTime() + 60 * 60 * 1000;
    return { kind: isTrial ? "trial" : "active", expiry: latest, lifetime: false };
  }
  if (subs.length === 0 && trialEnd && trialEnd.getTime() > now) return { kind: "trial", expiry: trialEnd, lifetime: false };
  return { kind: "expired", expiry: latest || trialEnd, lifetime: false };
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
  const { customers, searchDevice, revokeDevice, restoreDevice } = useData();
  const { role } = useAuth();
  const canManage = role === "owner" || role === "admin";
  const [query, setQuery] = useState("");
  const [foundDevice, setFoundDevice] = useState<Device | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [searching, setSearching] = useState(false);
  const [pendingAction, setPendingAction] = useState<DeviceAction>(null);
  const [saving, setSaving] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const customerNamesByMac = useMemo(() => {
    const names = new Map<string, Set<string>>();
    for (const customer of customers) {
      for (const subscription of customer.subscriptions) {
        const mac = normalizeMac(subscription.macAddress || "");
        if (!mac) continue;
        const attached = names.get(mac) || new Set<string>();
        attached.add(customer.name);
        names.set(mac, attached);
      }
    }
    return names;
  }, [customers]);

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

  const confirmAction = async () => {
    if (!pendingAction || saving) return;
    setSaving(true);
    const { device, action } = pendingAction;
    if (action === "lifetime") {
      try {
        const { data } = await api.put(`/devices/${encodeURIComponent(device.macAddress)}/lifetime`);
        setFoundDevice({ ...device, lifetimeActivatedAt: data?.lifetimeActivatedAt || new Date().toISOString() });
        setPendingAction(null);
        try {
          await api.post(`/client/devices/${encodeURIComponent(device.macAddress)}/refresh`);
        } catch {
          // The app picks up the new state on its next check.
        }
        toast.success("تم تفعيل الجهاز مدى الحياة");
      } catch (err: any) {
        toast.error(err?.response?.data?.message || "تعذر تفعيل الجهاز");
      } finally {
        setSaving(false);
      }
      return;
    }
    const succeeded = action === "revoke"
      ? await revokeDevice(device.macAddress, device.deviceKey)
      : await restoreDevice(device.macAddress);

    if (succeeded) {
      setPendingAction(null);
      const revokedAt = new Date().toISOString();
      setFoundDevice({
        ...device,
        status: action === "revoke" ? "revoked" : "active",
        revokedAt: action === "revoke" ? revokedAt : null,
      });
      if (action === "restore") {
        toast.success("أُعيد تفعيل سجل الجهاز. أعد ربط اشتراك به إذا لزم الأمر.");
      } else {
        try {
          await api.post(`/client/devices/${encodeURIComponent(device.macAddress)}/refresh`);
        } catch {
          toast.error("تم سحب الصلاحية، لكن تعذر إرسال التحديث الفوري للجهاز");
        }
        toast.success("تم سحب صلاحية الجهاز وإزالة ارتباطاته");
      }
    }
    setSaving(false);
  };

  const owners = foundDevice
    ? [...(customerNamesByMac.get(normalizeMac(foundDevice.macAddress)) || [])]
    : [];
  const revoked = foundDevice?.status === "revoked";
  const deviceInfo = getDeviceInfo(foundDevice, customers);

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

      <Dialog open={!!foundDevice} onOpenChange={(open) => { if (!open) { setFoundDevice(null); setHasSearched(false); setShowKey(false); } }}>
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
                <InfoRow label="تاريخ الانتهاء">
                  {deviceInfo.lifetime ? "مدى الحياة" : deviceInfo.expiry ? formatDay(deviceInfo.expiry) : <Empty />}
                </InfoRow>
                <InfoRow label="الحالة">
                  <span className={`font-bold ${STATUS_STYLES[deviceInfo.kind].text}`}>{STATUS_LABELS[deviceInfo.kind]}</span>
                </InfoRow>
                <InfoRow label="نوع التطبيق">{foundDevice.appType || <Empty />}</InfoRow>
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
                <InfoRow label="العميل المرتبط">{owners.length ? owners.join("، ") : <Empty text="غير مرتبط" />}</InfoRow>
                <InfoRow label="آخر ظهور">{formatDate(foundDevice.lastActive)}</InfoRow>
                <InfoRow label="قوائم التشغيل">{foundDevice.playlistCount || 0}</InfoRow>
              </dl>
              <DialogFooter className="flex-row flex-wrap justify-start gap-2 border-t border-border/70 px-6 py-4 sm:justify-start sm:space-x-0">
                {canManage && (
                  <Button
                    size="sm"
                    variant={revoked ? "outline" : "destructive"}
                    onClick={() => setPendingAction({ device: foundDevice, action: revoked ? "restore" : "revoke" })}
                  >
                    {revoked ? <RotateCcw className="ml-1 size-4" /> : <Trash2 className="ml-1 size-4" />}
                    {revoked ? "إعادة التفعيل" : "سحب الصلاحية"}
                  </Button>
                )}
                {canManage && !revoked && !deviceInfo.lifetime && (
                  <Button size="sm" onClick={() => setPendingAction({ device: foundDevice, action: "lifetime" })}>
                    <Infinity className="ml-1 size-4" /> تفعيل مدى الحياة
                  </Button>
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

      <AlertDialog open={!!pendingAction} onOpenChange={(open) => !open && !saving && setPendingAction(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>{pendingAction?.action === "revoke" ? "سحب صلاحية الجهاز؟" : pendingAction?.action === "lifetime" ? "تفعيل الجهاز مدى الحياة؟" : "إعادة تفعيل سجل الجهاز؟"}</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction?.action === "lifetime"
                ? <>سيُفعَّل التطبيق على الجهاز <span className="font-mono" dir="ltr">{pendingAction.device.macAddress}</span> بدون تاريخ انتهاء، وتُحدَّث كل اشتراكاته إلى مدى الحياة.</>
                : pendingAction?.action === "revoke"
                ? <>سيُوقف الجهاز <span className="font-mono" dir="ltr">{pendingAction.device.macAddress}</span>، وستُزال اشتراكاته من العملاء المرتبطين. لن يستطيع بدء تجربة جديدة تلقائيًا.</>
                : <>سيُسمح للجهاز <span className="font-mono" dir="ltr">{pendingAction?.device.macAddress}</span> بالتسجيل مجددًا. لا تعود الاشتراكات المحذوفة تلقائيًا.</>}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>إلغاء</AlertDialogCancel>
            <AlertDialogAction disabled={saving} onClick={(event) => { event.preventDefault(); void confirmAction(); }}>
              {saving ? "جارٍ التنفيذ..." : pendingAction?.action === "revoke" ? "سحب الصلاحية" : pendingAction?.action === "lifetime" ? "تفعيل مدى الحياة" : "إعادة التفعيل"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
