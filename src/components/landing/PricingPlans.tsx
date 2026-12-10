"use client";

import { useState } from "react";
import { ArrowRight, Building2, CalendarClock, Check, GraduationCap, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Precios de la licencia individual. Se cobran en ProfeKit › Mi suscripción: deben coincidir con los planes
 * `horarios_m1`, `horarios_m3`, `horarios_m6` y `horarios_m12` de `src/data/addonsCatalog.ts` (repositorio profekit).
 */
const INDIVIDUAL_PLANS = [
  { months: 1, label: "1 mes", period: "/ mes", renewal: "cada mes", amount: 19990 },
  { months: 3, label: "3 meses", period: "/ 3 meses", renewal: "cada 3 meses", amount: 49990 },
  { months: 6, label: "6 meses", period: "/ 6 meses", renewal: "cada 6 meses", amount: 79990 },
  { months: 12, label: "1 año", period: "/ año", renewal: "cada año", amount: 139990 },
];
const MONTHLY_AMOUNT = INDIVIDUAL_PLANS[0].amount;
/** Valor neto desde el que parte la propuesta institucional (sin periodicidad: varía según la cotización). */
const INSTITUTIONAL_FROM_AMOUNT = 99990;
const SUBSCRIBE_URL = "https://www.profekit.cl/mi-suscripcion?destacar=horarios";

const INDIVIDUAL_FEATURES = [
  "Generación automática de horarios sin topes",
  "Ajustes manuales con validación al instante",
  "Exportación a PDF y Excel por curso, docente y sala",
  "Compra en línea, sin trámites institucionales",
];

const INSTITUTIONAL_FEATURES = [
  "Reunión de demostración en vivo por videollamada",
  "Cotización formal para Dirección o Sostenedor",
  "Factura electrónica SII",
  "Acceso completo para tu equipo de gestión y UTP",
  "Asistencia directa del equipo de ProfeKit",
  "Acompañamiento inicial para comenzar",
];

const formatClp = (amount: number) => `$${amount.toLocaleString("es-CL")}`;

function FeatureList({ title, features }: { title: string; features: string[] }) {
  return (
    <div className="mt-6 border-t border-border pt-5">
      <p className="mb-3 text-[13px] font-semibold text-foreground">{title}</p>
      <ul className="grid gap-3">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5 text-sm leading-snug text-muted-foreground">
            <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {feature}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Planes con el mismo formato de la landing principal de ProfeKit: tarjetas de precio y selector de duración, que va dentro de Individual porque solo cambia ese precio. */
export function PricingPlans({
  onQuote,
  onMeeting,
  onTeacherQuestion,
}: {
  onQuote: () => void;
  onMeeting: () => void;
  onTeacherQuestion: () => void;
}) {
  const [months, setMonths] = useState(1);
  const selected = INDIVIDUAL_PLANS.find((plan) => plan.months === months) ?? INDIVIDUAL_PLANS[0];
  const savings = MONTHLY_AMOUNT * selected.months - selected.amount;

  return (
    <div className="mt-12">
      <div className="mx-auto grid max-w-lg grid-cols-1 gap-7 lg:max-w-5xl lg:grid-cols-2 lg:gap-4">
        <article className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
          <h3 className="flex items-center gap-2 text-xl font-semibold text-foreground">
            <GraduationCap className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            Individual
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground lg:min-h-12">
            Para profesores, jefes de UTP y coordinadores que lo contratan por su cuenta
          </p>
          <div
            role="radiogroup"
            aria-label="Duración de la licencia individual"
            className="mt-5 grid grid-cols-4 gap-1 rounded-xl bg-muted p-1"
          >
            {INDIVIDUAL_PLANS.map((plan) => {
              const active = plan.months === selected.months;
              const discountPct = Math.round((1 - plan.amount / (MONTHLY_AMOUNT * plan.months)) * 100);
              return (
                <button
                  key={plan.months}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setMonths(plan.months)}
                  className={cn(
                    "flex min-h-12 min-w-0 cursor-pointer flex-col items-center justify-center rounded-lg px-1 py-1.5 text-[13px] font-semibold leading-tight transition-colors sm:text-sm",
                    active ? "bg-blue-700 text-white" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {plan.label}
                  {discountPct > 0 && (
                    <span className={cn("mt-0.5 text-xs font-medium tabular-nums", active ? "text-white" : "text-blue-700 dark:text-blue-300")}>
                      -{discountPct}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="mb-5 mt-4 lg:min-h-32" aria-live="polite">
            <p className="flex flex-wrap items-baseline gap-x-1.5 text-[40px] font-semibold leading-tight tracking-tight tabular-nums text-foreground">
              {formatClp(selected.amount)}
              <span className="text-[15px] font-medium tracking-normal text-muted-foreground">{selected.period}</span>
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {savings > 0 &&
                `Equivale a ~${formatClp(Math.round(selected.amount / selected.months))} al mes. Ahorras ${formatClp(savings)} frente al plan mensual. `}
              Se renueva {selected.renewal} con Mercado Pago. Cancela cuando quieras.
            </p>
          </div>
          <Button asChild size="lg" variant="outline" className="h-12 w-full rounded-xl text-[15px] font-semibold">
            <a href={SUBSCRIBE_URL}>
              Contratar licencia individual
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </Button>
          <Button type="button" variant="ghost" className="mt-2 w-full cursor-pointer" onClick={onTeacherQuestion}>
            Hacer una consulta
          </Button>
          <FeatureList title="Incluye" features={INDIVIDUAL_FEATURES} />
          <p className="mt-5 flex items-start gap-2.5 text-sm font-medium leading-snug text-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            No incluye asistencia ni factura electrónica. Si las necesitas, solicita el plan Institucional.
          </p>
        </article>

        <article className="relative flex min-w-0 flex-col rounded-2xl border-2 border-primary bg-card p-[23px] shadow-sm sm:p-[27px]">
          <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-blue-700 px-3 py-1 text-xs font-semibold text-white">
            Para establecimientos
          </span>
          <h3 className="flex items-center gap-2 text-xl font-semibold text-foreground">
            <Building2 className="h-5 w-5 text-primary" aria-hidden="true" />
            Institucional
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground lg:min-h-12">
            Para colegios, liceos y sostenedores, con asistencia y factura electrónica
          </p>
          {/* Mismo alto que el selector de Individual: mantiene alineados precios y botones. */}
          <p className="mt-5 flex min-h-14 items-center justify-center rounded-xl bg-muted px-3 text-center text-[13px] font-semibold text-foreground sm:text-sm">
            Licencia para tu establecimiento
          </p>
          <div className="mb-5 mt-4 lg:min-h-32">
            <p className="flex flex-wrap items-baseline gap-x-1.5 text-[40px] font-semibold leading-tight tracking-tight tabular-nums text-foreground">
              <span className="text-[15px] font-medium tracking-normal text-muted-foreground">Desde</span>
              {formatClp(INSTITUTIONAL_FROM_AMOUNT)}
              <span className="text-[15px] font-medium tracking-normal text-muted-foreground">+ IVA</span>
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              El valor final depende del tamaño y las necesidades de tu establecimiento.
            </p>
          </div>
          <Button type="button" size="lg" className="h-12 w-full cursor-pointer rounded-xl bg-blue-700 text-[15px] font-semibold hover:bg-blue-800" onClick={onQuote}>
            Solicitar cotización
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button type="button" variant="ghost" className="mt-2 w-full cursor-pointer" onClick={onMeeting}>
            <CalendarClock className="h-4 w-4 text-primary" aria-hidden="true" />
            Concertar reunión
          </Button>
          <FeatureList title="Incluye" features={INSTITUTIONAL_FEATURES} />
        </article>
      </div>
    </div>
  );
}
