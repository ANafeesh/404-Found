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
 * FacilityStatusBadge: Pairs icon + plain text + accessible contrast.
 * Uses simple consumer terms: Available | Not Available | Not Yet Confirmed.
 */
export function FacilityStatusBadge({ status = "unknown", compact = false, className }) {
  if (status === "confirmed") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md bg-[#ECFDF5] text-[#047857] border border-[#10B981]/30 font-semibold",
          compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-label-md",
          className
        )}
      >
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>Available</span>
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
        <span>Not Available</span>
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
      <span>{compact ? "Not Confirmed" : "Not Yet Confirmed"}</span>
    </span>
  );
}

/**
 * DataProvenanceBadge: Distinguishes sample demo records from verified reference sources.
 */
export function DataProvenanceBadge({ status, isDemoData, className }) {
  const isDemo = isDemoData === true || status === "simulated_demo";
  if (isDemo) {
    return (
      <span
        title="Sample demonstration note — please verify locally before travelling"
        className={cn(
          "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold bg-[#EEF2F1] text-[#3B4A48] border border-[#5A6A68]/25",
          className
        )}
      >
        <FlaskConical className="w-3 h-3 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>Sample Note</span>
      </span>
    );
  }

  if (status === "verified_reference" || status === "official_reference") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold bg-[#ECFDF5] text-[#047857] border border-[#10B981]/30",
          className
        )}
      >
        <CheckCircle2 className="w-3 h-3 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>Verified Source</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold bg-[#FDF5EB] text-[#7A4406] border border-[#B86B14]/25",
        className
      )}
    >
      <AlertTriangle className="w-3 h-3 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>Check Details</span>
    </span>
  );
}

export function MatchCategoryBadge({ category, score, className }) {
  if (category === "compatible") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md bg-surface-container-lowest/95 backdrop-blur-sm px-2.5 py-1 shadow-sm border border-[#10B981]/30 text-[#047857]",
          className
        )}
      >
        <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span className="text-label-caps uppercase tracking-wider tabular-nums font-semibold">
          {typeof score === "number" ? `${score}% · Recommended` : "Recommended"}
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
        <span className="text-label-caps uppercase tracking-wider tabular-nums font-semibold">
          {typeof score === "number" ? `${score}% · Check First` : "Check Before Visiting"}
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
      <span className="text-label-caps uppercase tracking-wider tabular-nums font-semibold">
        May Not Suit Your Needs{typeof score === "number" ? ` · ${score}%` : ""}
      </span>
    </span>
  );
}

export function PlannerModeBadge({ mode, modelUsed, className }) {
  if (mode === "ai") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-label-caps uppercase tracking-wider bg-[#E3F5F2] text-[#0B534F] border border-secondary/25 font-semibold",
          className
        )}
      >
        <Sparkles className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>Suggested Trip Plan</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-label-caps uppercase tracking-wider bg-[#FDF5EB] text-[#7A4406] border border-[#B86B14]/30 font-semibold",
        className
      )}
    >
      <Cpu className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>Standard Trip Plan</span>
    </span>
  );
}
