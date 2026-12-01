import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { LoaderCircle, MonitorSmartphone, Search, X } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { RequireAuth } from "@/components/RequireAuth";
import { PortalWorkspace } from "@/components/portal/PortalWorkspace";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "@/lib/notifications";
import { formatMacAddress } from "@/lib/utils";
import { api } from "@/services/api";
import { useData } from "@/store/data-store";
import { useAuth } from "@/store/auth";

export const Route = createFileRoute("/user-portal")({
  head: () => ({ meta: [{ title: "بوابة المستخدمين — EN TEC Server" }] }),
  validateSearch: (search: Record<string, unknown>) => ({
    mac: typeof search.mac === "string" ? search.mac : undefined,
  }),
  component: () => (
    <RequireAuth>
      <UserPortalPage />
    </RequireAuth>
  ),
});

type DeviceRow = { macAddress: string; status?: string; lastActive?: string; playlistCount?: number };

const normalizeMac = (value: string) => value.toUpperCase().replace(/[^A-F0-9]/g, "");

const formatDate = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" });
};

function UserPortalPage() {
  const { role, ready } = useAuth();
  const { searchDevice } = useData();
  const { mac } = Route.useSearch();
  const navigate = Route.useNavigate();
  const canManage = role === "owner" || role === "admin";

  const [query, setQuery] = useState("");
  const [devices, setDevices] = useState<DeviceRow[]>([]);
  const [opening, setOpening] = useState(false);
  const [selected, setSelected] = useState<{ macAddress: string; deviceKey: string } | null>(null);

  useEffect(() => {
    if (!ready || !canManage) return;
    api.get("/devices").then(({ data }) => setDevices(Array.isArray(data) ? data : [])).catch(() => {});
  }, [ready, canManage]);

  const openDevice = async (macAddress: string) => {
    setOpening(true);
    try {
      const device = await searchDevice(macAddress);
      if (!device?.deviceKey) {
        toast.error("لم يتم العثور على جهاز بهذا الماك");
        return;
      }
      setSelected({ macAddress: device.macAddress, deviceKey: device.deviceKey });
      setQuery("");
      if (normalizeMac(mac || "") !== normalizeMac(device.macAddress)) {
        navigate({ search: { mac: device.macAddress }, replace: true });
      }
    } finally {
      setOpening(false);
    }
  };

  // Deep link: /user-portal?mac=AA:BB:...
  useEffect(() => {
    if (!ready || !canManage || !mac) return;
    if (selected && normalizeMac(selected.macAddress) === normalizeMac(mac)) return;
    void openDevice(mac);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, canManage, mac]);

  const matches = useMemo(() => {
    const needle = normalizeMac(query);
    const list = needle ? devices.filter((d) => normalizeMac(d.macAddress).includes(needle)) : devices;
    return list.slice(0, 8);
  }, [devices, query]);

  const closeDevice = () => {
    setSelected(null);
    navigate({ search: { mac: undefined }, replace: true });
  };

  if (ready && !canManage) {
    return (
      <AppShell title="بوابة المستخدمين" description="عرض وإدارة بوابة جهاز العميل">
        <Card className="surface-card border-border/70 p-8 text-center text-muted-foreground">
          لا تملك صلاحية إدارة بوابة المستخدمين.
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell title="بوابة المستخدمين" description="افتح بوابة أي جهاز بالماك وأدر قوائمه ومصادره كما يراها العميل">
      <div className="space-y-6">
        <Card className="surface-card border-border/70 p-5">
          <form
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(event) => {
              event.preventDefault();
              if (normalizeMac(query).length === 12) void openDevice(query);
              else if (matches.length === 1) void openDevice(matches[0].macAddress);
              else toast.error("أدخل الماك أدرس كاملاً أو اختر جهازاً من القائمة");
            }}
          >
            <div className="flex-1 space-y-2">
              <label htmlFor="portal-mac" className="block text-sm font-bold">الماك أدرس (MAC Address)</label>
              <Input
                id="portal-mac"
                dir="ltr"
                className="font-mono text-left"
                placeholder="AA:BB:CC:11:22:33"
                maxLength={17}
                value={query}
                onChange={(event) => setQuery(formatMacAddress(event.target.value, query))}
              />
            </div>
            <Button type="submit" disabled={opening} className="gap-2">
              {opening ? <LoaderCircle className="size-4 animate-spin" /> : <Search className="size-4" />}
              فتح البوابة
            </Button>
          </form>

          {!selected && matches.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-xs font-bold text-muted-foreground">{query ? "أجهزة مطابقة" : "آخر الأجهزة نشاطاً"}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {matches.map((device) => (
                  <button
                    key={device.macAddress}
                    type="button"
                    disabled={opening}
                    onClick={() => void openDevice(device.macAddress)}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/70 px-4 py-3 text-right transition-colors hover:border-primary/50 hover:bg-primary/5"
                  >
                    <span className="flex items-center gap-3">
                      <MonitorSmartphone className="size-4 text-primary" />
                      <span dir="ltr" className="font-mono text-sm">{device.macAddress}</span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {device.status === "revoked" ? "محظور" : formatDate(device.lastActive)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>

        {selected && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                بوابة الجهاز <span dir="ltr" className="font-mono font-bold text-foreground">{selected.macAddress}</span>
              </p>
              <Button variant="ghost" size="sm" onClick={closeDevice} className="gap-1.5">
                <X className="size-4" /> إغلاق
              </Button>
            </div>
            <PortalWorkspace
              key={selected.macAddress}
              variant="admin"
              macAddress={selected.macAddress}
              deviceKey={selected.deviceKey}
              onUnauthorized={() => {
                toast.error("تعذر فتح بوابة هذا الجهاز");
                closeDevice();
              }}
            />
          </div>
        )}
      </div>
    </AppShell>
  );
}
