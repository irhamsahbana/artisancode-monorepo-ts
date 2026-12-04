import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { shouldNotifyUpdate } from "@/lib/app-update";

const CHECK_INTERVAL_MS = 5 * 60 * 1000;

export function AppVersionWatcher() {
  const notifiedIds = useRef(new Set<string>());

  useEffect(() => {
    if (import.meta.env.DEV) return;

    const check = async () => {
      try {
        const res = await fetch("/version.json", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { id?: unknown };
        if (!shouldNotifyUpdate(__BUILD_ID__, data.id, notifiedIds.current))
          return;
        notifiedIds.current.add(data.id);
        toast("Versi baru CRM Wika Beton tersedia.", {
          id: "app-update",
          duration: Infinity,
          action: {
            label: "Muat ulang",
            onClick: () => location.reload(),
          },
        });
      } catch {
        // ignore network errors silently
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void check();
    };
    const onFocus = () => void check();
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") void check();
    }, CHECK_INTERVAL_MS);

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onFocus);
      window.clearInterval(intervalId);
    };
  }, []);

  return null;
}
