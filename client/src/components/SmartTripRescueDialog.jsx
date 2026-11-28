import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  Loader2,
  ShieldAlert,
  X,
  Zap,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  ACCESSIBILITY_KEYS,
  ACCESSIBILITY_META,
  BUDGET_TIERS,
  TRANSPORT_MODES,
} from "@/lib/constants";
import { cn } from "@/lib/utils";

const QUICK_SCENARIOS = [
  {
    id: "wheelchair-urgent",
    label: "Suddenly need step-free wheelchair & restroom access",
    reason:
      "Mobility change: now require confirmed step-free wheelchair entry and accessible restrooms.",
    patch: {
      preferredTransport: "accessible_van",
      requiredAccessibility: ["stepFreeAccess", "wheelchairRestroom"],
    },
  },
  {
    id: "budget-drop",
    label: "Reduce budget to Economy & shorter trip",
    reason: "Reduced travel budget and shorter schedule needed.",
    patch: {
      budgetTier: "budget",
      days: 2,
    },
  },
  {
    id: "sensory-quiet",
    label: "Prioritize low-crowd sensory-quiet & paved paths",
    reason:
      "Fatigue / sensory overload: need quieter low-crowd zones and paved low-gradient paths.",
    patch: {
      requiredAccessibility: ["sensoryQuietZones", "pavedLowGradientPaths"],
    },
  },
];

export function SmartTripRescueDialog({
  open,
  onClose,
  itinerary,
  isSaved,
  onEnsureSaved,
  onRescueSuccess,
}) {
  const snapshot = itinerary?.profileSnapshot || {};

  const [reason, setReason] = useState("");
  const [days, setDays] = useState(snapshot.days || 2);
  const [budgetTier, setBudgetTier] = useState(snapshot.budgetTier || "moderate");
  const [preferredTransport, setPreferredTransport] = useState(
    snapshot.preferredTransport || "accessible_van"
  );
  const [requiredAccessibility, setRequiredAccessibility] = useState(
    snapshot.requiredAccessibility || []
  );
  const [preferredRegion, setPreferredRegion] = useState(
    snapshot.preferredRegion || ""
  );
  const [preferFallback, setPreferFallback] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Sync dialog form whenever opened with latest itinerary snapshot
  useEffect(() => {
    if (!open || !itinerary) return;
    const snap = itinerary.profileSnapshot || {};
    setDays(snap.days || 2);
    setBudgetTier(snap.budgetTier || "moderate");
    setPreferredTransport(snap.preferredTransport || "accessible_van");
    setRequiredAccessibility(snap.requiredAccessibility || []);
    setPreferredRegion(snap.preferredRegion || "");
    setReason("");
    setError(null);
  }, [open, itinerary]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || !itinerary) return null;

  const toggleAccessibility = (key) => {
    setRequiredAccessibility((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const applyPreset = (preset) => {
    setReason(preset.reason);
    if (preset.patch.budgetTier) setBudgetTier(preset.patch.budgetTier);
    if (preset.patch.days) setDays(preset.patch.days);
    if (preset.patch.preferredTransport) {
      setPreferredTransport(preset.patch.preferredTransport);
    }
    if (preset.patch.requiredAccessibility) {
      setRequiredAccessibility((prev) =>
        Array.from(new Set([...prev, ...preset.patch.requiredAccessibility]))
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (reason.trim().length < 3) {
      setError("Please describe why your trip needs rescuing (at least 3 characters).");
      return;
    }

    setSubmitting(true);
    try {
      let targetId = itinerary.id;
      if (!isSaved && onEnsureSaved) {
        const savedItin = await onEnsureSaved();
        if (savedItin?.id) targetId = savedItin.id;
      }

      const payload = {
        reason: reason.trim(),
        preferFallback,
        updatedProfile: {
          days,
          budgetTier,
          interests: snapshot.interests || [],
          preferredTransport,
          requiredAccessibility,
          ...(preferredRegion ? { preferredRegion } : {}),
        },
      };

      const res = await api.rescueItinerary(targetId, payload);
      onRescueSuccess?.(res);
      onClose();
    } catch (err) {
      setError(
        err.message ||
          "Smart Trip Rescue could not find compatible stops for these exact constraints. Try relaxing one constraint."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-rescue-dialog-title"
    >
      {/* Level 3 scrim */}
      <div
        className="fixed inset-0 bg-[#163C3A]/45 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <aside className="relative z-10 w-full max-w-xl bg-surface-container-lowest h-full shadow-editorial-lg border-l border-terracotta/30 flex flex-col">
        {/* Top Ribbon */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#FAF0EB] via-ivory to-surface-container-lowest border-b border-terracotta/20 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-terracotta text-white flex items-center justify-center shrink-0 shadow-sm">
              <Zap className="w-5 h-5" strokeWidth={2} />
            </div>
            <div>
              <span className="text-label-caps uppercase text-terracotta tracking-wider">
                Live Itinerary Re-Routing
              </span>
              <h2
                id="smart-rescue-dialog-title"
                className="font-serif text-headline-sm text-primary"
              >
                Smart Trip Rescue
              </h2>
              <p className="text-body-sm text-on-surface-variant mt-0.5">
                Adjust mobility, budget, duration, or transport to re-evaluate stops with a transparent What Changed &amp; Why comparison.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Smart Trip Rescue"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Rescue Form */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 space-y-6"
          noValidate
        >
          {/* Quick Scenario Presets */}
          <div className="space-y-2">
            <span className="text-label-caps uppercase text-outline block">
              Quick Rescue Scenarios
            </span>
            <div className="flex flex-wrap gap-2">
              {QUICK_SCENARIOS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-3 py-2 rounded-lg bg-ivory border border-terracotta/25 text-label-md text-primary hover:bg-[#FAF0EB] transition-colors text-left"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Reason Input */}
          <div>
            <label
              htmlFor="rescue-reason"
              className="text-label-caps uppercase text-primary block mb-1.5"
            >
              What Changed? (Required)
            </label>
            <textarea
              id="rescue-reason"
              rows={2}
              required
              maxLength={400}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Suddenly need step-free wheelchair access and reduced budget..."
              className="w-full p-3.5 rounded-lg bg-ivory border border-primary/20 text-body-sm text-primary placeholder:text-outline focus:border-lagoon focus:ring-2 focus:ring-lagoon/20 focus:outline-none"
            />
          </div>

          {/* Duration */}
          <div>
            <span className="text-label-caps uppercase text-primary block mb-2">
              Revised Duration (Days)
            </span>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={cn(
                    "h-10 px-4 rounded-full text-label-md tabular-nums transition-colors",
                    days === d
                      ? "bg-primary-container text-on-primary"
                      : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                  )}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>

          {/* Budget Tier */}
          <div>
            <span className="text-label-caps uppercase text-primary block mb-2">
              Revised Budget Tier
            </span>
            <div className="grid grid-cols-3 gap-2">
              {BUDGET_TIERS.map((tier) => (
                <button
                  key={tier.value}
                  type="button"
                  onClick={() => setBudgetTier(tier.value)}
                  className={cn(
                    "py-2.5 px-3 rounded-lg text-label-md border transition-colors",
                    budgetTier === tier.value
                      ? "bg-primary text-on-primary border-primary"
                      : "bg-ivory text-on-surface border-primary/15 hover:bg-surface-container"
                  )}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          </div>

          {/* Transport Mode */}
          <div>
            <span className="text-label-caps uppercase text-primary block mb-2">
              Revised Transport Mode
            </span>
            <div className="grid grid-cols-2 gap-2">
              {TRANSPORT_MODES.map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => setPreferredTransport(mode.value)}
                  className={cn(
                    "py-2.5 px-3 rounded-lg text-label-md border transition-colors text-left flex items-center justify-between",
                    preferredTransport === mode.value
                      ? "bg-primary-container text-on-primary border-primary-container"
                      : "bg-ivory text-on-surface border-primary/15 hover:bg-surface-container"
                  )}
                >
                  <span>{mode.label}</span>
                  {preferredTransport === mode.value && (
                    <Check className="w-4 h-4 text-secondary-fixed" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Critical Mobility & Accessibility Requirements */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <ShieldAlert className="w-4 h-4 text-secondary" />
              <span className="text-label-caps uppercase text-primary">
                Updated Mobility &amp; Accessibility Requirements
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ACCESSIBILITY_KEYS.map((key) => {
                const meta = ACCESSIBILITY_META[key];
                const checked = requiredAccessibility.includes(key);
                return (
                  <label
                    key={key}
                    className={cn(
                      "flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer text-body-sm transition-colors",
                      checked
                        ? "bg-surface-container border-primary-container/40"
                        : "bg-ivory/70 border-primary/10 hover:bg-surface-container-low"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAccessibility(key)}
                      className="mt-0.5 w-4 h-4 rounded accent-primary shrink-0"
                    />
                    <span className="text-on-surface leading-snug">
                      {meta.shortLabel}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Region */}
          <div>
            <label
              htmlFor="rescue-region"
              className="text-label-caps uppercase text-primary block mb-1.5"
            >
              Region Focus (Optional)
            </label>
            <select
              id="rescue-region"
              value={preferredRegion}
              onChange={(e) => setPreferredRegion(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg bg-ivory border border-primary/20 text-body-sm text-primary focus:border-lagoon focus:ring-2 focus:ring-lagoon/20 focus:outline-none"
            >
              <option value="">All Sri Lanka Regions</option>
              <option value="Eastern Province">Eastern Province</option>
              <option value="North Central Province">
                North Central Province
              </option>
              <option value="Uva Province">Uva Province</option>
              <option value="Eastern-Uva Border">Eastern-Uva Border</option>
            </select>
          </div>

          <label className="flex items-center gap-2.5 text-body-sm text-on-surface-variant cursor-pointer">
            <input
              type="checkbox"
              checked={preferFallback}
              onChange={(e) => setPreferFallback(e.target.checked)}
              className="w-4 h-4 rounded accent-primary"
            />
            <span>Use instant deterministic re-routing</span>
          </label>

          {error && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-error-container/50 border border-error/25 text-on-error-container text-body-sm flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Footer Submit Actions */}
          <div className="pt-4 border-t border-primary/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-12 px-5 rounded-lg bg-ivory border border-primary/15 text-primary text-label-lg hover:bg-surface-container transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-12 px-6 rounded-lg bg-terracotta text-white text-label-lg hover:bg-terracotta-dark disabled:opacity-60 transition-colors inline-flex items-center gap-2 shadow-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Re-Evaluating Route...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Apply Smart Trip Rescue</span>
                </>
              )}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
