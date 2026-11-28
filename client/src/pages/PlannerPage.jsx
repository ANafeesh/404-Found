import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Circle,
  Loader2,
  RefreshCw,
  ShieldCheck,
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
import {
  cn,
  formatDestinationName,
  formatShortDate,
  formatTransportShort,
} from "@/lib/utils";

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

  const preferredRegion = travellerProfile.preferredRegion || "";
  const days = travellerProfile.days || 3;
  const requiredAccessibility = travellerProfile.requiredAccessibility || [];
  const interests = travellerProfile.interests || [];
  const preferredTransport =
    travellerProfile.preferredTransport || "accessible_van";
  const budgetTier = travellerProfile.budgetTier || "moderate";

  const setPreferredRegion = (val) =>
    updateTravellerProfile({ preferredRegion: val });
  const setDays = (val) => updateTravellerProfile({ days: val });
  const setPreferredTransport = (val) =>
    updateTravellerProfile({ preferredTransport: val });
  const setBudgetTier = (val) => updateTravellerProfile({ budgetTier: val });

  const [customTitle, setCustomTitle] = useState("");
  const [saveOnGenerate, setSaveOnGenerate] = useState(true);
  const [preferFallback, setPreferFallback] = useState(false);

  const [liveMatch, setLiveMatch] = useState(null);
  const [matchingLive, setMatchingLive] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState(null);
  const [submitError, setSubmitError] = useState(null);

  useEffect(() => {
    const inc = searchParams.get("include");
    if (!inc) return;
    if (!selectedDestinationIds.includes(inc)) {
      toggleSelectedDestination(inc);
    }
    const next = new URLSearchParams(searchParams);
    next.delete("include");
    setSearchParams(next, { replace: true });
  }, [
    searchParams,
    setSearchParams,
    selectedDestinationIds,
    toggleSelectedDestination,
  ]);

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
        // Retain previous match preview
      } finally {
        if (active) setMatchingLive(false);
      }
    }, 200);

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
            "No destinations currently satisfy all selected hard accessibility gates. Uncheck one requirement (for example Tactile / Audio Guides) or include All Regions."
        );
      } else {
        setSubmitError(
          err.message ||
            "Could not generate itinerary. Please verify the backend API server is running."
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
    <div className="flex flex-col w-full">
      {/* Editorial Header Band */}
      <section className="w-full bg-ivory border-b border-primary/10 px-margin-mobile md:px-margin py-10">
        <div className="max-w-[1360px] mx-auto">
          <div className="max-w-3xl space-y-2.5">
            <p className="text-label-caps uppercase tracking-widest text-secondary">
              CompassMatch + Gemini Itinerary Studio
            </p>
            <h1 className="font-serif text-display-lg-mobile md:text-display-lg text-primary tracking-tight">
              Design Your Tailored Ceylon Journey
            </h1>
            <p className="text-body-lg text-on-surface-variant leading-relaxed">
              Set your travel span, required accessibility gates, transit mode, and daily budget. CompassMatch screens candidate stops first so neither AI nor rule-based planning can include an incompatible site.
            </p>
          </div>
        </div>
      </section>

      {/* Main 12-Col Planner Workspace */}
      <div className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-10 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT 8 COLS: Structured Preference Form */}
          <form onSubmit={handleSubmit} className="lg:col-span-8 space-y-7" noValidate>
            {/* Shortlisted Destinations Banner */}
            {selectedDestinationIds.length > 0 && (
              <div className="bg-surface-container-lowest rounded-xl p-5 border border-secondary/35 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-label-caps uppercase text-secondary tracking-wider">
                    Shortlisted Stops ({selectedDestinationIds.length})
                  </span>
                  <button
                    type="button"
                    onClick={clearSelectedDestinations}
                    className="text-label-md text-on-surface-variant hover:text-error transition-colors underline"
                  >
                    Clear All
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedDestinationIds.map((destId) => (
                    <span
                      key={destId}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-primary-container text-on-primary text-label-md"
                    >
                      <span>{formatDestinationName(destId)}</span>
                      <button
                        type="button"
                        onClick={() => toggleSelectedDestination(destId)}
                        aria-label={`Remove ${formatDestinationName(destId)} from shortlist`}
                        className="hover:text-secondary-fixed p-0.5"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* SECTION 01: Destination Region */}
            <fieldset className="bg-surface-container-lowest rounded-xl p-6 md:p-7 border border-primary/12">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5">
                <div>
                  <legend className="text-label-caps text-secondary uppercase tracking-widest">
                    01 · Region Focus
                  </legend>
                  <h2 className="font-serif text-headline-lg-mobile text-primary mt-1">
                    Destination Region &amp; Corridor
                  </h2>
                  <p className="text-body-sm text-on-surface-variant mt-1">
                    Anchor your trip in one province or keep all Sri Lankan regions open.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setPreferredRegion("")}
                  aria-pressed={preferredRegion === ""}
                  className={cn(
                    "h-10 px-4 rounded-md text-label-md border transition-colors shrink-0",
                    preferredRegion === ""
                      ? "bg-primary-container text-on-primary border-primary-container"
                      : "bg-ivory text-on-surface-variant border-primary/15 hover:bg-surface-container"
                  )}
                >
                  {preferredRegion === "" ? "✓ All Regions Active" : "Use All Regions"}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {REGION_CARDS.map((reg) => {
                  const selected = preferredRegion === reg.value;
                  return (
                    <button
                      key={reg.value}
                      type="button"
                      onClick={() => setPreferredRegion(selected ? "" : reg.value)}
                      aria-pressed={selected}
                      className={cn(
                        "group text-left flex flex-col rounded-lg overflow-hidden transition-colors border",
                        selected
                          ? "bg-primary text-on-primary border-primary"
                          : "bg-ivory/70 text-on-surface border-primary/12 hover:border-lagoon/45"
                      )}
                    >
                      <div className="aspect-[16/9] w-full relative overflow-hidden bg-surface-container-high">
                        <img
                          src={reg.image}
                          alt={reg.title}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-primary-container/90 text-on-primary text-[10px] font-bold uppercase tracking-wider">
                          {reg.badge}
                        </span>
                      </div>
                      <div className="p-4 flex flex-col flex-grow justify-between gap-3">
                        <div>
                          <h3
                            className={cn(
                              "font-serif text-[19px] font-semibold leading-snug",
                              selected ? "text-on-primary" : "text-primary"
                            )}
                          >
                            {reg.title}
                          </h3>
                          <p
                            className={cn(
                              "text-body-sm mt-1 leading-relaxed",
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
                            "pt-2.5 border-t flex items-center justify-between text-label-md",
                            selected
                              ? "border-on-primary/20 text-secondary-fixed"
                              : "border-primary/10 text-secondary"
                          )}
                        >
                          <span>{reg.meta}</span>
                          {selected ? (
                            <CheckCircle2 className="w-4 h-4 text-secondary-fixed" aria-hidden="true" />
                          ) : (
                            <Circle className="w-4 h-4 text-outline" aria-hidden="true" />
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* SECTION 02: Duration & Trip Title */}
            <fieldset className="bg-surface-container-lowest rounded-xl p-6 md:p-7 border border-primary/12 space-y-5">
              <div>
                <legend className="text-label-caps text-secondary uppercase tracking-widest">
                  02 · Duration &amp; Title
                </legend>
                <h2 className="font-serif text-headline-lg-mobile text-primary mt-1">
                  Travel Duration &amp; Pacing
                </h2>
                <p className="text-body-sm text-on-surface-variant mt-1">
                  Select 1 to 7 days, paced deliberately to avoid transit fatigue.
                </p>
              </div>

              <div>
                <span className="text-label-caps uppercase text-on-surface-variant block mb-2">
                  Trip Length
                </span>
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Select trip duration in days"
                >
                  {DAY_OPTIONS.map((d) => {
                    const active = days === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDays(d)}
                        aria-pressed={active}
                        className={cn(
                          "h-11 min-w-[74px] px-4 rounded-md text-label-lg border transition-colors tabular-nums",
                          active
                            ? "bg-primary-container text-on-primary border-primary-container"
                            : "bg-ivory text-on-surface border-primary/15 hover:bg-surface-container"
                        )}
                      >
                        {d} {d === 1 ? "Day" : "Days"}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="custom-trip-title"
                  className="text-label-caps uppercase text-primary block mb-1.5"
                >
                  Custom Itinerary Title (Optional)
                </label>
                <input
                  id="custom-trip-title"
                  type="text"
                  maxLength={120}
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="e.g. Accessible East Coast & Polonnaruwa Loop"
                  className="w-full h-11 px-4 rounded-md bg-ivory border border-primary/20 text-body-md text-primary placeholder:text-outline focus:border-lagoon"
                />
              </div>
            </fieldset>

            {/* SECTION 03: Critical Accessibility Requirements */}
            <fieldset className="bg-surface-container-lowest rounded-xl p-6 md:p-7 border border-primary/12">
              <legend className="text-label-caps text-secondary uppercase tracking-widest">
                03 · Hard Accessibility Gate
              </legend>
              <h2 className="font-serif text-headline-lg-mobile text-primary mt-1 mb-1.5">
                Required Mobility &amp; Sensory Facilities
              </h2>
              <p className="text-body-sm text-on-surface-variant mb-5 leading-relaxed">
                Check only non-negotiable requirements. Sites where a checked requirement is <strong>unavailable</strong> or <strong>unknown</strong> are excluded from automatic scheduling.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ACCESSIBILITY_KEYS.map((key) => {
                  const meta = ACCESSIBILITY_META[key];
                  const checked = requiredAccessibility.includes(key);
                  return (
                    <label
                      key={key}
                      className={cn(
                        "flex items-start gap-3 p-3.5 rounded-lg cursor-pointer select-none transition-colors border",
                        checked
                          ? "bg-surface-container border-primary-container/45"
                          : "bg-ivory/70 border-primary/10 hover:bg-surface-container-low"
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
            </fieldset>

            {/* SECTION 04: Interests */}
            <fieldset className="bg-surface-container-lowest rounded-xl p-6 md:p-7 border border-primary/12">
              <legend className="text-label-caps text-secondary uppercase tracking-widest">
                04 · Interests
              </legend>
              <h2 className="font-serif text-headline-lg-mobile text-primary mt-1 mb-1.5">
                Cultural &amp; Landscape Themes
              </h2>
              <p className="text-body-sm text-on-surface-variant mb-5">
                Select the experiences you want weighted highest among compatible stops.
              </p>

              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((opt) => {
                  const active = interests.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleInterest(opt.value)}
                      aria-pressed={active}
                      className={cn(
                        "h-10 px-4 rounded-md text-label-lg inline-flex items-center gap-1.5 transition-colors border",
                        active
                          ? "bg-primary-container text-on-primary border-primary-container"
                          : "bg-ivory text-on-surface border-primary/15 hover:bg-surface-container"
                      )}
                    >
                      {active && (
                        <Check className="w-3.5 h-3.5 text-secondary-fixed" aria-hidden="true" />
                      )}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* SECTION 05: Transportation */}
            <fieldset className="bg-surface-container-lowest rounded-xl p-6 md:p-7 border border-primary/12">
              <legend className="text-label-caps text-secondary uppercase tracking-widest">
                05 · Transit Mode
              </legend>
              <h2 className="font-serif text-headline-lg-mobile text-primary mt-1 mb-1.5">
                Preferred Transportation
              </h2>
              <p className="text-body-sm text-on-surface-variant mb-5">
                Select how you prefer to move between stops across Sri Lanka.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {TRANSPORT_MODES.map((mode) => {
                  const active = preferredTransport === mode.value;
                  return (
                    <button
                      key={mode.value}
                      type="button"
                      onClick={() => setPreferredTransport(mode.value)}
                      aria-pressed={active}
                      className={cn(
                        "text-left p-4 rounded-lg transition-colors flex flex-col justify-between gap-2.5 border",
                        active
                          ? "bg-surface-container border-2 border-primary-container"
                          : "bg-ivory/70 border-primary/12 hover:bg-surface-container-low"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-label-caps uppercase text-secondary">
                          {mode.label}
                        </span>
                        {active ? (
                          <CheckCircle2 className="w-4 h-4 text-primary-container" aria-hidden="true" />
                        ) : (
                          <Circle className="w-4 h-4 text-outline" aria-hidden="true" />
                        )}
                      </div>
                      <div>
                        <h3 className="font-serif text-[19px] font-semibold text-primary">
                          {mode.editorialTitle}
                        </h3>
                        <p className="text-body-sm text-on-surface-variant mt-1 leading-relaxed">
                          {mode.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* SECTION 06: Budget Tier (inline badge row — zero overlap) */}
            <fieldset className="bg-surface-container-lowest rounded-xl p-6 md:p-7 border border-primary/12">
              <legend className="text-label-caps text-secondary uppercase tracking-widest">
                06 · Daily Budget
              </legend>
              <h2 className="font-serif text-headline-lg-mobile text-primary mt-1 mb-1.5">
                Approximate Daily Budget Tier
              </h2>
              <p className="text-body-sm text-on-surface-variant mb-5">
                Local LKR per-day estimates guide destination and transfer pairing.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {BUDGET_TIERS.map((tier) => {
                  const active = budgetTier === tier.value;
                  return (
                    <button
                      key={tier.value}
                      type="button"
                      onClick={() => setBudgetTier(tier.value)}
                      aria-pressed={active}
                      className={cn(
                        "text-left p-5 rounded-lg transition-colors flex flex-col justify-between gap-4 border",
                        active
                          ? "bg-primary text-on-primary border-primary"
                          : "bg-ivory/70 text-on-surface border-primary/12 hover:bg-surface-container-low"
                      )}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              "text-label-caps uppercase tracking-wider",
                              active ? "text-primary-fixed" : "text-on-surface-variant"
                            )}
                          >
                            {tier.editorialTitle}
                          </span>
                          {tier.badge && (
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0",
                                active
                                  ? "bg-terracotta text-white"
                                  : "bg-surface-container-high text-primary"
                              )}
                            >
                              {tier.badge}
                            </span>
                          )}
                        </div>

                        <div className="mt-2 font-serif text-headline-lg">
                          {tier.label}
                        </div>
                        <p
                          className={cn(
                            "text-numerical-data mt-0.5 tabular-nums",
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
                                aria-hidden="true"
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
            </fieldset>

            {/* Save & Engine Options */}
            <div className="bg-surface-container-lowest rounded-xl p-5 border border-primary/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <label className="flex items-center gap-3 cursor-pointer text-body-sm text-on-surface">
                <input
                  type="checkbox"
                  checked={saveOnGenerate}
                  onChange={(e) => setSaveOnGenerate(e.target.checked)}
                  className="w-4 h-4 rounded accent-primary"
                />
                <span>
                  <strong>Save itinerary automatically</strong> (required for Smart Trip Rescue)
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer text-body-sm text-on-surface-variant">
                <input
                  type="checkbox"
                  checked={preferFallback}
                  onChange={(e) => setPreferFallback(e.target.checked)}
                  className="w-4 h-4 rounded accent-primary"
                />
                <span>Force rule-based engine (skip Gemini)</span>
              </label>
            </div>

            {/* Validation / Submit Errors */}
            {(validationError || submitError) && (
              <div
                role="alert"
                className="p-4 rounded-lg bg-[#FDECE9] border border-error/30 text-[#8C1818] space-y-1.5"
              >
                <div className="flex items-center gap-2 font-semibold text-label-lg">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Cannot Generate Itinerary With Current Constraints</span>
                </div>
                <p className="text-body-sm">{validationError || submitError}</p>
              </div>
            )}

            {/* Primary Submit CTA */}
            <div className="space-y-2.5">
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-14 rounded-lg bg-primary text-on-primary hover:bg-primary-container disabled:opacity-70 font-serif text-headline-sm flex items-center justify-center gap-3 transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin text-secondary-fixed" aria-hidden="true" />
                    <span>Composing Verified Sri Lanka Itinerary…</span>
                  </>
                ) : (
                  <>
                    <span>Generate My Trip with CompassMatch</span>
                    <ArrowRight className="w-5 h-5 text-secondary-fixed" aria-hidden="true" />
                  </>
                )}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-center text-on-surface-variant text-[13px]">
                <ShieldCheck className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
                <span>
                  Confirmed facilities, unknown attributes, and demo records are labeled on every stop.
                </span>
              </p>
            </div>
          </form>

          {/* RIGHT 4 COLS: Sticky Live Match Vector + Saved Trips */}
          <aside className="lg:col-span-4 sticky top-24 space-y-5">
            <div
              aria-live="polite"
              className="bg-surface-container-lowest rounded-xl p-6 border border-primary/12 border-t-4 border-t-secondary space-y-5"
            >
              <div className="flex items-center justify-between pb-3 border-b border-primary/10">
                <div>
                  <span className="text-label-caps text-secondary uppercase tracking-widest">
                    Real-Time Screening
                  </span>
                  <h2 className="font-serif text-headline-sm text-primary">
                    Live Match Vector
                  </h2>
                </div>
                <RefreshCw
                  className={cn(
                    "w-4 h-4 text-secondary",
                    matchingLive && "animate-spin"
                  )}
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </div>

              <div className="flex items-baseline gap-2.5 tabular-nums">
                <div className="text-4xl font-serif font-bold text-primary">
                  {topScore}
                  <span className="text-secondary text-xl">/100</span>
                </div>
                <div className="text-body-sm text-on-surface-variant">
                  {compatibleList.length > 0
                    ? "Top candidate average"
                    : "No confirmed candidates"}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                <div className="p-2.5 rounded-md bg-[#E8F4EE] border border-[#1F6F50]/25">
                  <span className="text-headline-sm font-serif text-[#14533B] block">
                    {liveMatch?.summary?.compatibleCount ?? "—"}
                  </span>
                  <span className="text-[11px] font-semibold text-[#14533B]">
                    Recommended
                  </span>
                </div>
                <div className="p-2.5 rounded-md bg-[#FDF5EB] border border-[#B86B14]/25">
                  <span className="text-headline-sm font-serif text-[#7A4406] block">
                    {liveMatch?.summary?.needsVerificationCount ?? "—"}
                  </span>
                  <span className="text-[11px] font-semibold text-[#7A4406]">
                    Verify
                  </span>
                </div>
                <div className="p-2.5 rounded-md bg-[#FDECE9] border border-error/25">
                  <span className="text-headline-sm font-serif text-[#8C1818] block">
                    {liveMatch?.summary?.incompatibleCount ?? "—"}
                  </span>
                  <span className="text-[11px] font-semibold text-[#8C1818]">
                    Blocked
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-label-caps uppercase text-on-surface-variant block">
                  Eligible Candidate Pool
                </span>
                {compatibleList.length === 0 ? (
                  <div className="p-3.5 rounded-md bg-[#FDF5EB] border border-[#B86B14]/30 text-body-sm text-[#7A4406]">
                    Zero sites have every checked requirement confirmed. Uncheck one hard gate (e.g. Tactile / Audio Guides) to unlock stops.
                  </div>
                ) : (
                  compatibleList.slice(0, 3).map((item, idx) => (
                    <Link
                      key={item.destinationId}
                      to={`/destinations/${item.destinationId}`}
                      className="flex items-start gap-2.5 p-2.5 rounded-md bg-ivory hover:bg-surface-container transition-colors border border-primary/8"
                    >
                      <span className="w-5 h-5 rounded bg-primary-container text-on-primary flex items-center justify-center text-[11px] font-bold shrink-0 tabular-nums mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-label-md text-primary truncate">
                          {item.destinationName}
                        </p>
                        <p className="text-[12px] text-on-surface-variant truncate tabular-nums">
                          {item.region} · {item.score}/100
                        </p>
                      </div>
                    </Link>
                  ))
                )}
              </div>

              <dl className="grid grid-cols-2 gap-3 pt-3 border-t border-primary/10 text-body-sm">
                <div>
                  <dt className="text-label-caps text-on-surface-variant uppercase">
                    Span
                  </dt>
                  <dd className="text-numerical-data text-primary tabular-nums">
                    {days} {days === 1 ? "day" : "days"}
                  </dd>
                </div>
                <div>
                  <dt className="text-label-caps text-on-surface-variant uppercase">
                    Budget
                  </dt>
                  <dd className="text-numerical-data text-primary capitalize">
                    {budgetTier}
                  </dd>
                </div>
                <div>
                  <dt className="text-label-caps text-on-surface-variant uppercase">
                    Transit
                  </dt>
                  <dd className="text-numerical-data text-secondary">
                    {formatTransportShort(preferredTransport)}
                  </dd>
                </div>
                <div>
                  <dt className="text-label-caps text-on-surface-variant uppercase">
                    Hard Gates
                  </dt>
                  <dd className="text-numerical-data text-secondary tabular-nums">
                    {requiredAccessibility.length} active
                  </dd>
                </div>
              </dl>
            </div>

            {/* Saved Itineraries Quick Access */}
            <div className="bg-surface-container-lowest rounded-xl p-6 border border-primary/12 space-y-3.5">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-primary/10">
                <div className="flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-secondary" aria-hidden="true" />
                  <h2 className="font-serif text-[18px] font-semibold text-primary">
                    Saved Trips ({savedTrips.length})
                  </h2>
                </div>
                {savedTrips.length > 0 && (
                  <button
                    type="button"
                    onClick={openDrawer}
                    className="text-label-md text-secondary hover:text-primary underline font-semibold"
                  >
                    Manage
                  </button>
                )}
              </div>

              {savedTrips.length === 0 ? (
                <p className="text-body-sm text-on-surface-variant">
                  Saved itineraries appear here so you can reopen them or run Smart Trip Rescue anytime.
                </p>
              ) : (
                <div className="space-y-2">
                  {savedTrips.slice(0, 3).map((trip) => (
                    <Link
                      key={trip.id}
                      to={`/itineraries/${trip.id}`}
                      className="block p-3 rounded-md bg-ivory border border-primary/10 hover:border-lagoon/45 transition-colors"
                    >
                      <p className="text-label-lg text-primary leading-snug">
                        {trip.title}
                      </p>
                      <div className="mt-1 flex items-center justify-between text-[12px] text-on-surface-variant tabular-nums">
                        <span>{trip.days?.length || 1} days</span>
                        <span>{formatShortDate(trip.updatedAt)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
