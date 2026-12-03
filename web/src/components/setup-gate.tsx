import { Navigate, Outlet, useLocation } from "react-router";

import { useSetupStatus } from "@/hooks/use-setup";
import { clearRefreshToken, clearToken } from "@/services/auth";

export function SetupGate() {
  const { data, isLoading } = useSetupStatus();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const needsSetup = data ? data.needsSetup || !data.hasSystemMail : false;

  // No users exist yet, so any stored session is from a wiped database: drop it.
  if (needsSetup) {
    clearToken();
    clearRefreshToken();
  }

  // On first run, when initial setup is required, redirect every route to /setup
  if (needsSetup && location.pathname !== "/setup") {
    return <Navigate to="/setup" replace />;
  }

  // When setup is not needed, /setup redirects to /login
  if (!needsSetup && location.pathname === "/setup") {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
