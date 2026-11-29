"use client";

import { useState, useSyncExternalStore } from "react";
import { MonitorSmartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const STORAGE_KEY = "horarios:mobile-warning-accepted";

function isMobileDevice(): boolean {
  if (typeof window === "undefined") return false;
  const ua = navigator.userAgent || "";
  const mobileUa = /Android|iPhone|iPod|iPad|Mobile|IEMobile|Opera Mini/i.test(ua);
  // iPadOS se presenta como Mac; se detecta por soporte táctil.
  const iPadOs = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
  const smallTouchScreen =
    window.matchMedia("(pointer: coarse)").matches &&
    window.matchMedia("(max-width: 1024px)").matches;
  return mobileUa || iPadOs || smallTouchScreen;
}

function readAccepted(): boolean {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    // sessionStorage puede no estar disponible (modo privado); se muestra igual.
    return false;
  }
}

const noopSubscribe = () => () => {};

export function MobileWarningDialog({ onLogout }: { onLogout: () => void }) {
  // Solo se evalúa en el cliente; en el servidor nunca se muestra (evita desajustes de hidratación).
  const shouldWarn = useSyncExternalStore(
    noopSubscribe,
    () => !readAccepted() && isMobileDevice(),
    () => false
  );
  const [dismissed, setDismissed] = useState(false);
  const open = shouldWarn && !dismissed;

  const handleContinue = () => {
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // ignorar
    }
    setDismissed(true);
  };

  return (
    <Dialog open={open}>
      <DialogContent
        showCloseButton={false}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader className="items-center text-center sm:items-start sm:text-left">
          <div className="mb-1 flex size-11 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
            <MonitorSmartphone className="size-5" />
          </div>
          <DialogTitle>Esta aplicación está pensada para escritorio</DialogTitle>
          <DialogDescription>
            ProfeKit Horarios no está diseñado para teléfonos ni dispositivos
            móviles. Para una mejor experiencia, te recomendamos usarlo desde un
            computador. Si continúas, algunas pantallas podrían verse o
            funcionar de forma incorrecta.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onLogout}>
            Cerrar sesión
          </Button>
          <Button onClick={handleContinue}>Continuar de todos modos</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
