import { useEffect, useState } from "react";
import { AlertTriangle, Check, Loader2, X, Zap } from "lucide-react";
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
    label: "Need step-free entry & accessible restroom",
    reason:
      "Mobility change: now require confirmed step-free wheelchair entry and accessible restrooms.",
    patch: {
      preferredTransport: "accessible_van",
      requiredAccessibility: ["stepFreeAccess", "wheelchairRestroom"],
    },
  },
  {
    id: "budget-drop",
    label: "Switch to Economy budget & 2-day schedule",
    reason: "Reduced travel budget and shorter schedule needed.",
    patch: {
      budgetTier: "budget",
      days: 2,
    },
  },
  {
    id: "sensory-quiet",
    label: "Require sensory-quiet zones & paved paths",
    reason:
      "Fatigue / sensory sensitivity: need quieter low-crowd zones and paved low-gradient paths.",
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
      setError("Please enter a brief reason for adapting your itinerary (at least 3 characters).");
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
          "No destinations meet every updated constraint simultaneously. Try relaxing one requirement."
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
      <div
        className="fixed inset-0 bg-[#163C3A]/45 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <aside className="relative z-10 w-full max-w-xl bg-surface-container-lowest h-full shadow-editorial-lg border-l border-primary/15 flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 bg-[#FAF3EE] border-b border-primary/10 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="text-label-caps uppercase text-[#9E4E2E] tracking-widest inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              Adaptive Re-Routing
            </span>
            <h2
              id="smart-rescue-dialog-title"
              className="font-serif text-headline-sm text-primary"
            >
              Smart Trip Rescue
            </h2>
            <p className="text-body-sm text-on-surface-variant">
              Update your constraints below. CompassMatch will re-screen every stop and generate a side-by-side What Changed &amp; Why ledger.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Smart Trip Rescue dialog"
            className="w-11 h-11 rounded-md flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 space-y-6"
          noValidate
        >
          {/* Quick Scenarios */}
          <div className="space-y-2">
            <span className="text-label-caps uppercase text-on-surface-variant block">
              Common On-Trip Changes
            </span>
            <div className="flex flex-wrap gap-2">
              {QUICK_SCENARIOS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-3 py-2 rounded-md bg-ivory border border-primary/15 text-label-md text-primary hover:border-terracotta/50 hover:bg-[#FAF3EE] transition-colors text-left"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Reason */}
          <div>
            <label
              htmlFor="rescue-reason"
              className="text-label-caps uppercase text-primary block mb-1.5"
            >
              Why are you adapting this trip? (Required)
            </label>
            <textarea
              id="rescue-reason"
              rows={2}
              required
              maxLength={400}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Companion now requires step-free entry and accessible restrooms…"
              className="w-full p-3 rounded-md bg-ivory border border-primary/20 text-body-sm text-primary placeholder:text-outline focus:border-lagoon"
            />
          </div>

          {/* Duration */}
          <fieldset>
            <legend className="text-label-caps uppercase text-primary block mb-2">
              Revised Duration (Days)
            </legend>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  aria-pressed={days === d}
                  className={cn(
                    "h-10 min-w-[46px] px-3.5 rounded-md text-label-md tabular-nums border transition-colors",
                    days === d
                      ? "bg-primary-container text-on-primary border-primary-container"
                      : "bg-ivory text-on-surface border-primary/15 hover:bg-surface-container"
                  )}
                >
                  {d}d
                </button>
              ))}
            </div>
          </fieldset>

          {/* Budget */}
          <fieldset>
            <legend className="text-label-caps uppercase text-primary block mb-2">
              Revised Budget Tier
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {BUDGET_TIERS.map((tier) => (
                <button
                  key={tier.value}
                  type="button"
                  onClick={() => setBudgetTier(tier.value)}
                  aria-pressed={budgetTier === tier.value}
                  className={cn(
                    "py-2.5 px-3 rounded-md text-label-md border transition-colors",
                    budgetTier === tier.value
                      ? "bg-primary text-on-primary border-primary"
                      : "bg-ivory text-on-surface border-primary/15 hover:bg-surface-container"
                  )}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Transport */}
          <fieldset>
            <legend className="text-label-caps uppercase text-primary block mb-2">
              Revised Transport Mode
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {TRANSPORT_MODES.map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => setPreferredTransport(mode.value)}
                  aria-pressed={preferredTransport === mode.value}
                  className={cn(
                    "py-2.5 px-3 rounded-md text-label-md border transition-colors text-left flex items-center justify-between",
                    preferredTransport === mode.value
                      ? "bg-primary-container text-on-primary border-primary-container"
                      : "bg-ivory text-on-surface border-primary/15 hover:bg-surface-container"
                  )}
                >
                  <span>{mode.label}</span>
                  {preferredTransport === mode.value && (
                    <Check className="w-4 h-4 text-secondary-fixed" aria-hidden="true" />
                  )}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Accessibility Requirements */}
          <fieldset>
            <legend className="text-label-caps uppercase text-primary block mb-2">
              Required Accessibility Gates
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {ACCESSIBILITY_KEYS.map((key) => {
                const meta = ACCESSIBILITY_META[key];
                const checked = requiredAccessibility.includes(key);
                return (
                  <label
                    key={key}
                    className={cn(
                      "flex items-start gap-2.5 p-3 rounded-md border cursor-pointer text-body-sm transition-colors",
                      checked
                        ? "bg-surface-container border-primary-container/40"
                        : "bg-ivory/70 border-primary/12 hover:bg-surface-container-low"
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
          </fieldset>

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
              className="w-full h-11 px-3.5 rounded-md bg-ivory border border-primary/20 text-body-sm text-primary focus:border-lagoon"
            >
              <option value="">All Sri Lanka Regions</option>
              <option value="Eastern Province">Eastern Province</option>
              <option value="North Central Province">North Central Province</option>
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
            <span>Force rule-based deterministic re-routing</span>
          </label>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-md bg-[#FDECE9] border border-error/25 text-[#8C1818] text-body-sm flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-4 border-t border-primary/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-5 rounded-md bg-ivory border border-primary/15 text-primary text-label-lg hover:bg-surface-container transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-11 px-6 rounded-md bg-terracotta text-white text-label-lg hover:bg-terracotta-dark disabled:opacity-60 transition-colors inline-flex items-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Re-Routing…</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" aria-hidden="true" />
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
