"use client";

import { useEffect, useRef } from "react";
import { isMobileStaticTarget } from "@/lib/api-client";
import { toast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";

export default function ServiceWorkerRegister() {
  const promptedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    const isCapacitorNative = Boolean(
      (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
    );

    if (isMobileStaticTarget() || isCapacitorNative) {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => {
          registrations.forEach((registration) => {
            void registration.unregister();
          });
        })
        .catch(() => {});
      return;
    }

    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => {
          registrations.forEach((registration) => {
            void registration.unregister();
          });
        })
        .catch(() => {});
      return;
    }

    const hadController = Boolean(navigator.serviceWorker.controller);
    let activeRegistration: ServiceWorkerRegistration | null = null;

    const onControllerChange = () => {
      if (!hadController || promptedRef.current) return;
      promptedRef.current = true;
      toast({
        title: "Versi baharu QuranPulse sedia",
        description: "Muat semula halaman untuk menggunakan kemas kini terkini.",
        action: (
          <ToastAction
            altText="Muat Semula"
            onClick={() => {
              window.location.reload();
            }}
          >
            Muat Semula
          </ToastAction>
        ),
      });
    };

    const onWindowFocus = () => {
      if (activeRegistration) {
        void activeRegistration.update().catch(() => {});
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible" && activeRegistration) {
        void activeRegistration.update().catch(() => {});
      }
    };

    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    window.addEventListener("focus", onWindowFocus);
    document.addEventListener("visibilitychange", onVisibilityChange);

    const onLoad = () => {
      navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          activeRegistration = registration;
        })
        .catch(() => {
          // Registration failure is non-fatal (e.g. private browsing / restricted context)
        });
    };

    let loadListenerAttached = false;
    if (document.readyState === "complete") {
      onLoad();
    } else {
      loadListenerAttached = true;
      window.addEventListener("load", onLoad);
    }

    return () => {
      if (loadListenerAttached) {
        window.removeEventListener("load", onLoad);
      }
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      window.removeEventListener("focus", onWindowFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return null;
}

