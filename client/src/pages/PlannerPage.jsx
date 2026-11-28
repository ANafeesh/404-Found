import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Circle,
  Compass,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { useTrips } from "@/context/TripsContext";
import {
  ACCESSIBILITY_KEYS,
  ACCESSIBILITY_META,
  BUDGET_TIERS,
  INTEREST_OPTIONS,
  REGION_CARDS,
  TRANSPORT_MODES,
} from "@/lib/constants";
import { cn, formatShortDate } from "@/lib/utils";

const DAY_OPTIONS = [1, 2, 3, 4, 5, 6, 7];

export function PlannerPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    savedTrips,
    upsertSavedTrip,
    selectedDestinationIds,
    toggleSelectedDestination,
    clearSelectedDestinations,
    openDrawer,
    travellerProfile,
    updateTravellerProfile,
  } = useTrips();

  // Shared traveller preferences synchronized across Discovery, Planner, and Itinerary views
  const preferredRegion = travellerProfile.preferredRegion || "";
  const days = travellerProfile.days || 3;
  const requiredAccessibility = travellerProfile.requiredAccessibility || [];
  const interests = travellerProfile.interests || [];
  const preferredTransport = travellerProfile.preferredTransport || "accessible_van";
  const budgetTier = travellerProfile.budgetTier || "moderate";

  const setPreferredRegion = (val) => updateTravellerProfile({ preferredRegion: val });
  const setDays = (val) => updateTravellerProfile({ days: val });
  const setPreferredTransport = (val) =>
    updateTravellerProfile({ preferredTransport: val });
  const setBudgetTier = (val) => updateTravellerProfile({ budgetTier: val });

  const [customTitle, setCustomTitle] = useState("");
  const [saveOnGenerate, setSaveOnGenerate] = useState(true);
  const [preferFallback, setPreferFallback] = useState(false);

  // Live CompassMatch preview
  const [liveMatch, setLiveMatch] = useState(null);
  const [matchingLive, setMatchingLive] = useState(false);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState(null);
  const [submitError, setSubmitError] = useState(null);

  // Pre-include destination once if navigated from /destinations/:id?include=...
  useEffect(() => {
    const inc = searchParams.get("include");
    if (!inc) return;
    if (!selectedDestinationIds.includes(inc)) {
      toggleSelectedDestination(inc);
    }
    const next = new URLSearchParams(searchParams);
    next.delete("include");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, selectedDestinationIds, toggleSelectedDestination]);

  // Debounced live CompassMatch calculation for the right-hand "Live Match Vector" rail
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setMatchingLive(true);
      try {
        const res = await api.matchDestinations({
          days,
          budgetTier,
          interests,
          preferredTransport,
          requiredAccessibility,
          ...(preferredRegion ? { preferredRegion } : {}),
        });
        if (active) setLiveMatch(res);
      } catch {
        // Keep previous live preview silently
      } finally {
        if (active) setMatchingLive(false);
      }
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    days,
    budgetTier,
    interests,
    preferredTransport,
    requiredAccessibility,
    preferredRegion,
  ]);

  const toggleAccessibility = (key) => {
    updateTravellerProfile((prev) => {
      const list = prev.requiredAccessibility || [];
      return {
        ...prev,
        requiredAccessibility: list.includes(key)
          ? list.filter((k) => k !== key)
          : [...list, key],
      };
    });
  };

  const toggleInterest = (val) => {
    updateTravellerProfile((prev) => {
      const list = prev.interests || [];
      return {
        ...prev,
        interests: list.includes(val)
          ? list.filter((v) => v !== val)
          : [...list, val],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError(null);
    setSubmitError(null);

    if (days < 1 || days > 7) {
      setValidationError("Trip duration must be between 1 and 7 days.");
      return;
    }
    if (customTitle.trim().length > 120) {
      setValidationError("Custom trip title must be 120 characters or fewer.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        profile: {
          days,
          budgetTier,
          interests,
          preferredTransport,
          requiredAccessibility,
          ...(preferredRegion ? { preferredRegion } : {}),
        },
        ...(selectedDestinationIds.length > 0
          ? { selectedDestinationIds }
          : {}),
        ...(customTitle.trim() ? { title: customTitle.trim() } : {}),
        preferFallback,
        save: saveOnGenerate,
      };

      const res = await api.generateItinerary(payload);
      const generated = res.itinerary;

      if (res.saved && generated) {
        upsertSavedTrip(generated);
      }

      navigate(`/itineraries/${generated.id}`, {
        state: {
          itinerary: generated,
          saved: Boolean(res.saved),
          matchSummary: res.matchSummary,
        },
      });
    } catch (err) {
      if (err.status === 422) {
        setSubmitError(
          err.message ||
            "No destinations currently satisfy all of your selected strict accessibility requirements. Try unchecking one requirement (such as Tactile/Audio Guides) or expanding your region."
        );
      } else {
        setSubmitError(
          err.message || "Could not generate itinerary. Please verify the API server is running."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const compatibleList = liveMatch?.compatible || [];
  const topScore =
    compatibleList.length > 0
      ? Math.round(
          compatibleList.slice(0, 3).reduce((sum, item) => sum + item.score, 0) /
            Math.min(3, compatibleList.length)
        )
      : 0;

  return (
    <div className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin pb-20 pt-8">
      {/* Editorial Page Header (Stitch Screen 1) */}
      <header className="max-w-4xl mb-10">
        <div className="flex items-center gap-2 mb-3">
          <span className="px-3 py-0.5 rounded-full bg-primary-container text-on-primary text-label-caps uppercase tracking-wider">
            CompassMatch Engine
          </span>
          <span className="text-outline text-xs">/</span>
          <span className="text-label-caps text-secondary uppercase tracking-widest">
            Accessibility-First Trip Planner
          </span>
        </div>

        <h1 className="font-serif text-display-lg-mobile md:text-display-lg text-primary tracking-tight mb-3">
          Design Your Tailored Ceylon Journey
        </h1>
        <p className="text-subheading text-on-surface-variant max-w-3xl leading-relaxed">
          Configure your duration, budget, transport, interests, and critical accessibility requirements. CompassMatch enforces your accessibility rules before generating your day-by-day itinerary.
        </p>

        {/* Trust Indicator Strip */}
        <div className="mt-5 inline-flex flex-wrap items-center gap-x-6 gap-y-2 py-2.5 px-4 rounded-xl bg-surface-container-low border border-primary/8">
          <div className="flex items-center gap-1.5 text-secondary">
            <ShieldCheck className="w-4 h-4" strokeWidth={2} />
            <span className="text-label-md text-on-surface">
              Non-Overridable Access Gate
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-tertiary-container">
            <Sun className="w-4 h-4" strokeWidth={2} />
            <span className="text-label-md text-on-surface">
              Gemini AI + Deterministic Fallback
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-primary-container">
            <Users className="w-4 h-4" strokeWidth={2} />
            <span className="text-label-md text-on-surface">
              Smart Trip Rescue Ready
            </span>
          </div>
        </div>
      </header>

      {/* Main 12-Col Planner Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT 8 COLS: Structured Preference Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-8" noValidate>
          {/* Selected stops from Explorer (if any) */}
          {selectedDestinationIds.length > 0 && (
            <div className="bg-surface-container-lowest rounded-2xl p-5 border border-secondary/30 shadow-editorial-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-label-caps uppercase text-secondary tracking-wider">
                  Prioritized Destinations ({selectedDestinationIds.length})
                </span>
                <button
                  type="button"
                  onClick={clearSelectedDestinations}
                  className="text-label-md text-outline hover:text-error transition-colors"
                >
                  Clear Selection
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedDestinationIds.map((destId) => (
                  <span
                    key={destId}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary text-label-md"
                  >
                    <span>{destId.replace(/-/g, " ")}</span>
                    <button
                      type="button"
                      onClick={() => toggleSelectedDestination(destId)}
                      aria-label={`Remove ${destId}`}
                      className="hover:text-secondary-fixed"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 01: Destination Region & Flow */}
          <section className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-primary/10 shadow-editorial-sm">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
              <div>
                <span className="text-label-caps text-secondary uppercase tracking-widest">
                  Section 01
                </span>
                <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg text-primary mt-1">
                  Destination Region &amp; Flow
                </h2>
                <p className="text-body-sm text-on-surface-variant mt-1">
                  Focus on a specific province or explore an island-wide multi-region route.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPreferredRegion("")}
                className={cn(
                  "h-10 px-4 rounded-full text-label-md border transition-colors shrink-0",
                  preferredRegion === ""
                    ? "bg-primary-container text-on-primary border-primary-container"
                    : "bg-ivory text-on-surface-variant border-primary/15 hover:bg-surface-container"
                )}
              >
                {preferredRegion === ""
                  ? "✓ All Regions Active"
                  : "Include All Regions"}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {REGION_CARDS.map((reg) => {
                const selected = preferredRegion === reg.value;
                return (
                  <button
                    key={reg.value}
                    type="button"
                    onClick={() =>
                      setPreferredRegion(selected ? "" : reg.value)
                    }
                    aria-pressed={selected}
                    className={cn(
                      "group text-left relative flex flex-col rounded-xl overflow-hidden transition-all duration-200 border",
                      selected
                        ? "bg-primary text-on-primary border-primary shadow-editorial-md"
                        : "bg-surface-container-low text-on-surface border-primary/10 hover:border-lagoon/40"
                    )}
                  >
                    <div className="h-32 w-full relative overflow-hidden bg-surface-container-high">
                      <img
                        src={reg.image}
                        alt={reg.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded bg-tertiary-container text-on-tertiary text-[10px] font-bold uppercase tracking-wider">
                        {reg.badge}
                      </span>
                    </div>
                    <div className="p-4 flex flex-col flex-grow justify-between gap-3">
                      <div>
                        <h3
                          className={cn(
                            "font-serif text-headline-sm",
                            selected ? "text-on-primary" : "text-primary"
                          )}
                        >
                          {reg.title}
                        </h3>
                        <p
                          className={cn(
                            "text-body-sm mt-1",
                            selected
                              ? "text-on-primary/80"
                              : "text-on-surface-variant"
                          )}
                        >
                          {reg.subtitle}
                        </p>
                      </div>
                      <div
                        className={cn(
                          "pt-3 border-t flex items-center justify-between text-label-md",
                          selected
                            ? "border-on-primary/20 text-secondary-fixed"
                            : "border-outline-variant/40 text-secondary"
                        )}
                      >
                        <span>{reg.meta}</span>
                        {selected ? (
                          <CheckCircle2 className="w-5 h-5 text-secondary-fixed" />
                        ) : (
                          <Circle className="w-5 h-5 text-outline" />
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* SECTION 02: Travel Duration & Trip Title */}
          <section className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-primary/10 shadow-editorial-sm space-y-6">
            <div>
              <span className="text-label-caps text-secondary uppercase tracking-widest">
                Section 02
              </span>
              <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg text-primary mt-1">
                Travel Duration &amp; Trip Name
              </h2>
              <p className="text-body-sm text-on-surface-variant mt-1">
                Choose between 1 and 7 days, paced deliberately to avoid transit fatigue.
              </p>
            </div>

            <div>
              <span className="text-label-caps uppercase text-outline block mb-2.5">
                Duration (Days)
              </span>
              <div className="flex flex-wrap gap-2.5" role="group" aria-label="Trip duration in days">
                {DAY_OPTIONS.map((d) => {
                  const active = days === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDays(d)}
                      aria-pressed={active}
                      className={cn(
                        "h-12 min-w-[78px] px-5 rounded-full text-label-lg transition-all tabular-nums",
                        active
                          ? "bg-primary-container text-on-primary shadow-sm"
                          : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                      )}
                    >
                      {d} {d === 1 ? "Day" : "Days"}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-secondary-container/30 text-on-secondary-container flex items-start gap-3">
              <Sun className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
              <div className="text-body-sm">
                <strong className="text-primary">Seasonal Insight:</strong>{" "}
                April through September brings calm turquoise waters along the{" "}
                <strong>Eastern Coast (Pasikudah, Batticaloa, Trincomalee)</strong>, ideal for gentle shallow-bay visits.
              </div>
            </div>

            <div>
              <label
                htmlFor="custom-trip-title"
                className="text-label-caps uppercase text-primary block mb-2"
              >
                Custom Itinerary Title (Optional)
              </label>
              <input
                id="custom-trip-title"
                type="text"
                maxLength={120}
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g. Accessible East Coast & Heritage Escape"
                className="w-full h-12 px-4 rounded-lg bg-ivory border border-primary/20 text-body-md text-primary placeholder:text-outline focus:border-lagoon focus:ring-2 focus:ring-lagoon/20 focus:outline-none"
              />
            </div>
          </section>

          {/* SECTION 03: Mobility & Accessibility Realities */}
          <section className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-primary/10 shadow-editorial-sm">
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded bg-secondary/15 text-secondary text-label-caps tracking-widest uppercase">
                Crucial Audit Differentiator
              </span>
            </div>
            <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg text-primary mt-1 mb-2">
              Critical Accessibility Requirements
            </h2>
            <p className="text-body-sm text-on-surface-variant mb-6">
              Select every non-negotiable requirement. Destinations where a required feature is marked <strong>unavailable</strong> are strictly excluded from your itinerary; <strong>unknown</strong> features are separated for verification.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {ACCESSIBILITY_KEYS.map((key) => {
                const meta = ACCESSIBILITY_META[key];
                const checked = requiredAccessibility.includes(key);
                return (
                  <label
                    key={key}
                    className={cn(
                      "flex items-start gap-3 p-4 rounded-xl cursor-pointer select-none transition-all border",
                      checked
                        ? "bg-surface-container border-primary-container/40"
                        : "bg-surface-container-low border-transparent hover:bg-surface-container"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAccessibility(key)}
                      className="mt-0.5 w-5 h-5 rounded accent-primary shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-label-lg text-primary block">
                        {meta.label}
                      </span>
                      <span className="text-[12px] text-on-surface-variant block mt-0.5 leading-snug">
                        {meta.description}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          {/* SECTION 04: Cultural Passions & Interests */}
          <section className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-primary/10 shadow-editorial-sm">
            <span className="text-label-caps text-secondary uppercase tracking-widest">
              Section 04
            </span>
            <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg text-primary mt-1 mb-2">
              Travel Interests &amp; Themes
            </h2>
            <p className="text-body-sm text-on-surface-variant mb-5">
              Select the experiences that shape your journey. CompassMatch weights interest alignment alongside accessibility and logistics.
            </p>

            <div className="flex flex-wrap gap-2.5">
              {INTEREST_OPTIONS.map((opt) => {
                const active = interests.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleInterest(opt.value)}
                    aria-pressed={active}
                    className={cn(
                      "h-11 px-4 rounded-full text-label-lg inline-flex items-center gap-2 transition-all border",
                      active
                        ? "bg-primary-container text-on-primary border-primary-container shadow-sm"
                        : "bg-surface-container-low text-on-surface border-primary/10 hover:bg-surface-container"
                    )}
                  >
                    {active && <Check className="w-4 h-4 text-secondary-fixed" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* SECTION 05: Transportation Preference */}
          <section className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-primary/10 shadow-editorial-sm">
            <span className="text-label-caps text-secondary uppercase tracking-widest">
              Section 05
            </span>
            <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg text-primary mt-1 mb-2">
              Transportation Preference
            </h2>
            <p className="text-body-sm text-on-surface-variant mb-6">
              Select how you plan to navigate between destinations across Sri Lanka.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {TRANSPORT_MODES.map((mode) => {
                const active = preferredTransport === mode.value;
                return (
                  <button
                    key={mode.value}
                    type="button"
                    onClick={() => setPreferredTransport(mode.value)}
                    aria-pressed={active}
                    className={cn(
                      "text-left p-5 rounded-xl transition-all flex flex-col justify-between gap-3 border-2",
                      active
                        ? "bg-surface-container border-primary-container"
                        : "bg-surface-container-low border-transparent hover:bg-surface-container"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-label-caps uppercase text-secondary">
                        {mode.label}
                      </span>
                      {active ? (
                        <CheckCircle2 className="w-5 h-5 text-primary-container" />
                      ) : (
                        <Circle className="w-5 h-5 text-outline" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-serif text-headline-sm text-primary">
                        {mode.editorialTitle}
                      </h3>
                      <p className="text-body-sm text-on-surface-variant mt-1">
                        {mode.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* SECTION 06: Transparent Daily Budget Tier */}
          <section className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-primary/10 shadow-editorial-sm">
            <span className="text-label-caps text-secondary uppercase tracking-widest">
              Section 06
            </span>
            <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg text-primary mt-1 mb-2">
              Transparent Daily Budget Tier
            </h2>
            <p className="text-body-sm text-on-surface-variant mb-6">
              Approximate daily LKR ranges guide destination matching and transport recommendations.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {BUDGET_TIERS.map((tier) => {
                const active = budgetTier === tier.value;
                return (
                  <button
                    key={tier.value}
                    type="button"
                    onClick={() => setBudgetTier(tier.value)}
                    aria-pressed={active}
                    className={cn(
                      "text-left p-5 rounded-xl transition-all relative overflow-hidden flex flex-col justify-between gap-4 border",
                      active
                        ? "bg-primary text-on-primary border-primary shadow-editorial-md"
                        : "bg-surface-container-low text-on-surface border-primary/10 hover:bg-surface-container"
                    )}
                  >
                    {tier.badge && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-tertiary-container text-on-tertiary text-[10px] font-bold uppercase tracking-wider">
                        {tier.badge}
                      </span>
                    )}
                    <div>
                      <span
                        className={cn(
                          "text-label-caps uppercase tracking-wider block",
                          active ? "text-primary-fixed" : "text-outline"
                        )}
                      >
                        {tier.editorialTitle}
                      </span>
                      <div className="mt-2 font-serif text-headline-lg">
                        {tier.label}
                      </div>
                      <p
                        className={cn(
                          "text-numerical-data mt-1 tabular-nums",
                          active ? "text-secondary-fixed" : "text-secondary"
                        )}
                      >
                        {tier.rangeLKR}
                      </p>
                      <ul
                        className={cn(
                          "mt-4 space-y-1.5 text-body-sm",
                          active ? "text-on-primary/90" : "text-on-surface-variant"
                        )}
                      >
                        {tier.bullets.map((b, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <Check
                              className={cn(
                                "w-4 h-4 shrink-0 mt-0.5",
                                active ? "text-secondary-fixed" : "text-secondary"
                              )}
                            />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Generation Options */}
          <section className="bg-surface-container-lowest rounded-2xl p-6 border border-primary/10 shadow-editorial-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <label className="flex items-center gap-3 cursor-pointer text-body-sm text-on-surface">
              <input
                type="checkbox"
                checked={saveOnGenerate}
                onChange={(e) => setSaveOnGenerate(e.target.checked)}
                className="w-5 h-5 rounded accent-primary"
              />
              <span>
                <strong>Save trip automatically</strong> (enables Smart Trip Rescue &amp; bookmarking)
              </span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer text-body-sm text-on-surface-variant">
              <input
                type="checkbox"
                checked={preferFallback}
                onChange={(e) => setPreferFallback(e.target.checked)}
                className="w-4 h-4 rounded accent-primary"
              />
              <span>Use instant deterministic engine</span>
            </label>
          </section>

          {/* Validation & Server Errors */}
          {(validationError || submitError) && (
            <div
              role="alert"
              className="p-5 rounded-xl bg-error-container/50 border border-error/30 text-on-error-container space-y-2"
            >
              <div className="flex items-center gap-2 font-semibold text-label-lg">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span>Unable to Generate Itinerary</span>
              </div>
              <p className="text-body-sm">{validationError || submitError}</p>
            </div>
          )}

          {/* Primary Submit CTA */}
          <div className="space-y-3">
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-16 rounded-xl bg-primary text-on-primary hover:bg-primary-container disabled:opacity-70 font-serif text-headline-sm flex items-center justify-center gap-3 transition-all shadow-editorial-md group"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-6 h-6 animate-spin text-secondary-fixed" />
                  <span>Synthesizing Accessible Itinerary...</span>
                </>
              ) : (
                <>
                  <Compass className="w-6 h-6 text-secondary-fixed transition-transform duration-500 group-hover:rotate-45" />
                  <span>Generate My Trip with CompassMatch</span>
                  <ArrowRight className="w-5 h-5 text-secondary-fixed transition-transform group-hover:translate-x-1" />
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-2 text-center text-on-surface-variant text-body-sm">
              <ShieldCheck className="w-4 h-4 text-secondary shrink-0" />
              <span>
                <strong>100% Transparent:</strong> Confirmed facilities, unknown attributes, and demo records are explicitly labeled in every stop.
              </span>
            </div>
          </div>
        </form>

        {/* RIGHT 4 COLS: Sticky Live Match Vector Rail (Stitch Screen 1) */}
        <aside className="lg:col-span-4 sticky top-24 space-y-6">
          {/* Real-Time CompassMatch Vector */}
          <div className="bg-surface-container-lowest rounded-2xl p-6 border border-primary/10 border-t-4 border-t-secondary shadow-editorial-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-surface-variant">
              <div>
                <span className="text-label-caps text-secondary uppercase tracking-widest">
                  Real-Time Fit
                </span>
                <h2 className="font-serif text-headline-sm text-primary">
                  Live Match Vector
                </h2>
              </div>
              <div className="w-10 h-10 rounded-full bg-secondary-container/40 flex items-center justify-center text-primary-container">
                <RefreshCw
                  className={cn("w-4 h-4", matchingLive && "animate-spin")}
                  strokeWidth={2}
                />
              </div>
            </div>

            <div className="flex items-end gap-3 tabular-nums">
              <div className="text-4xl font-serif font-bold text-primary">
                {topScore}
                <span className="text-secondary text-2xl">%</span>
              </div>
              <div className="text-body-sm text-on-surface-variant pb-1">
                {compatibleList.length > 0
                  ? "Avg. Top Match Viability"
                  : "Adjust requirements for compatible stops"}
              </div>
            </div>

            {/* Summary counts */}
            <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
              <div className="p-2.5 rounded-lg bg-verified-tint border border-verified/20">
                <span className="text-headline-sm font-serif text-verified block">
                  {liveMatch?.summary?.compatibleCount ?? "—"}
                </span>
                <span className="text-[11px] font-semibold text-verified">
                  Recommended
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-caution-tint border border-caution/20">
                <span className="text-headline-sm font-serif text-caution block">
                  {liveMatch?.summary?.needsVerificationCount ?? "—"}
                </span>
                <span className="text-[11px] font-semibold text-caution">
                  Verify
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-error-container/50 border border-error/20">
                <span className="text-headline-sm font-serif text-on-error-container block">
                  {liveMatch?.summary?.incompatibleCount ?? "—"}
                </span>
                <span className="text-[11px] font-semibold text-on-error-container">
                  Blocked
                </span>
              </div>
            </div>

            {/* Live Route Preview */}
            <div className="space-y-2.5">
              <span className="text-label-caps uppercase text-outline block">
                Top Compatible Stops Preview
              </span>
              {compatibleList.length === 0 ? (
                <div className="p-3.5 rounded-lg bg-caution-tint border border-caution/25 text-body-sm text-caution">
                  Zero destinations currently have every selected requirement confirmed. Relax one requirement (e.g. Tactile/Audio Guides) to unlock compatible stops.
                </div>
              ) : (
                compatibleList.slice(0, 3).map((item, idx) => (
                  <Link
                    key={item.destinationId}
                    to={`/destinations/${item.destinationId}`}
                    className="flex items-start gap-3 p-3 rounded-lg bg-surface-container-low hover:bg-surface-container transition-colors"
                  >
                    <span className="w-6 h-6 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-[11px] font-bold shrink-0 tabular-nums">
                      0{idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-label-md text-primary truncate">
                        {item.destinationName}
                      </p>
                      <p className="text-[12px] text-on-surface-variant truncate">
                        {item.region} • {item.score}% CompassMatch
                      </p>
                    </div>
                  </Link>
                ))
              )}
            </div>

            {/* Profile Snapshot Footer */}
            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-surface-variant text-body-sm">
              <div>
                <span className="text-label-caps text-outline uppercase block">
                  Duration
                </span>
                <p className="text-numerical-data text-primary tabular-nums">
                  {days} {days === 1 ? "day" : "days"}
                </p>
              </div>
              <div>
                <span className="text-label-caps text-outline uppercase block">
                  Budget
                </span>
                <p className="text-numerical-data text-primary capitalize">
                  {budgetTier}
                </p>
              </div>
              <div>
                <span className="text-label-caps text-outline uppercase block">
                  Transport
                </span>
                <p className="text-numerical-data text-secondary capitalize">
                  {preferredTransport.replace("_", " ")}
                </p>
              </div>
              <div>
                <span className="text-label-caps text-outline uppercase block">
                  Hard Rules
                </span>
                <p className="text-numerical-data text-secondary tabular-nums">
                  {requiredAccessibility.length} active
                </p>
              </div>
            </div>
          </div>

          {/* Inline Saved Trips Panel (as requested in prompt: "Include a Saved Trips interface in the planner or navigation") */}
          <div className="bg-surface-container-lowest rounded-2xl p-6 border border-primary/10 shadow-editorial-sm space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-primary/10">
              <div className="flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-secondary" />
                <h2 className="font-serif text-headline-sm text-primary">
                  Saved Trips ({savedTrips.length})
                </h2>
              </div>
              {savedTrips.length > 0 && (
                <button
                  type="button"
                  onClick={openDrawer}
                  className="text-label-md text-secondary hover:underline font-semibold"
                >
                  Manage All
                </button>
              )}
            </div>

            {savedTrips.length === 0 ? (
              <p className="text-body-sm text-on-surface-variant">
                Your saved itineraries will appear here after generation so you can reopen them or run Smart Trip Rescue anytime.
              </p>
            ) : (
              <div className="space-y-2.5">
                {savedTrips.slice(0, 3).map((trip) => (
                  <Link
                    key={trip.id}
                    to={`/itineraries/${trip.id}`}
                    className="block p-3.5 rounded-xl bg-ivory border border-primary/10 hover:border-lagoon/40 transition-colors"
                  >
                    <p className="text-label-lg text-primary leading-snug">
                      {trip.title}
                    </p>
                    <div className="mt-1 flex items-center justify-between text-[12px] text-on-surface-variant tabular-nums">
                      <span>{trip.days?.length || 1} Days</span>
                      <span>{formatShortDate(trip.updatedAt)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Concierge Tip Card */}
          <div className="p-5 rounded-2xl bg-surface-container-high/60 border border-primary/8 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-label-lg text-primary">
                Plans change on the road?
              </p>
              <p className="text-body-sm text-on-surface-variant">
                Every saved itinerary includes <strong>Smart Trip Rescue</strong>—instantly adapt mobility rules, transport, or budget and compare exactly what changed.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
