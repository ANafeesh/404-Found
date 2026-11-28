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
 * FacilityStatusBadge: Always uses icon + text + color (never color alone).
 * Strictly honors "confirmed" | "unavailable" | "unknown".
 */
export function FacilityStatusBadge({ status = "unknown", compact = false, className }) {
  if (status === "confirmed") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full bg-verified-tint text-verified border border-verified/20 font-semibold",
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
          "inline-flex items-center gap-1.5 rounded-full bg-error-container/70 text-on-error-container border border-error/25 font-semibold",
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
        "inline-flex items-center gap-1.5 rounded-full bg-caution-tint text-caution border border-caution/25 font-semibold",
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
 * DataProvenanceBadge: Clearly distinguishes simulated demo records from partially verified / official references.
 */
export function DataProvenanceBadge({ status, isDemoData, className }) {
  const isDemo = isDemoData === true || status === "simulated_demo";
  if (isDemo) {
    return (
      <span
        title="Simulated demonstration record — verify real-world conditions before travelling"
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-unverified-tint text-unverified border border-unverified/25",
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
          "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-verified-tint text-verified border border-verified/20",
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
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider bg-caution-tint text-caution border border-caution/20",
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
          "inline-flex items-center gap-1.5 rounded-full bg-surface-container-lowest/95 backdrop-blur-md px-3 py-1.5 shadow-sm border border-verified/20 text-primary",
          className
        )}
      >
        <ShieldCheck className="w-4 h-4 text-verified shrink-0" strokeWidth={2} aria-hidden="true" />
        <span className="text-label-caps uppercase tracking-wider tabular-nums">
          {typeof score === "number" ? `${score}% Recommended` : "Recommended Match"}
        </span>
      </span>
    );
  }

  if (category === "needs_verification") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full bg-surface-container-lowest/95 backdrop-blur-md px-3 py-1.5 shadow-sm border border-caution/30 text-primary",
          className
        )}
      >
        <HelpCircle className="w-4 h-4 text-caution shrink-0" strokeWidth={2} aria-hidden="true" />
        <span className="text-label-caps uppercase tracking-wider tabular-nums">
          {typeof score === "number" ? `${score}% Needs Verification` : "Needs Verification"}
        </span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-surface-container-lowest/95 backdrop-blur-md px-3 py-1.5 shadow-sm border border-error/30 text-on-error-container",
        className
      )}
    >
      <Ban className="w-4 h-4 text-error shrink-0" strokeWidth={2} aria-hidden="true" />
      <span className="text-label-caps uppercase tracking-wider tabular-nums">
        Incompatible{typeof score === "number" ? ` • ${score}%` : ""}
      </span>
    </span>
  );
}

export function PlannerModeBadge({ mode, className }) {
  if (mode === "ai") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label-caps uppercase tracking-wider bg-secondary-container/60 text-on-secondary-container border border-secondary/20",
          className
        )}
      >
        <Sparkles className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>AI-Generated (Gemini)</span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label-caps uppercase tracking-wider bg-caution-tint text-caution border border-caution/30",
        className
      )}
    >
      <Cpu className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>Rule-Based Deterministic Plan</span>
    </span>
  );
}
