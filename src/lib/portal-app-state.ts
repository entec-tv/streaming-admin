/** Playlist PIN: 4–32 printable characters (letters, digits and symbols, no spaces). Mirrors the backend rule. */
export const PIN_PATTERN = /^[\x21-\x7E]{4,32}$/;
export const PIN_MESSAGE = "يجب أن يتكون PIN من 4 إلى 32 حرفاً أو رقماً أو رمزاً بدون مسافات";

export type PortalAppStateKind = "active" | "trial" | "inactive";

export interface PortalAppState {
  kind: PortalAppStateKind;
  /** null with kind "active" means a permanent subscription. */
  expiry: Date | null;
  daysLeft: number | null;
}

export const APP_STATE_LABELS: Record<PortalAppStateKind, string> = {
  active: "مفعل",
  trial: "فترة تجربة",
  inactive: "غير مفعل",
};

export const APP_STATE_STYLES: Record<PortalAppStateKind, { card: string; icon: string; text: string }> = {
  active: {
    card: "border-[#00CC99]/30 bg-[#00CC99]/[0.06] hover:bg-[#00CC99]/[0.1]",
    icon: "bg-[#00CC99]/15 text-[#00CC99]",
    text: "text-[#2CE0B2]",
  },
  trial: {
    card: "border-amber-400/30 bg-amber-400/[0.06] hover:bg-amber-400/[0.1]",
    icon: "bg-amber-400/15 text-amber-300",
    text: "text-amber-300",
  },
  inactive: {
    card: "border-red-500/30 bg-red-950/20 hover:bg-red-950/30",
    icon: "bg-red-500/20 text-red-400",
    text: "text-red-400",
  },
};

const DAY_MS = 24 * 60 * 60 * 1000;

function daysUntil(date: Date, now: Date) {
  return Math.max(0, Math.ceil((date.getTime() - now.getTime()) / DAY_MS));
}

/** Derives the app state from the portal login payload: paid subscription first, then the device trial. */
export function getPortalAppState(data: any, now = new Date()): PortalAppState {
  if (data?.device?.status === "revoked") return { kind: "inactive", expiry: null, daysLeft: null };
  if (data?.device?.lifetime) return { kind: "active", expiry: null, daysLeft: null };

  let active = false;
  let maxExpiry: Date | null = null;
  for (const sub of data?.subscriptions ?? []) {
    if (sub.appActive === false) continue;
    if (!sub.appExpiry) return { kind: "active", expiry: null, daysLeft: null };
    const exp = new Date(sub.appExpiry);
    if (exp > now) {
      active = true;
      if (!maxExpiry || exp > maxExpiry) maxExpiry = exp;
    }
  }
  const deviceUntil = data?.device?.activatedUntil ? new Date(data.device.activatedUntil) : null;
  const adminActivated = Boolean(deviceUntil && deviceUntil > now);
  if (adminActivated && (!maxExpiry || deviceUntil! > maxExpiry)) {
    active = true;
    maxExpiry = deviceUntil;
  }
  const trialEnd = data?.device?.trialEndsAt ? new Date(data.device.trialEndsAt) : null;
  if (active && maxExpiry) {
    // A subscription the user added during the trial expires with the trial; the admin extends it to activate.
    const isTrial = !adminActivated && trialEnd !== null && maxExpiry.getTime() <= trialEnd.getTime() + 60 * 60 * 1000;
    return { kind: isTrial ? "trial" : "active", expiry: maxExpiry, daysLeft: daysUntil(maxExpiry, now) };
  }

  if (trialEnd && trialEnd > now) return { kind: "trial", expiry: trialEnd, daysLeft: daysUntil(trialEnd, now) };

  return { kind: "inactive", expiry: null, daysLeft: null };
}

export function formatPortalDate(date: Date) {
  return date.toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });
}
