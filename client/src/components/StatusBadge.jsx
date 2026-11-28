import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Cpu,
  FlaskConical,
  HelpCircle,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * FacilityStatusBadge: Always pairs icon + explicit text + WCAG AA contrast color (never color alone).
 * Strictly honors "confirmed" | "unavailable" | "unknown".
 */
export function FacilityStatusBadge({ status = "unknown", compact = false, className }) {
  if (status === "confirmed") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md bg-[#E8F4EE] text-[#14533B] border border-[#1F6F50]/25 font-semibold",
          compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-label-md",
          className
        )}
      >
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>Confirmed</span>
      </span>
    );
  }

  if (status === "unavailable") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md bg-[#FDECE9] text-[#8C1818] border border-error/25 font-semibold",
          compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-label-md",
          className
        )}
      >
        <XCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>Unavailable</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md bg-[#FDF5EB] text-[#7A4406] border border-[#B86B14]/30 font-semibold",
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-label-md",
        className
      )}
    >
      <HelpCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{compact ? "Unknown" : "Unknown — Verify Locally"}</span>
    </span>
  );
}

/**
 * DataProvenanceBadge: Distinguishes simulated demo records from partially verified / official references
 * using high-contrast text + icon.
 */
export function DataProvenanceBadge({ status, isDemoData, className }) {
  const isDemo = isDemoData === true || status === "simulated_demo";
  if (isDemo) {
    return (
      <span
        title="Simulated demonstration record — verify real-world conditions before travelling"
        className={cn(
          "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider bg-[#EEF2F1] text-[#3B4A48] border border-[#5A6A68]/25",
          className
        )}
      >
        <FlaskConical className="w-3 h-3 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>Demo Scenario</span>
      </span>
    );
  }

  if (status === "verified_reference" || status === "official_reference") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider bg-[#E8F4EE] text-[#14533B] border border-[#1F6F50]/25",
          className
        )}
      >
        <CheckCircle2 className="w-3 h-3 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>Official Reference</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider bg-[#FDF5EB] text-[#7A4406] border border-[#B86B14]/25",
        className
      )}
    >
      <AlertTriangle className="w-3 h-3 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>Partially Verified</span>
    </span>
  );
}

export function MatchCategoryBadge({ category, score, className }) {
  if (category === "compatible") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md bg-surface-container-lowest/95 backdrop-blur-sm px-2.5 py-1 shadow-sm border border-[#1F6F50]/30 text-[#14533B]",
          className
        )}
      >
        <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span className="text-label-caps uppercase tracking-wider tabular-nums">
          {typeof score === "number" ? `${score}/100 · Recommended` : "Recommended"}
        </span>
      </span>
    );
  }

  if (category === "needs_verification") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md bg-surface-container-lowest/95 backdrop-blur-sm px-2.5 py-1 shadow-sm border border-[#B86B14]/35 text-[#7A4406]",
          className
        )}
      >
        <HelpCircle className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span className="text-label-caps uppercase tracking-wider tabular-nums">
          {typeof score === "number" ? `${score}/100 · Verify Locally` : "Needs Verification"}
        </span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md bg-surface-container-lowest/95 backdrop-blur-sm px-2.5 py-1 shadow-sm border border-error/35 text-[#8C1818]",
        className
      )}
    >
      <Ban className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span className="text-label-caps uppercase tracking-wider tabular-nums">
        Incompatible{typeof score === "number" ? ` · ${score}/100` : ""}
      </span>
    </span>
  );
}

export function PlannerModeBadge({ mode, modelUsed, className }) {
  if (mode === "ai") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-label-caps uppercase tracking-wider bg-[#E3F5F2] text-[#0B534F] border border-secondary/25",
          className
        )}
      >
        <Sparkles className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>Gemini AI{modelUsed ? ` · ${modelUsed}` : ""}</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-label-caps uppercase tracking-wider bg-[#FDF5EB] text-[#7A4406] border border-[#B86B14]/30",
        className
      )}
    >
      <Cpu className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>Rule-Based Fallback</span>
    </span>
  );
}
