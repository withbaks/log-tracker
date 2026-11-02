import { useEffect } from "react";

const LIVE_REFRESH_MS = 8000;

export function useLiveRefresh(
  refresh: (silent?: boolean) => void | Promise<void>,
  intervalMs = LIVE_REFRESH_MS,
) {
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === "visible") {
        void refresh(true);
      }
    }
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refresh(true);
      }
    }, intervalMs);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [intervalMs, refresh]);
}
