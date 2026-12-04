"use client";

import React, { useId, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  Lightbulb,
  ListChecks,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { STEP_GUIDES } from "./stepGuides";
import type { StepId } from "./types";

interface StepGuideCardProps {
  stepId: StepId;
  className?: string;
}

export function StepGuideCard({ stepId, className }: StepGuideCardProps) {
  const [open, setOpen] = useState(false);
  const triggerId = useId();
  const panelId = useId();
  const guide = STEP_GUIDES[stepId];

  return (
    <div className={cn("shrink-0 border-b bg-muted/20 px-6 py-2", className)}>
      <div className="rounded-lg border border-primary/20 bg-card/90">
        <button
          id={triggerId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((prev) => !prev)}
          className={cn(
            "flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            open ? "rounded-t-lg" : "rounded-lg"
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <BookOpen className="h-3.5 w-3.5" />
            </span>
            <span className="shrink-0 text-xs font-semibold text-foreground">
              Guía del paso
            </span>
            <span
              aria-hidden="true"
              className="hidden shrink-0 text-muted-foreground/50 sm:inline"
            >
              ·
            </span>
            <span className="hidden truncate text-xs text-muted-foreground sm:inline">
              {guide.summary}
            </span>
          </div>

          <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground">
            <span>{open ? "Ocultar" : "Ver guía"}</span>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 transition-transform duration-200",
                open && "rotate-180"
              )}
            />
          </span>
        </button>

        <div
          id={panelId}
          role="region"
          aria-labelledby={triggerId}
          aria-hidden={!open}
          className={cn(
            "grid transition-[grid-template-rows] duration-200 ease-out",
            open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          )}
        >
          <div className="overflow-hidden">
            <div className="space-y-3 border-t px-4 py-3">
              <p className="text-xs text-muted-foreground sm:hidden">
                {guide.summary}
              </p>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <h2 className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <ListChecks className="h-3.5 w-3.5 text-primary" />
                    ¿Qué debes hacer aquí?
                  </h2>
                  <ul className="space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground list-disc marker:text-primary/70">
                    {guide.whatToDo.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <h2 className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <AlertCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    Consideraciones importantes
                  </h2>
                  <ul className="space-y-1.5 pl-4 text-xs leading-relaxed text-muted-foreground list-disc marker:text-amber-500/80">
                    {guide.considerations.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {guide.tip && (
                <div className="flex items-start gap-2 rounded-md bg-muted/50 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                  <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>{guide.tip}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
