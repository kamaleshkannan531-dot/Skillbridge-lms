import React from "react";
import { cn } from "@/lib/utils";

export function BrandLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-navy via-brand-blue to-brand-emerald text-white shadow-sm">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M3 16C5.5 11.5 9 9.5 12 9.5C15 9.5 18.5 11.5 21 16"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M6 17.5H18"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="12" cy="5.5" r="2" fill="currentColor" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className="block font-heading text-base font-bold tracking-tight text-foreground">
            SkillBridge <span className="text-secondary">LMS</span>
          </span>
          <span className="block text-[11px] text-muted-foreground">
            Building Skills. Shaping Futures.
          </span>
        </div>
      )}
    </div>
  );
}
