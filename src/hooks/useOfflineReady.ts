import { useEffect, useState } from "react";

/**
 * True once a service worker controls this page, i.e. the app shell is cached
 * and the app will load without a network (SPEC §5.2, §10). Client-only.
 */
export function useOfflineReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const sw = navigator.serviceWorker;
    const update = () => setReady(Boolean(sw.controller));
    update();
    void sw.ready.then(update).catch(() => undefined);
    sw.addEventListener("controllerchange", update);
    return () => sw.removeEventListener("controllerchange", update);
  }, []);
  return ready;
}
