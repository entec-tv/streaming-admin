import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "@/lib/notifications";
import { LogOut, Plus, Trash2, ListVideo, Pencil, LockKeyhole, UnlockKeyhole, MonitorSmartphone, CalendarClock, ChevronsUpDown, Check, ChevronLeft } from "lucide-react";
import { PortalBackdrop } from "@/components/portal/PortalBackdrop";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { getPortalAppState, formatPortalDate, PIN_PATTERN, PIN_MESSAGE, APP_STATE_LABELS, APP_STATE_STYLES } from "@/lib/portal-app-state";
import { BrandMark } from "@/components/BrandMark";
import { usePinPrompt } from "@/components/PinPromptDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { portalApi } from "@/services/portal-api";
import { Checkbox } from "@/components/ui/checkbox";

export interface PortalWorkspaceProps {
  macAddress: string;
  deviceKey: string;
  /** "portal": the public user portal (own header, full page). "admin": embedded in the admin panel. */
  variant?: "portal" | "admin";
  /** Called with the fresh login payload after each refresh. */
  onRefreshed?: (data: any) => void;
  /** Called when the device credentials are rejected. */
  onUnauthorized?: () => void;
  onLogout?: () => void;
}

export function PortalWorkspace({ macAddress, deviceKey, variant = "portal", onRefreshed, onUnauthorized, onLogout }: PortalWorkspaceProps) {
  const isAdmin = variant === "admin";
  const [authData, setAuthData] = useState<any>(null);
  const [playlists, setPlaylists] = useState<{ _id?: string; name: string; url?: string; isLocked?: boolean }[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modals state
  const [isM3uOpen, setIsM3uOpen] = useState(false);
  const [isXtreamOpen, setIsXtreamOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // M3U form state
  const [editingM3uIdx, setEditingM3uIdx] = useState<number | null>(null);
  const [m3uName, setM3uName] = useState("");
  const [m3uUrl, setM3uUrl] = useState("");
  const [m3uProtect, setM3uProtect] = useState(false);
  const [m3uPin, setM3uPin] = useState("");
  const [m3uPinConfirm, setM3uPinConfirm] = useState("");
  const [m3uCurrentPin, setM3uCurrentPin] = useState("");

  // Xtream edit state
  const [editingXtreamId, setEditingXtreamId] = useState<string | null>(null);
  const [xtreamUsername, setXtreamUsername] = useState("");
  const [xtreamPlaylistName, setXtreamPlaylistName] = useState("");
  const [xtreamPassword, setXtreamPassword] = useState("");
  const [xtreamHost, setXtreamHost] = useState("");
  const [xtreamProtect, setXtreamProtect] = useState(false);
  const [xtreamPin, setXtreamPin] = useState("");
  const [xtreamPinConfirm, setXtreamPinConfirm] = useState("");
  const [xtreamCurrentPin, setXtreamCurrentPin] = useState("");
  const [availableHosts, setAvailableHosts] = useState<{ _id: string; name: string; url: string }[]>([]);
  const [hostPickerOpen, setHostPickerOpen] = useState(false);
  const { askPin, pinDialog } = usePinPrompt();

  // Once an edit dialog closes, hide the credentials of anything still PIN-locked again,
  // so the user has to re-enter the PIN next time (unless they removed the lock while editing).
  useEffect(() => {
    if (isXtreamOpen) return;
    setSubscriptions((current) => current.map((sub) => sub.isLocked && sub.unlocked
      ? { _id: sub._id, playlistName: sub.playlistName, status: sub.status, appActive: sub.appActive, appExpiry: sub.appExpiry, isLocked: true }
      : sub));
  }, [isXtreamOpen]);

  useEffect(() => {
    if (isM3uOpen) return;
    setM3uCurrentPin("");
    setPlaylists((current) => current.map((playlist) => playlist.isLocked && playlist.url
      ? { ...playlist, url: undefined }
      : playlist));
  }, [isM3uOpen]);

  useEffect(() => {
    let cancelled = false;
    setAuthData({ macAddress, deviceKey, data: null });
    // Never render cached credentials; wait for the server's PIN-filtered response.
    setPlaylists([]);
    setSubscriptions([]);
    setLoading(false);

    portalApi.post("/portal/login", { macAddress, deviceKey })
      .then((res) => {
        if (cancelled) return;
        const freshData = res.data;
        setAuthData({ macAddress, deviceKey, data: freshData });
        setPlaylists(freshData.device?.customPlaylists || []);
        setSubscriptions(freshData.subscriptions || []);
        onRefreshed?.(freshData);
      })
      .catch((err) => {
        if (!cancelled && err.response?.status === 401) onUnauthorized?.();
      });

    portalApi.get("/portal/hosts").then((res) => {
      if (!cancelled && Array.isArray(res.data)) setAvailableHosts(res.data);
    }).catch(() => {});
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [macAddress, deviceKey]);

  const handleLogout = () => onLogout?.();

  const saveM3uPlaylists = async (newList: { _id?: string; name: string; url?: string; isLocked?: boolean }[], pinChange?: { index: number; pin: string | null; currentPin?: string }) => {
    if (!authData) return;
    setSaving(true);
    try {
      const res = await portalApi.post("/portal/playlists", {
        macAddress: authData.macAddress,
        deviceKey: authData.deviceKey,
        playlists: newList,
      });

      if (res.status === 200 || res.status === 201) {
        toast.success("تم الحفظ بنجاح");
        if (pinChange) {
          const target = res.data?.[pinChange.index];
          if (target?._id) await portalApi.post(`/portal/playlists/${target._id}/pin`, {
            macAddress: authData.macAddress, deviceKey: authData.deviceKey, pin: pinChange.pin, currentPin: pinChange.currentPin,
          });
          const refreshed = await portalApi.get("/portal/playlists", { params: { macAddress: authData.macAddress, deviceKey: authData.deviceKey } });
          setPlaylists(refreshed.data || []);
        } else {
          setPlaylists(res.data || []);
        }
        setIsM3uOpen(false);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "حدث خطأ أثناء الحفظ");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveM3u = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!m3uName || !m3uUrl) return;
    if (m3uProtect && m3uPin && !PIN_PATTERN.test(m3uPin)) {
      toast.error(PIN_MESSAGE);
      return;
    }
    if (m3uProtect && m3uPin !== m3uPinConfirm) {
      toast.error("رمز PIN وتأكيده غير متطابقين");
      return;
    }
    if (m3uProtect && !PIN_PATTERN.test(m3uPin) && !(editingM3uIdx !== null && playlists[editingM3uIdx]?.isLocked)) {
      toast.error(PIN_MESSAGE);
      return;
    }

    // Check if the URL is an Xtream API link
    const xtreamMatch = m3uUrl.match(/^(https?:\/\/[^\/]+(?::\d+)?).*[\?&]username=([^&]+).*[\?&]password=([^&]+)/i) || 
                        m3uUrl.match(/^(https?:\/\/[^\/]+(?::\d+)?).*[\?&]password=([^&]+).*[\?&]username=([^&]+)/i);

    if (xtreamMatch && editingM3uIdx === null) {
      // It's an Xtream link! Add as official subscription instead
      setSaving(true);
      try {
        let host = xtreamMatch[1];
        let user = "";
        let pass = "";
        
        if (m3uUrl.indexOf("username=") < m3uUrl.indexOf("password=")) {
           user = xtreamMatch[2];
           pass = xtreamMatch[3];
        } else {
           pass = xtreamMatch[2];
           user = xtreamMatch[3];
        }

        const res = await portalApi.post("/portal/subscription/add", {
          macAddress: authData.macAddress,
          deviceKey: authData.deviceKey,
          data: { username: user, playlistName: m3uName, password: pass, host, ...(m3uProtect && m3uPin ? { playlistPin: m3uPin } : {}) }
        });
        toast.success("تم التعرف على بيانات المصدر وإضافتها بنجاح");
        const added = res.data.subscription;
        setSubscriptions([...subscriptions, added.isLocked ? { _id: added._id, playlistName: added.playlistName || m3uName, status: added.status, appActive: added.appActive, appExpiry: added.appExpiry, isLocked: true } : added]);
        setIsM3uOpen(false);
        setM3uName("");
        setM3uUrl("");
      } catch (err: any) {
        toast.error("حدث خطأ أثناء إضافة الاشتراك");
      } finally {
        setSaving(false);
      }
      return;
    }
    
    let newList = [...playlists];
    if (editingM3uIdx !== null) {
      newList[editingM3uIdx] = { ...newList[editingM3uIdx], name: m3uName, url: m3uUrl };
    } else {
      newList.push({ name: m3uName, url: m3uUrl });
    }
    const wasLocked = editingM3uIdx !== null && Boolean(playlists[editingM3uIdx]?.isLocked);
    const pinChange = m3uProtect && m3uPin
      ? { index: editingM3uIdx ?? newList.length - 1, pin: m3uPin, currentPin: m3uCurrentPin || undefined }
      : !m3uProtect && wasLocked
        ? { index: editingM3uIdx!, pin: null, currentPin: m3uCurrentPin || undefined }
        : undefined;
    saveM3uPlaylists(newList, pinChange);
  };

  const handleDeleteM3u = (index: number) => {
    if (confirm("هل أنت متأكد من حذف هذه القائمة؟")) {
      const newList = playlists.filter((_, i) => i !== index);
      saveM3uPlaylists(newList);
    }
  };

  const handleOpenM3u = (idx: number | null = null) => {
    if (idx !== null) {
      if (playlists[idx].isLocked || !playlists[idx].url) {
        void unlockPlaylist(idx, true);
        return;
      }
      setEditingM3uIdx(idx);
      setM3uName(playlists[idx].name);
      setM3uUrl(playlists[idx].url);
      setM3uProtect(Boolean(playlists[idx].isLocked));
      setM3uPin("");
      setM3uPinConfirm("");
      setM3uCurrentPin("");
    } else {
      setEditingM3uIdx(null);
      setM3uName("");
      setM3uUrl("");
      setM3uProtect(false);
      setM3uPin("");
      setM3uPinConfirm("");
      setM3uCurrentPin("");
    }
    setIsM3uOpen(true);
  };

  const unlockPlaylist = async (idx: number, edit = false) => {
    const playlist = playlists[idx];
    if (!playlist?._id || !authData) return;
    const pin = playlist.isLocked
      ? await askPin({ title: "إدخال رمز PIN", description: `أدخل رمز PIN لقائمة «${playlist.name}»`, confirmLabel: "فتح" })
      : "";
    if (pin === null) return;
    try {
      const response = await portalApi.post(`/portal/playlists/${playlist._id}/unlock`, {
        macAddress: authData.macAddress, deviceKey: authData.deviceKey, pin,
      });
      const updated = [...playlists];
      updated[idx] = { ...playlist, url: response.data.url };
      setPlaylists(updated);
      if (edit) {
        setEditingM3uIdx(idx);
        setM3uName(playlist.name);
        setM3uUrl(response.data.url);
        setM3uProtect(true);
        setM3uCurrentPin(pin);
        setM3uPin("");
        setM3uPinConfirm("");
        setIsM3uOpen(true);
      } else {
        toast.success("تم فتح القائمة");
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || "تعذر فتح القائمة");
    }
  };

  const handleSetPlaylistPin = async (playlist: typeof playlists[number]) => {
    if (!playlist._id || !authData) return;
    const currentPin = playlist.isLocked
      ? await askPin({ title: "رمز PIN الحالي", description: `أدخل رمز PIN الحالي لقائمة «${playlist.name}»`, confirmLabel: "متابعة" })
      : undefined;
    if (playlist.isLocked && currentPin === null) return;
    const pin = await askPin(playlist.isLocked
      ? { title: "تغيير رمز PIN", description: "أدخل رمز PIN جديداً، أو اتركه فارغاً لإزالة القفل.", confirmLabel: "حفظ", allowEmpty: true, confirm: true }
      : { title: "قفل القائمة", description: "أدخل رمز PIN من 4 إلى 32 حرفاً أو رقماً أو رمزاً.", confirmLabel: "قفل", confirm: true });
    if (pin === null) return;
    const nextPin = pin.trim() || null;
    if (nextPin && !PIN_PATTERN.test(nextPin)) {
      toast.error(PIN_MESSAGE);
      return;
    }
    if (nextPin) {
    }
    try {
      await portalApi.post(`/portal/playlists/${playlist._id}/pin`, { macAddress: authData.macAddress, deviceKey: authData.deviceKey, pin: nextPin, currentPin });
      const refreshed = await portalApi.get("/portal/playlists", { params: { macAddress: authData.macAddress, deviceKey: authData.deviceKey } });
      setPlaylists(refreshed.data || []);
      toast.success(nextPin ? "تم قفل القائمة" : "تم إزالة القفل");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "تعذر تحديث PIN");
    }
  };

  const handleDeleteXtream = async (subId: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا الاشتراك؟ لا يمكن التراجع عن هذا الإجراء وسيتم حذفه من لوحة الإدارة أيضاً.")) return;
    try {
      await portalApi.post(`/portal/subscription/delete/${subId}`, {
        macAddress: authData.macAddress,
        deviceKey: authData.deviceKey,
      });
      toast.success("تم حذف الاشتراك بنجاح");
      setSubscriptions(subscriptions.filter(s => s._id !== subId));
    } catch (err: any) {
      toast.error("حدث خطأ أثناء الحذف");
    }
  };

  const handleUnlockXtream = async (sub: any) => {
    const pin = await askPin({ title: "إدخال رمز PIN", description: `أدخل رمز PIN للمصدر «${sub.playlistName || sub.hostName || "مصدر الخدمة"}»`, confirmLabel: "فتح" });
    if (pin === null) return;
    try {
      const response = await portalApi.post(`/portal/subscription/${sub._id}/unlock`, {
        macAddress: authData.macAddress, deviceKey: authData.deviceKey, pin,
      });
      const unlocked = { ...sub, ...response.data, unlocked: true, _enteredPin: pin };
      setSubscriptions(subscriptions.map((item) => item._id === sub._id ? unlocked : item));
      // Go straight to the edit dialog instead of making the user click "تعديل" again.
      handleOpenXtream(unlocked);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "رمز PIN غير صحيح");
    }
  };

  const handleOpenXtreamAdd = () => {
    setEditingXtreamId(null);
    setXtreamUsername("");
    setXtreamPlaylistName("");
    setXtreamPassword("");
    setXtreamHost("");
    setXtreamProtect(false);
    setXtreamPin("");
    setXtreamPinConfirm("");
    setXtreamCurrentPin("");
    setIsXtreamOpen(true);
  };

  const handleOpenXtream = (sub: any) => {
    setEditingXtreamId(sub._id);
    setXtreamUsername(sub.username);
    setXtreamPlaylistName(sub.playlistName || sub.hostName || "");
    setXtreamPassword(sub.password);
    setXtreamHost(sub.hostUrl || sub.hostName || "");
    setXtreamProtect(Boolean(sub.isLocked));
    setXtreamPin("");
    setXtreamPinConfirm("");
    setXtreamCurrentPin(sub._enteredPin || "");
    setIsXtreamOpen(true);
  };

  const handleSaveXtream = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!xtreamUsername || !xtreamPassword || !xtreamHost) return;
    const wasLocked = Boolean(subscriptions.find((sub) => sub._id === editingXtreamId)?.isLocked);
    if (xtreamProtect && xtreamPin && !PIN_PATTERN.test(xtreamPin)) {
      toast.error(PIN_MESSAGE);
      return;
    }
    if (xtreamProtect && xtreamPin !== xtreamPinConfirm) {
      toast.error("رمز PIN وتأكيده غير متطابقين");
      return;
    }
    if (xtreamProtect && !PIN_PATTERN.test(xtreamPin) && !wasLocked) {
      toast.error(PIN_MESSAGE);
      return;
    }
    setSaving(true);
    try {
      if (editingXtreamId) {
        await portalApi.post(`/portal/subscription/update/${editingXtreamId}`, {
          macAddress: authData.macAddress,
          deviceKey: authData.deviceKey,
          data: { playlistName: xtreamPlaylistName.trim(), username: xtreamUsername, password: xtreamPassword, host: xtreamHost }
        });
        if ((xtreamProtect && xtreamPin) || (!xtreamProtect && wasLocked)) {
          await portalApi.post(`/portal/subscription/${editingXtreamId}/pin`, {
            macAddress: authData.macAddress, deviceKey: authData.deviceKey,
            pin: xtreamProtect ? xtreamPin : null, currentPin: xtreamCurrentPin || undefined,
          });
        }
        toast.success("تم تعديل الاشتراك بنجاح");
        
        const newSubs = subscriptions.map(s => {
          if (s._id === editingXtreamId) {
            return { ...s, playlistName: xtreamPlaylistName.trim(), username: xtreamUsername, password: xtreamPassword, hostUrl: xtreamHost, hostName: xtreamHost, isLocked: xtreamProtect, unlocked: true, _enteredPin: xtreamProtect ? (xtreamPin || xtreamCurrentPin) : undefined };
          }
          return s;
        });
        setSubscriptions(newSubs);
      } else {
        const res = await portalApi.post("/portal/subscription/add", {
          macAddress: authData.macAddress,
          deviceKey: authData.deviceKey,
          data: { playlistName: xtreamPlaylistName.trim(), username: xtreamUsername, password: xtreamPassword, host: xtreamHost, ...(xtreamProtect ? { playlistPin: xtreamPin } : {}) }
        });
        toast.success("تمت إضافة المصدر بنجاح");
        if (res.data?.subscription) {
          const added = res.data.subscription;
          setSubscriptions([...subscriptions, added.isLocked ? { _id: added._id, playlistName: added.playlistName, status: added.status, appActive: added.appActive, appExpiry: added.appExpiry, isLocked: true } : added]);
        }
      }
      setIsXtreamOpen(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || "حدث خطأ أثناء الحفظ");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !authData) return null;

  const device = authData.data?.device;
  const appState = getPortalAppState({ ...authData.data, subscriptions });
  const selectedHost = availableHosts.find((h) => h.url === xtreamHost);

  return (
    <div className={isAdmin ? "overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0C0F14] text-slate-100" : "pb-shell min-h-screen text-slate-100"} dir="rtl">
      {!isAdmin && <>
      <PortalBackdrop />
      {/* Header */}
      <header className="pb-header backdrop-blur-lg sticky top-0 z-50">
        <div className="container max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3 focus-visible:outline-none">
            <BrandMark className="pb-logo-glow size-9 shrink-0" />
            <div className="hidden sm:block leading-none">
              <span dir="ltr" className="text-base font-black tracking-tight text-white">
                <span className="text-[#00CC99]">EN</span> TEC
              </span>
              <h1 className="font-semibold text-[11px] text-slate-400 mt-1">بوابة المستخدمين</h1>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2 text-sm font-mono bg-white/[0.04] px-3 py-1.5 rounded-xl border border-white/[0.1] text-slate-200" dir="ltr">
              <span className="pb-dot size-2 rounded-full bg-[#00CC99] text-[#00CC99]" />
              {device?.macAddress}
            </div>
            <Button variant="ghost" size="icon" onClick={handleLogout} title="تسجيل الخروج" aria-label="تسجيل الخروج" className="text-red-400 hover:text-red-300 hover:bg-red-500/10">
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>
      </>}

      <main className={isAdmin ? "space-y-8 p-4 sm:p-6" : "container max-w-5xl mx-auto px-4 py-8 sm:py-10 space-y-8"}>
        {/* Welcome (public portal only) */}
        {!isAdmin && (
          <div className="pb-rise">
            <p className="text-xs font-bold tracking-widest text-[#00CC99]">لوحة جهازك</p>
            <h2 className="mt-2 text-2xl sm:text-4xl font-black tracking-tight text-white">
              تحكم في قوائم التشغيل <span className="pb-gradient-text">من أي مكان</span>
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-400">أي تعديل هنا يصل إلى التطبيق على شاشتك فوراً.</p>
          </div>
        )}

        {/* App status */}
        {isAdmin ? (
        <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 transition-colors ${APP_STATE_STYLES[appState.kind].card}`}>
          <div className="flex items-center gap-3">
            <span className={`flex size-10 items-center justify-center rounded-full ${APP_STATE_STYLES[appState.kind].icon}`}>
              <MonitorSmartphone className="size-5" />
            </span>
            <div>
              <p className="text-xs text-slate-400">حالة التطبيق</p>
              <p className={`text-lg font-extrabold ${APP_STATE_STYLES[appState.kind].text}`}>{APP_STATE_LABELS[appState.kind]}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-300">
            <CalendarClock className="size-4 text-slate-400" />
            <span>{appState.kind === "inactive" ? "منتهي" : appState.expiry ? `ينتهي في: ${formatPortalDate(appState.expiry)}` : "اشتراك دائم"}</span>
            {appState.daysLeft !== null && appState.kind !== "inactive" && (
              <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-xs text-slate-300">متبقي {appState.daysLeft} يوم</span>
            )}
          </div>
        </div>
        ) : (
        <Link
          to="/portal/status"
          className={`pb-rise pb-rise-2 group flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.9)] transition-colors ${APP_STATE_STYLES[appState.kind].card}`}
        >
          <div className="flex items-center gap-3">
            <span className={`flex size-10 items-center justify-center rounded-full ${APP_STATE_STYLES[appState.kind].icon}`}>
              <MonitorSmartphone className="size-5" />
            </span>
            <div>
              <p className="text-xs text-slate-400">حالة التطبيق</p>
              <p className={`text-lg font-extrabold ${APP_STATE_STYLES[appState.kind].text}`}>{APP_STATE_LABELS[appState.kind]}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-300">
            <CalendarClock className="size-4 text-slate-400" />
            <span>{appState.kind === "inactive" ? "منتهي" : appState.expiry ? `ينتهي في: ${formatPortalDate(appState.expiry)}` : "اشتراك دائم"}</span>
            {appState.daysLeft !== null && appState.kind !== "inactive" && (
              <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-xs text-slate-300">متبقي {appState.daysLeft} يوم</span>
            )}
            <ChevronLeft className="size-4 text-slate-500 transition-transform group-hover:-translate-x-1" />
          </div>
        </Link>
        )}

        {/* Unified Playlists */}
        <section className="pb-rise pb-rise-3 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold flex items-center gap-3 text-white">
              <span className="pb-icon-ring size-9 rounded-xl text-[#00CC99]">
                <ListVideo className="w-5 h-5" />
              </span>
              قوائم التشغيل الخاصة بك
              {playlists.length + subscriptions.length > 0 && (
                <span className="rounded-full bg-[#00CC99]/15 px-2.5 py-0.5 text-xs font-bold text-[#2CE0B2]">
                  {playlists.length + subscriptions.length}
                </span>
              )}
            </h2>
            <div className="flex items-center gap-2">
              <Button onClick={handleOpenXtreamAdd} variant="outline" className="rounded-xl border-[#35BDF2]/40 bg-[#35BDF2]/[0.06] text-[#8FDCFA] hover:bg-[#35BDF2]/15 hover:text-white font-bold gap-2">
                <Plus className="w-4 h-4" />
                إضافة بيانات المصدر
              </Button>
              <Button onClick={() => handleOpenM3u()} className="pb-btn-glow rounded-xl bg-[#00CC99] hover:bg-[#19DBA9] text-[#081016] font-extrabold gap-2">
                <Plus className="w-4 h-4" />
                إضافة قائمة تشغيل
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {playlists.length === 0 && subscriptions.length === 0 ? (
              <div className="pb-glass col-span-full rounded-3xl border-dashed px-6 py-12 text-center">
                <span className="pb-icon-ring mx-auto size-16 rounded-2xl text-[#00CC99]">
                  <ListVideo className="size-8" />
                </span>
                <h3 className="mt-5 text-lg font-extrabold text-white">لم تقم بإضافة أي قوائم أو مصادر إلى جهازك بعد.</h3>
                <p className="mt-1.5 text-sm text-slate-400">ابدأ بإضافة أول قائمة تشغيل، وستظهر في التطبيق على شاشتك فوراً.</p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                  <Button onClick={() => handleOpenM3u()} className="pb-btn-glow rounded-xl bg-[#00CC99] hover:bg-[#19DBA9] text-[#081016] font-extrabold gap-2">
                    <Plus className="w-4 h-4" />
                    إضافة قائمة تشغيل
                  </Button>
                  <Button onClick={handleOpenXtreamAdd} variant="ghost" className="rounded-xl text-slate-300 hover:bg-white/[0.06] hover:text-white font-bold gap-2">
                    أو أضف بيانات المصدر
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {/* Render Xtream Subscriptions */}
                {subscriptions.map((sub) => (
                  <Card key={sub._id} className="pb-glass pb-card rounded-2xl border-[#00CC99]/25 p-5 flex flex-col justify-between gap-4 group relative overflow-hidden text-slate-100">
                    <div className="absolute top-0 right-0 bg-[#00CC99]/15 text-[#2CE0B2] text-[10px] font-bold px-2.5 py-1 rounded-bl-xl">
                      مصدر
                    </div>
                    {sub.isLocked && !sub.unlocked ? <div className="space-y-3 pt-3">
                      <h3 className="font-bold text-lg text-white">{sub.playlistName || "مصدر الخدمة"}</h3>
                      <p className="text-sm text-slate-400">أدخل الرمز لعرض بيانات الاشتراك.</p>
                      <Button variant="outline" onClick={() => void handleUnlockXtream(sub)} className="border-[#00CC99]/40 text-[#2CE0B2] hover:bg-[#00CC99]/10"><LockKeyhole className="ml-2 size-4" /> إدخال PIN</Button>
                    </div> : <div className="space-y-3 mt-2">
                      <div className="flex items-start justify-between">
                        <h3 className="font-bold text-lg text-white truncate pr-2">{sub.playlistName || sub.hostName || 'مصدر الخدمة'}</h3>
                        <StatusBadge status={sub.status} />
                      </div>
                      <div className="text-sm text-slate-300 bg-[#0C0F14] p-3 rounded-lg border border-white/[0.06] font-mono" dir="ltr">
                        <div className="flex justify-between items-center">
                          <span>User: {sub.username}</span>
                        </div>
                      </div>
                    </div>}
                    {(!sub.isLocked || sub.unlocked) && <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.06]">
                      <Button variant="ghost" size="sm" onClick={() => handleOpenXtream(sub)} className="text-slate-300 hover:text-white">
                        <Pencil className="w-4 h-4 ml-1.5" /> تعديل
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleDeleteXtream(sub._id)}
                        className="text-red-400 hover:bg-red-600/20 hover:text-red-300"
                      >
                        <Trash2 className="w-4 h-4 ml-1.5" /> حذف
                      </Button>
                    </div>}
                  </Card>
                ))}

                {/* Render M3U Playlists */}
                {playlists.map((playlist, idx) => (
                  <Card key={idx} className="pb-glass pb-card rounded-2xl p-5 flex flex-col justify-between gap-4 group relative overflow-hidden text-slate-100">
                    <div className="absolute top-0 right-0 bg-[#35BDF2]/12 text-[#8FDCFA] text-[10px] font-bold px-2.5 py-1 rounded-bl-xl">
                      قائمة خارجية
                    </div>
                    <div className="space-y-1 mt-2">
                      <h3 className="font-bold text-lg text-white">{playlist.name}</h3>
                      {playlist.isLocked ? <p className="text-sm text-slate-400">أدخل الرمز لعرض رابط القائمة.</p> : <p className="text-sm text-slate-400 font-mono truncate" dir="ltr">{playlist.url}</p>}
                    </div>
                    <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.06]">
                      <Button variant="ghost" size="sm" onClick={() => handleOpenM3u(idx)} className="text-slate-300 hover:text-white">
                        <Pencil className="w-4 h-4 ml-1.5" /> تعديل
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => void handleSetPlaylistPin(playlist)} className="text-slate-300 hover:text-white">
                        {playlist.isLocked ? <UnlockKeyhole className="w-4 h-4 ml-1.5" /> : <LockKeyhole className="w-4 h-4 ml-1.5" />}{playlist.isLocked ? "تغيير PIN" : "قفل PIN"}
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleDeleteM3u(idx)}
                        className="text-red-400 hover:bg-red-600/20 hover:text-red-300"
                      >
                        <Trash2 className="w-4 h-4 ml-1.5" /> حذف
                      </Button>
                    </div>
                  </Card>
                ))}
              </>
            )}
          </div>
        </section>

      </main>

      {/* M3U Dialog */}
      <Dialog open={isM3uOpen} onOpenChange={setIsM3uOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto overscroll-contain sm:max-w-[425px] bg-[#131720] border-white/[0.1] text-white" dir="rtl">
          <DialogHeader>
            <DialogTitle>{editingM3uIdx !== null ? "تعديل القائمة" : "إضافة قائمة جديدة"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveM3u} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label className="text-slate-200">اسم القائمة</Label>
              <Input 
                value={m3uName} 
                onChange={(e) => setM3uName(e.target.value)} 
                placeholder="مثال: القنوات الرياضية"
                className="bg-[#0C0F14] border-white/[0.1] focus-visible:ring-[#00CC99]"
                required
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-200">رابط القائمة (URL)</Label>
              <Input 
                value={m3uUrl} 
                onChange={(e) => setM3uUrl(e.target.value)} 
                placeholder="https://example.com/list"
                dir="ltr"
                className="font-mono text-left bg-[#0C0F14] border-white/[0.1] focus-visible:ring-[#00CC99]"
                required
              />
              <p className="text-[11px] text-slate-400 pt-1">
                يمكنك إدخال رابط قائمة أو بيانات مصدر الخدمة؛ يستخرج النظام عنوان الخادم واسم المستخدم وكلمة المرور تلقائياً عند توفرها.
              </p>
            </div>
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-200">
                <Checkbox checked={m3uProtect} onCheckedChange={(checked) => setM3uProtect(checked === true)} />
                <LockKeyhole className="size-4 text-[#00CC99]" /> قفل بيانات القائمة برمز PIN
              </label>
              {m3uProtect && <div className="space-y-1">
                <Label className="text-slate-200">رمز PIN (حروف وأرقام ورموز، 4 إلى 32)</Label>
                <Input type="password" maxLength={32} autoComplete="new-password" value={m3uPin} onChange={(event) => setM3uPin(event.target.value.replace(/\s/g, ""))} placeholder={editingM3uIdx !== null && playlists[editingM3uIdx]?.isLocked ? "اتركه فارغاً للإبقاء على الرمز الحالي" : "أدخل PIN"} dir="ltr" className="font-mono text-left bg-[#0C0F14] border-white/[0.1] focus-visible:ring-[#00CC99]" />
                {m3uPin && <div className="space-y-1 pt-1">
                  <Label className="text-slate-200">تأكيد رمز PIN</Label>
                  <Input type="password" maxLength={32} autoComplete="new-password" value={m3uPinConfirm} onChange={(event) => setM3uPinConfirm(event.target.value.replace(/\s/g, ""))} placeholder="أعد إدخال رمز PIN" dir="ltr" aria-invalid={m3uPinConfirm.length > 0 && m3uPinConfirm !== m3uPin} className={`font-mono text-left bg-[#0C0F14] border-white/[0.1] focus-visible:ring-[#00CC99] ${m3uPinConfirm.length > 0 && m3uPinConfirm !== m3uPin ? "border-red-500/60" : ""}`} />
                  {m3uPinConfirm.length > 0 && m3uPinConfirm !== m3uPin && <p className="text-[11px] text-red-400">الرمزان غير متطابقين</p>}
                  {m3uPinConfirm.length > 0 && m3uPinConfirm === m3uPin && <p className="text-[11px] text-[#2CE0B2]">الرمزان متطابقان</p>}
                </div>}
                {editingM3uIdx !== null && playlists[editingM3uIdx]?.isLocked && <p className="text-[11px] text-slate-400">أدخل رمزاً جديداً لتغييره، أو أزل علامة القفل لإلغاء الحماية.</p>}
              </div>}
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="ghost" onClick={() => setIsM3uOpen(false)}>إلغاء</Button>
              <Button type="submit" disabled={saving} className="bg-[#00CC99] hover:bg-[#19DBA9] text-[#081016] font-extrabold">
                {saving ? "جاري الحفظ..." : "حفظ"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Xtream Edit / Add Dialog */}
      <Dialog open={isXtreamOpen} onOpenChange={setIsXtreamOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto overscroll-contain sm:max-w-[450px] bg-[#131720] border-white/[0.1] text-white" dir="rtl">
          <DialogHeader>
            <DialogTitle>{editingXtreamId !== null ? "تعديل بيانات المصدر" : "إضافة مصدر جديد"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveXtream} className="space-y-4 pt-4">
            {availableHosts.length > 0 && editingXtreamId !== null && Boolean(subscriptions.find((sub) => sub._id === editingXtreamId)?.isLocked) && (
              <div className="space-y-2">
                <Label className="text-slate-200 text-xs">اختر سيرفراً معتمداً (أو اكتب سيرفراً آخر بالأسفل):</Label>
                <Popover open={hostPickerOpen} onOpenChange={setHostPickerOpen} modal>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      role="combobox"
                      aria-expanded={hostPickerOpen}
                      className="flex h-10 w-full items-center justify-between gap-2 rounded-md border border-white/[0.1] bg-[#0C0F14] px-3 text-sm text-slate-200 hover:border-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00CC99]"
                    >
                      <span className={`truncate ${selectedHost ? "" : "text-slate-500"}`}>
                        {selectedHost ? selectedHost.name : "اختر سيرفراً..."}
                      </span>
                      <ChevronsUpDown className="size-4 shrink-0 text-slate-400" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] p-0 bg-[#131720] border-white/[0.1] text-white" dir="rtl">
                    <Command className="bg-transparent text-white">
                      <CommandInput placeholder="ابحث عن سيرفر..." className="text-white placeholder:text-slate-500" />
                      <CommandList className="max-h-60">
                        <CommandEmpty className="py-4 text-center text-sm text-slate-400">لا يوجد سيرفر بهذا الاسم</CommandEmpty>
                        <CommandGroup>
                          {availableHosts.map((h) => (
                            <CommandItem
                              key={h._id}
                              value={`${h.name} ${h._id}`}
                              onSelect={() => {
                                setXtreamHost(h.url);
                                setHostPickerOpen(false);
                              }}
                              className="cursor-pointer text-slate-200 data-[selected=true]:bg-[#00CC99]/15 data-[selected=true]:text-[#2CE0B2]"
                            >
                              <Check className={`size-4 shrink-0 text-[#00CC99] ${xtreamHost === h.url ? "opacity-100" : "opacity-0"}`} />
                              <span className="truncate">{h.name}</span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            )}
            <div className="space-y-2">
              <Label className="text-slate-200">رابط السيرفر (Host URL)</Label>
              <Input 
                value={xtreamHost} 
                onChange={(e) => setXtreamHost(e.target.value)} 
                dir="ltr"
                placeholder="http://domain.com:port"
                className="font-mono text-left bg-[#0C0F14] border-white/[0.1] focus-visible:ring-[#00CC99]"
                required
              />
              <p className="text-[11px] text-slate-400">
                أدخل رابط السيرفر الخاص بك كما وصلك من مزود الخدمة.
              </p>
            </div>
            <div className="space-y-2">
              <Label className="text-slate-200">اسم القائمة</Label>
              <Input
                value={xtreamPlaylistName}
                onChange={(e) => setXtreamPlaylistName(e.target.value)}
                placeholder="مثال: الباقة الرياضية"
                className="bg-[#0C0F14] border-white/[0.1] focus-visible:ring-[#00CC99]"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-200">اسم المستخدم (Username)</Label>
              <Input 
                value={xtreamUsername} 
                onChange={(e) => setXtreamUsername(e.target.value)} 
                dir="ltr"
                className="font-mono text-left bg-[#0C0F14] border-white/[0.1] focus-visible:ring-[#00CC99]"
                required
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-200">كلمة المرور (Password)</Label>
              <Input 
                value={xtreamPassword} 
                onChange={(e) => setXtreamPassword(e.target.value)} 
                dir="ltr"
                className="font-mono text-left bg-[#0C0F14] border-white/[0.1] focus-visible:ring-[#00CC99]"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-200">
                <Checkbox checked={xtreamProtect} onCheckedChange={(checked) => setXtreamProtect(checked === true)} />
                <LockKeyhole className="size-4 text-[#00CC99]" /> قفل بيانات الاشتراك برمز PIN
              </label>
              {xtreamProtect && <div className="space-y-1">
                <Label className="text-slate-200">رمز PIN (حروف وأرقام ورموز، 4 إلى 32)</Label>
                <Input type="password" maxLength={32} autoComplete="new-password" value={xtreamPin} onChange={(event) => setXtreamPin(event.target.value.replace(/\s/g, ""))} placeholder={editingXtreamId && subscriptions.find((sub) => sub._id === editingXtreamId)?.isLocked ? "اتركه فارغاً للإبقاء على الرمز الحالي" : "أدخل PIN"} dir="ltr" className="font-mono text-left bg-[#0C0F14] border-white/[0.1] focus-visible:ring-[#00CC99]" />
                {xtreamPin && <div className="space-y-1 pt-1">
                  <Label className="text-slate-200">تأكيد رمز PIN</Label>
                  <Input type="password" maxLength={32} autoComplete="new-password" value={xtreamPinConfirm} onChange={(event) => setXtreamPinConfirm(event.target.value.replace(/\s/g, ""))} placeholder="أعد إدخال رمز PIN" dir="ltr" aria-invalid={xtreamPinConfirm.length > 0 && xtreamPinConfirm !== xtreamPin} className={`font-mono text-left bg-[#0C0F14] border-white/[0.1] focus-visible:ring-[#00CC99] ${xtreamPinConfirm.length > 0 && xtreamPinConfirm !== xtreamPin ? "border-red-500/60" : ""}`} />
                  {xtreamPinConfirm.length > 0 && xtreamPinConfirm !== xtreamPin && <p className="text-[11px] text-red-400">الرمزان غير متطابقين</p>}
                  {xtreamPinConfirm.length > 0 && xtreamPinConfirm === xtreamPin && <p className="text-[11px] text-[#2CE0B2]">الرمزان متطابقان</p>}
                </div>}
                {editingXtreamId && subscriptions.find((sub) => sub._id === editingXtreamId)?.isLocked && <p className="text-[11px] text-slate-400">أدخل رمزاً جديداً لتغييره، أو أزل علامة القفل لإلغاء الحماية.</p>}
              </div>}
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="ghost" onClick={() => setIsXtreamOpen(false)}>إلغاء</Button>
              <Button type="submit" disabled={saving} className="bg-[#00CC99] hover:bg-[#19DBA9] text-[#081016] font-extrabold">
                {saving ? "جاري الحفظ..." : (editingXtreamId !== null ? "حفظ التعديلات" : "إضافة الاشتراك")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {pinDialog}
    </div>
  );
}
