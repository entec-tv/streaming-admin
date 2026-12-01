import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalWorkspace } from "@/components/portal/PortalWorkspace";

export const Route = createFileRoute("/portal/")({
  head: () => ({
    meta: [
      { title: "بوابة المستخدمين — EN TEC" },
    ],
  }),
  component: PortalDashboard,
});

function PortalDashboard() {
  const navigate = Route.useNavigate();
  const [auth, setAuth] = useState<{ macAddress: string; deviceKey: string } | null>(null);

  useEffect(() => {
    const dataStr = localStorage.getItem("portal_auth");
    if (!dataStr) {
      navigate({ to: "/portal/login", replace: true });
      return;
    }
    try {
      const parsed = JSON.parse(dataStr);
      setAuth({ macAddress: parsed.macAddress, deviceKey: parsed.deviceKey });
    } catch {
      localStorage.removeItem("portal_auth");
      navigate({ to: "/portal/login", replace: true });
    }
  }, [navigate]);

  const logout = () => {
    localStorage.removeItem("portal_auth");
    navigate({ to: "/portal/login", replace: true });
  };

  if (!auth) return null;

  return (
    <PortalWorkspace
      macAddress={auth.macAddress}
      deviceKey={auth.deviceKey}
      onRefreshed={(data) => localStorage.setItem("portal_auth", JSON.stringify({ ...auth, data }))}
      onUnauthorized={logout}
      onLogout={logout}
    />
  );
}
