"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { withBasePath } from "@/lib/basePath";

const CHECK_THROTTLE_MS = 5000;

/**
 * Detecta cambios de cuenta o cierre de sesión en ProfeKit mientras Horarios está abierto
 * en otra pestaña, verificando al recuperar visibilidad o foco.
 */
export function ProfekitSessionGuard() {
  const pathname = usePathname();
  const lastCheckedRef = useRef(0);
  const checkingRef = useRef(false);

  useEffect(() => {
    const checkSession = async () => {
      if (document.visibilityState === "hidden") return;
      const now = Date.now();
      if (checkingRef.current || now - lastCheckedRef.current < CHECK_THROTTLE_MS) return;

      checkingRef.current = true;
      lastCheckedRef.current = now;

      try {
        const res = await fetch(withBasePath("/api/auth/profekit/sync?check=1"), {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as { status?: string };
        if (data.status === "mismatch" || data.status === "logged_out") {
          const next = pathname || "/app";
          window.location.assign(
            withBasePath(`/api/auth/profekit/sync?next=${encodeURIComponent(next)}`)
          );
        }
      } catch {
        // Ignorar errores transitorios de red en segundo plano.
      } finally {
        checkingRef.current = false;
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") void checkSession();
    };
    const handleFocus = () => {
      void checkSession();
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleFocus);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleFocus);
    };
  }, [pathname]);

  return null;
}
