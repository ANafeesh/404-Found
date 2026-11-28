import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Car,
  CheckCircle2,
  Clock,
  Cpu,
  ExternalLink,
  HelpCircle,
  Hospital,
  Info,
  Loader2,
  MapPin,
  Phone,
  Printer,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
  XCircle,
  Zap,
} from "lucide-react";
import { api } from "@/lib/api";
import { useTrips } from "@/context/TripsContext";
import { DestinationImage } from "@/components/DestinationImage";
import {
  DataProvenanceBadge,
  FacilityStatusBadge,
  PlannerModeBadge,
} from "@/components/StatusBadge";
import { SmartTripRescueDialog } from "@/components/SmartTripRescueDialog";
import { ACCESSIBILITY_META, BUDGET_TIER_LABELS } from "@/lib/constants";
import {
  cn,
  formatDateTime,
  formatDestinationName,
  formatShortDate,
  formatTransportOption,
  formatTransportShort,
  splitRescueWhyChanged,
} from "@/lib/utils";

const SLOT_LABELS = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
};

function computeBudgetBreakdown(itinerary, destinationsMap = {}) {
  const daysCount = itinerary?.days?.length || 1;
  const profile = itinerary?.profileSnapshot || {};
  const budgetTier = profile.budgetTier || "moderate";
  const preferredTransport = profile.preferredTransport || "public";

  // Daily target based on tier
  const tierTargets = {
    budget: { label: "Economy Tier Target", daily: 4500 },
    moderate: { label: "Moderate Tier Target", daily: 12000 },
    flexible: { label: "Flexible Tier Target", daily: 25000 },
  };
  const targetConfig = tierTargets[budgetTier] || tierTargets.moderate;
  const userTargetTotal = targetConfig.daily * daysCount;

  // Activities & Sightseeing
  let activityMin = 0;
  let activityMax = 0;
  let knownStopsCount = 0;
  let totalStopsCount = 0;

  (itinerary?.days || []).forEach((day) => {
    (day.stops || []).forEach((stop) => {
      totalStopsCount++;
      const dest = destinationsMap[stop.destinationId];
      if (dest?.estimatedDailyCostLKR) {
        activityMin += dest.estimatedDailyCostLKR.min || 0;
        activityMax += dest.estimatedDailyCostLKR.max || 0;
        knownStopsCount++;
      } else {
        activityMin += 1000;
        activityMax += 3000;
      }
    });
  });

  // Transportation
  const transportDailyRates = {
    public: { min: 800, max: 2000, label: "Public Transit" },
    tuktuk: { min: 2000, max: 4000, label: "Tuk-Tuk & Local Hires" },
    private_van: { min: 12000, max: 18000, label: "Private Van Hire" },
    accessible_van: { min: 14000, max: 22000, label: "Accessible Ramp Van" },
    train: { min: 1000, max: 2500, label: "Coastal / Scenic Train" },
  };
  const transportRate = transportDailyRates[preferredTransport] || {
    min: 1500,
    max: 4000,
    label: "Local Transport",
  };
  const transportMin = transportRate.min * daysCount;
  const transportMax = transportRate.max * daysCount;

  // Food & Refreshments
  const foodDailyRates = {
    budget: { min: 1500, max: 3000 },
    moderate: { min: 3500, max: 6000 },
    flexible: { min: 7000, max: 12000 },
  };
  const foodRate = foodDailyRates[budgetTier] || foodDailyRates.moderate;
  const foodMin = foodRate.min * daysCount;
  const foodMax = foodRate.max * daysCount;

  // Total
  const totalMin = activityMin + transportMin + foodMin;
  const totalMax = activityMax + transportMax + foodMax;
  const isWithinBudget = totalMin <= userTargetTotal;
  const bufferLKR = userTargetTotal - totalMin;

  return {
    daysCount,
    budgetTier,
    targetLabel: targetConfig.label,
    userTargetTotal,
    activityMin,
    activityMax,
    transportMin,
    transportMax,
    transportLabel: transportRate.label,
    foodMin,
    foodMax,
    totalMin,
    totalMax,
    isWithinBudget,
    bufferLKR,
    isPartial: knownStopsCount < totalStopsCount,
  };
}

export function ItineraryPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { savedTrips, upsertSavedTrip, removeTrip, updateTravellerProfile } =
    useTrips();

  const stateItinerary = location.state?.itinerary;
  const [itinerary, setItinerary] = useState(
    stateItinerary?.id === id ? stateItinerary : null
  );
  const [isSaved, setIsSaved] = useState(
    Boolean(location.state?.saved) || savedTrips.some((t) => t.id === id)
  );
  const [loading, setLoading] = useState(!itinerary);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [rescueOpen, setRescueOpen] = useState(false);
  const [selectedRescueIndex, setSelectedRescueIndex] = useState(0);
  const [justRescued, setJustRescued] = useState(false);
  const [allServices, setAllServices] = useState([]);
  const [destinationNames, setDestinationNames] = useState({});
  const [destinationsMap, setDestinationsMap] = useState({});

  useEffect(() => {
    let active = true;
    setConfirmDelete(false);
    const fromState =
      location.state?.itinerary?.id === id ? location.state.itinerary : null;

    // Check if we have this trip locally saved in TripsContext or passed in route state
    const localSaved = savedTrips.find((t) => t.id === id);
    const initialTrip = fromState || localSaved;

    // Always try persisted backend copy first so F5 refresh loads latest stored data
    setLoading(!initialTrip);
    setError(null);
    api
      .getItineraryById(id)
      .then((res) => {
        if (!active) return;
        setItinerary(res.itinerary);
        setIsSaved(true);
      })
      .catch((err) => {
        if (!active) return;
        if (initialTrip) {
          setItinerary(initialTrip);
          setIsSaved(Boolean(localSaved || location.state?.saved));
        } else {
          setError(err.message || "Could not find this saved itinerary.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (savedTrips.some((t) => t.id === id)) {
      setIsSaved(true);
    }
  }, [savedTrips, id]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([api.getServices(), api.getDestinations()]).then(
      ([svcRes, destRes]) => {
        if (!active) return;
        if (svcRes.status === "fulfilled") {
          setAllServices(svcRes.value.services || []);
        }
        if (destRes.status === "fulfilled") {
          const map = {};
          const fullMap = {};
          (destRes.value.destinations || []).forEach((d) => {
            map[d.id] = d.name;
            fullMap[d.id] = d;
          });
          setDestinationNames(map);
          setDestinationsMap(fullMap);
        }
      }
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (itinerary?.rescueHistory?.length > 0) {
      setSelectedRescueIndex(itinerary.rescueHistory.length - 1);
    }
  }, [itinerary?.rescueHistory?.length]);

  const stopDestinationIds = useMemo(() => {
    if (!itinerary?.days) return [];
    const ids = new Set();
    itinerary.days.forEach((day) => {
      (day.stops || []).forEach((stop) => {
        if (stop.destinationId) ids.add(stop.destinationId);
      });
    });
    return Array.from(ids);
  }, [itinerary]);

  const onRouteServices = useMemo(() => {
    if (!allServices.length || !stopDestinationIds.length) return [];
    return allServices
      .filter((svc) =>
        (svc.destinationIds || []).some((did) => stopDestinationIds.includes(did))
      )
      .slice(0, 6);
  }, [allServices, stopDestinationIds]);

  const handleSaveTrip = async () => {
    if (!itinerary || saving) return itinerary;
    setSaving(true);
    try {
      const res = await api.saveItinerary(itinerary);
      const saved = res.itinerary || itinerary;
      setItinerary(saved);
      setIsSaved(true);
      upsertSavedTrip(saved);
      if (location.state) {
        navigate(location.pathname, { replace: true, state: null });
      }
      return saved;
    } catch (err) {
      setError(err.message || "Failed to save itinerary.");
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTrip = async () => {
    if (!itinerary || deleting) return;
    setDeleting(true);
    try {
      await removeTrip(itinerary.id);
      navigate("/planner");
    } catch (err) {
      setError(err.message || "Could not delete itinerary.");
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const handleShare = async () => {
    try {
      if (!isSaved) {
        const saved = await handleSaveTrip();
        if (!saved) return;
      }
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleRescueSuccess = (res) => {
    if (res?.itinerary) {
      setItinerary(res.itinerary);
      setIsSaved(true);
      upsertSavedTrip(res.itinerary);
      if (res.itinerary.profileSnapshot) {
        updateTravellerProfile(res.itinerary.profileSnapshot);
      }
      if (location.state) {
        navigate(location.pathname, { replace: true, state: null });
      }
      setJustRescued(true);
      setTimeout(() => setJustRescued(false), 6000);
      setTimeout(() => {
        document
          .getElementById("rescue-comparison-panel")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 150);
    }
  };

  if (loading) {
    return (
      <div
        role="status"
        className="max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-24 flex flex-col items-center justify-center gap-3"
      >
        <Loader2 className="w-7 h-7 animate-spin text-secondary" aria-hidden="true" />
        <p className="text-body-md text-on-surface-variant">
          Loading your Sri Lanka itinerary…
        </p>
      </div>
    );
  }

  if (error || !itinerary) {
    return (
      <div className="max-w-2xl mx-auto px-margin-mobile py-20 text-center">
        <div
          role="alert"
          className="p-8 rounded-xl bg-surface-container-lowest border border-error/25 space-y-4"
        >
          <AlertTriangle className="w-9 h-9 text-error mx-auto" aria-hidden="true" />
          <h1 className="font-serif text-headline-lg text-primary">
            Itinerary Unavailable
          </h1>
          <p className="text-body-md text-on-surface-variant">
            {error || "This itinerary could not be found."}
          </p>
          <Link
            to="/planner"
            className="h-11 px-5 rounded-md bg-primary-container text-on-primary text-label-lg inline-flex items-center gap-2"
          >
            <span>Plan a New Journey</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  const profile = itinerary.profileSnapshot || {};
  const totalStops = (itinerary.days || []).reduce(
    (sum, d) => sum + (d.stops?.length || 0),
    0
  );
  const rescueHistory = itinerary.rescueHistory || [];
  const activeRescue =
    rescueHistory.length > 0
      ? rescueHistory[Math.min(selectedRescueIndex, rescueHistory.length - 1)]
      : null;

  const rescueRationale = activeRescue
    ? splitRescueWhyChanged(activeRescue.whyChanged)
    : { summary: "", auditNote: "" };

  const budgetBreakdown = useMemo(
    () => computeBudgetBreakdown(itinerary, destinationsMap),
    [itinerary, destinationsMap]
  );

  return (
    <div className="flex flex-col w-full">
      {/* Printable Header - Visible only when printing */}
      <div className="hidden print:block px-6 py-4 border-b border-primary/20 bg-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-2xl font-bold text-primary">CeylonCompass</h1>
            <p className="text-sm text-on-surface-variant">Sri Lanka Accessible Tourism Travel Plan</p>
          </div>
          <div className="text-right text-xs text-on-surface-variant">
            <p>Generated: {new Date().toLocaleDateString()}</p>
            <p>Emergency Ambulance: 1990 | Tourist Police: 1912</p>
          </div>
        </div>
      </div>

      {/* Editorial Itinerary Masthead */}
      <section className="w-full bg-ivory px-margin-mobile md:px-margin py-10 lg:py-12 border-b border-primary/10">
        <div className="max-w-[1360px] mx-auto space-y-6">
          {/* Top Breadcrumb & Status Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <Link
                to="/planner"
                className="inline-flex items-center gap-1.5 text-label-md text-secondary hover:text-primary no-print"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Trip Planner</span>
              </Link>
              <span className="text-outline-variant no-print" aria-hidden="true">
                /
              </span>
              <PlannerModeBadge
                mode={itinerary.mode}
                modelUsed={itinerary.modelUsed}
              />
              {itinerary.updatedAt && (
                <span className="text-label-md text-on-surface-variant">
                  Updated {formatShortDate(itinerary.updatedAt)}
                </span>
              )}
            </div>

            {isSaved && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#ECFDF5] text-[#047857] border border-[#10B981]/25 text-label-caps uppercase">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Saved Itinerary
              </span>
            )}
          </div>

          {/*Headline & Actions */}
          <div className="flex flex-col lg:flex-row items-start lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <h1 className="font-serif text-display-md-mobile md:text-display-lg text-primary tracking-tight">
                {itinerary.title}
              </h1>
              <p className="text-body-lg text-on-surface-variant leading-relaxed">
                {itinerary.overallExplanation}
              </p>
            </div>

            {/* Action Toolbar */}
            <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
              <button
                type="button"
                onClick={handleSaveTrip}
                disabled={saving}
                className={cn(
                  "inline-flex items-center justify-center gap-2 h-11 px-4 rounded-md border text-label-lg transition-colors",
                  isSaved
                    ? "bg-[#ECFDF5] text-[#047857] border-[#10B981]/30"
                    : "bg-surface-container-lowest text-primary border-primary/20 hover:bg-surface-container"
                )}
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : isSaved ? (
                  <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Bookmark className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{isSaved ? "Saved" : "Save Trip"}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-md bg-surface-container-lowest text-primary border border-primary/20 hover:bg-surface-container transition-colors text-label-lg"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span aria-live="polite">{copiedLink ? "Link Copied" : "Share"}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-md bg-surface-container-lowest text-primary border border-primary/20 hover:bg-surface-container transition-colors text-label-lg"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>Print Trip</span>
              </button>

              {isSaved &&
                (confirmDelete ? (
                  <div className="inline-flex items-center gap-1.5 h-11 px-2.5 rounded-md bg-[#FDECE9] border border-error/30">
                    <button
                      type="button"
                      onClick={handleDeleteTrip}
                      disabled={deleting}
                      className="px-3 py-1 rounded bg-error text-white text-label-md hover:opacity-90 disabled:opacity-60"
                    >
                      {deleting ? "Deleting…" : "Confirm Delete"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2.5 py-1 rounded bg-surface-container-lowest text-primary text-label-md"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    aria-label="Delete saved itinerary"
                    className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-surface-container-lowest text-on-surface-variant hover:text-error border border-primary/20 hover:border-error/35 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                ))}

              <button
                type="button"
                onClick={() => setRescueOpen(true)}
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-md bg-terracotta text-white text-label-lg hover:bg-terracotta-dark transition-colors font-semibold"
              >
                <Zap className="w-4 h-4" aria-hidden="true" />
                <span>Adjust My Trip</span>
              </button>
            </div>
          </div>

          {/* Simple Friendly Plan Mode Banner */}
          {itinerary.mode === "ai" ? (
            <div className="p-4 rounded-lg bg-[#E3F5F2]/80 border border-secondary/25 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-[#0B534F] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-body-sm text-on-surface">
                <strong className="text-[#0B534F]">Suggested Trip Plan:</strong>{" "}
                Customized for your travel preferences and accessibility needs. All destinations and facility statuses are based on verified Sri Lanka records.
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-lg bg-[#FDF5EB] border border-[#B86B14]/35 flex items-start gap-3">
              <Cpu className="w-5 h-5 text-[#7A4406] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-body-sm text-on-surface">
                <strong className="text-[#7A4406]">Standard Trip Plan:</strong>{" "}
                Personalized suggestions are temporarily unavailable. Your accessibility needs, regional grouping, and route order remain protected.
              </div>
            </div>
          )}

          {/* Clean Trip Specification Strip */}
          <dl className="grid grid-cols-2 lg:grid-cols-4 rounded-xl bg-surface-container-lowest border border-primary/12 divide-y sm:divide-y-0 sm:divide-x divide-primary/10 overflow-hidden">
            <div className="p-4">
              <dt className="text-label-caps uppercase text-on-surface-variant font-semibold">
                Trip Duration
              </dt>
              <dd className="font-serif text-headline-sm text-primary mt-1 tabular-nums font-semibold">
                {itinerary.days?.length || 1} {itinerary.days?.length === 1 ? "Day" : "Days"} · {totalStops} {totalStops === 1 ? "Stop" : "Stops"}
              </dd>
              <p className="text-[12px] text-on-surface-variant mt-0.5">
                {profile.preferredRegion || "Multi-region Sri Lanka route"}
              </p>
            </div>

            <div className="p-4">
              <dt className="text-label-caps uppercase text-on-surface-variant font-semibold">
                Estimated Budget
              </dt>
              <dd className="font-serif text-headline-sm text-primary mt-1 font-semibold">
                {BUDGET_TIER_LABELS[profile.budgetTier] || "Moderate Tier"}
              </dd>
              <p className="text-[12px] text-on-surface-variant mt-0.5">
                Estimated local costs per stop
              </p>
            </div>

            <div className="p-4">
              <dt className="text-label-caps uppercase text-on-surface-variant font-semibold">
                Transport
              </dt>
              <dd className="font-serif text-headline-sm text-primary mt-1 font-semibold">
                {formatTransportShort(profile.preferredTransport)}
              </dd>
              <p className="text-[12px] text-on-surface-variant mt-0.5 line-clamp-1">
                {formatTransportOption(profile.preferredTransport)}
              </p>
            </div>

            <div className="p-4">
              <dt className="text-label-caps uppercase text-on-surface-variant font-semibold">
                Accessibility Needs ({profile.requiredAccessibility?.length || 0})
              </dt>
              <dd className="mt-1.5 flex flex-wrap gap-1">
                {profile.requiredAccessibility?.length > 0 ? (
                  profile.requiredAccessibility.map((k) => (
                    <span
                      key={k}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#ECFDF5] text-[#047857] text-[11px] font-semibold"
                    >
                      <ShieldCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                      {ACCESSIBILITY_META[k]?.shortLabel || k}
                    </span>
                  ))
                ) : (
                  <span className="text-body-sm text-on-surface-variant">
                    No specific needs set
                  </span>
                )}
              </dd>
            </div>
          </dl>

          {/* Estimated Trip Budget Summary */}
          <div className="rounded-xl bg-surface-container-lowest border border-primary/12 p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-primary/10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-soft-sage flex items-center justify-center text-primary">
                  <Wallet className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-serif text-[18px] sm:text-[20px] font-semibold text-primary leading-tight">
                    Estimated Trip Budget Breakdown
                  </h2>
                  <p className="text-[13px] text-on-surface-variant mt-0.5">
                    Calculated estimates for activities, local transport, and meals across {budgetBreakdown.daysCount} {budgetBreakdown.daysCount === 1 ? "day" : "days"}.
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="text-label-caps uppercase text-on-surface-variant block">
                  Target Budget ({BUDGET_TIER_LABELS[profile.budgetTier] || "Moderate"})
                </span>
                <span className="font-serif text-headline-sm text-primary font-semibold tabular-nums">
                  ~LKR {budgetBreakdown.userTargetTotal.toLocaleString()}
                </span>
              </div>
            </div>

            {/* 4 Cost Breakdown Columns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-3.5 rounded-lg bg-coconut-white border border-border-subtle space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant block">
                  Sightseeing &amp; Activities
                </span>
                <div className="font-serif text-[18px] font-bold text-primary tabular-nums">
                  LKR {budgetBreakdown.activityMin.toLocaleString()} – {budgetBreakdown.activityMax.toLocaleString()}
                </div>
                <p className="text-[12px] text-on-surface-variant">
                  Entry tickets and local site visits across {totalStops} {totalStops === 1 ? "stop" : "stops"}.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-coconut-white border border-border-subtle space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant block">
                  Transportation ({budgetBreakdown.transportLabel})
                </span>
                <div className="font-serif text-[18px] font-bold text-primary tabular-nums">
                  LKR {budgetBreakdown.transportMin.toLocaleString()} – {budgetBreakdown.transportMax.toLocaleString()}
                </div>
                <p className="text-[12px] text-on-surface-variant">
                  Estimated {formatTransportShort(profile.preferredTransport)} hire or regional fares.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-coconut-white border border-border-subtle space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant block">
                  Food &amp; Refreshments
                </span>
                <div className="font-serif text-[18px] font-bold text-primary tabular-nums">
                  LKR {budgetBreakdown.foodMin.toLocaleString()} – {budgetBreakdown.foodMax.toLocaleString()}
                </div>
                <p className="text-[12px] text-on-surface-variant">
                  Daily local dining and tea stops for {budgetBreakdown.daysCount} {budgetBreakdown.daysCount === 1 ? "day" : "days"}.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-soft-sage border border-primary/20 space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-primary block">
                  Total Estimated Cost
                </span>
                <div className="font-serif text-[18px] font-bold text-primary tabular-nums">
                  LKR {budgetBreakdown.totalMin.toLocaleString()} – {budgetBreakdown.totalMax.toLocaleString()}
                </div>
                <p className="text-[12px] text-secondary font-medium">
                  {budgetBreakdown.isWithinBudget
                    ? "✓ Comfortably within your budget"
                    : "Estimated range for standard plan"}
                </p>
              </div>
            </div>

            {/* Helpful Transparent Note */}
            <div className="p-3.5 rounded-lg bg-warm-sand/40 border border-primary/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[13px] text-on-surface">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-primary">Budget Guidance:</span>
                <span>
                  {budgetBreakdown.isWithinBudget
                    ? `This itinerary fits your ${BUDGET_TIER_LABELS[profile.budgetTier] || "chosen"} budget target with an estimated buffer for personal shopping.`
                    : "Tip: Opting for local tuk-tuks or public trains and visiting open promenades helps keep your travel expenses well within economy limits."}
                </span>
              </div>
              <span className="text-[11px] text-on-surface-variant shrink-0">
                * Travel costs are estimated based on local rates.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SMART TRIP RESCUE: WHAT CHANGED & WHY LEDGER */}
      {activeRescue && (
        <section
          id="rescue-comparison-panel"
          aria-labelledby="rescue-ledger-heading"
          className="w-full px-margin-mobile md:px-margin pt-8"
        >
          <div className="max-w-[1360px] mx-auto">
            <div
              className={cn(
                "rounded-xl bg-surface-container-lowest border border-primary/15 border-l-4 border-l-terracotta overflow-hidden",
                justRescued && "ring-2 ring-terracotta"
              )}
            >
              {/* Ledger Header */}
              <div className="px-6 py-5 bg-[#FAF3EE] border-b border-primary/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 text-label-caps uppercase tracking-widest text-[#9E4E2E] font-semibold">
                      <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                      Trip Adjusted
                    </span>
                    <PlannerModeBadge mode={activeRescue.mode} />
                    {activeRescue.timestamp && (
                      <span className="text-label-md text-on-surface-variant tabular-nums">
                        {formatDateTime(activeRescue.timestamp)}
                      </span>
                    )}
                  </div>
                  <h2
                    id="rescue-ledger-heading"
                    className="font-serif text-headline-sm text-primary"
                  >
                    Trip Updates
                  </h2>
                  <p className="text-body-sm text-on-surface">
                    <strong>Reason:</strong> “{activeRescue.reason}”
                  </p>
                </div>

                {rescueHistory.length > 1 && (
                  <div className="flex items-center gap-2 shrink-0">
                    <label
                      htmlFor="rescue-history-select"
                      className="text-label-md text-on-surface-variant"
                    >
                      Revision:
                    </label>
                    <select
                      id="rescue-history-select"
                      value={selectedRescueIndex}
                      onChange={(e) =>
                        setSelectedRescueIndex(Number(e.target.value))
                      }
                      className="h-10 px-3 rounded-md bg-surface-container-lowest border border-primary/20 text-label-md text-primary font-medium"
                    >
                      {rescueHistory.map((entry, idx) => (
                        <option key={idx} value={idx}>
                          #{idx + 1} · {formatShortDate(entry.timestamp)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* 3-Column Stop Comparison Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-primary/10 border-b border-primary/10">
                {/* Col 1: Removed */}
                <div className="p-5 space-y-2.5 bg-[#FDECE9]/35">
                  <div className="flex items-center justify-between">
                    <span className="text-label-caps uppercase tracking-wider text-[#8C1818] inline-flex items-center gap-1.5 font-semibold">
                      <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Places Removed
                    </span>
                    <span className="text-label-md text-[#8C1818] tabular-nums font-semibold">
                      {activeRescue.removedDestinationIds?.length || 0}
                    </span>
                  </div>
                  {activeRescue.removedDestinationIds?.length > 0 ? (
                    <ul className="space-y-1.5">
                      {activeRescue.removedDestinationIds.map((did) => (
                        <li key={did}>
                          <Link
                            to={`/destinations/${did}`}
                            className="inline-flex items-center gap-1.5 text-label-md text-[#8C1818] hover:underline"
                          >
                            <span>− {formatDestinationName(did, destinationNames)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-body-sm text-on-surface-variant">
                      None — previous places still suit your updated preferences.
                    </p>
                  )}
                </div>

                {/* Col 2: Added */}
                <div className="p-5 space-y-2.5 bg-[#E8F4EE]/45">
                  <div className="flex items-center justify-between">
                    <span className="text-label-caps uppercase tracking-wider text-[#047857] inline-flex items-center gap-1.5 font-semibold">
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Places Added
                    </span>
                    <span className="text-label-md text-[#047857] tabular-nums font-semibold">
                      {activeRescue.addedDestinationIds?.length || 0}
                    </span>
                  </div>
                  {activeRescue.addedDestinationIds?.length > 0 ? (
                    <ul className="space-y-1.5">
                      {activeRescue.addedDestinationIds.map((did) => (
                        <li key={did}>
                          <Link
                            to={`/destinations/${did}`}
                            className="inline-flex items-center gap-1.5 text-label-md text-[#047857] font-semibold hover:underline"
                          >
                            <span>+ {formatDestinationName(did, destinationNames)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-body-sm text-on-surface-variant">
                      No additional stops needed for this duration.
                    </p>
                  )}
                </div>

                {/* Col 3: Retained */}
                <div className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-label-caps uppercase tracking-wider text-primary inline-flex items-center gap-1.5 font-semibold">
                      <ShieldCheck className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
                      Places Kept
                    </span>
                    <span className="text-label-md text-on-surface-variant tabular-nums font-semibold">
                      {activeRescue.keptDestinationIds?.length || 0}
                    </span>
                  </div>
                  {activeRescue.keptDestinationIds?.length > 0 ? (
                    <ul className="space-y-1.5">
                      {activeRescue.keptDestinationIds.map((did) => (
                        <li key={did}>
                          <Link
                            to={`/destinations/${did}`}
                            className="inline-flex items-center gap-1.5 text-label-md text-primary hover:text-secondary hover:underline"
                          >
                            <span>✓ {formatDestinationName(did, destinationNames)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-body-sm text-on-surface-variant">
                      Complete route updated.
                    </p>
                  )}
                </div>
              </div>

              {/* Editorial Summary + Itemized Audit Log */}
              <div className="p-6 space-y-3 bg-ivory/60">
                <p className="text-body-md text-primary leading-relaxed">
                  <strong>Why your trip was adjusted:</strong> {rescueRationale.summary}
                </p>
                {rescueRationale.auditNote && (
                  <p className="text-[12px] text-on-surface-variant">
                    {rescueRationale.auditNote}
                  </p>
                )}
                {activeRescue.whatChanged?.length > 0 && (
                  <ul className="pt-2 border-t border-primary/10 space-y-1.5 text-body-sm text-on-surface">
                    {activeRescue.whatChanged.map((line, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-terracotta font-bold" aria-hidden="true">
                          •
                        </span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* CHRONOLOGICAL DAY-BY-DAY FIELD GUIDE */}
      <section className="w-full px-margin-mobile md:px-margin py-12">
        <div className="max-w-[1360px] mx-auto space-y-8">
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-primary/12">
            <div>
              <p className="text-label-caps uppercase text-secondary tracking-widest font-semibold">
                Your Schedule
              </p>
              <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg text-primary mt-1">
                Day-by-Day Plan
              </h2>
            </div>
            <p className="text-body-sm text-on-surface-variant">
              Stops are arranged in a comfortable regional order.
            </p>
          </header>

          <div className="space-y-10">
            {(itinerary.days || []).map((day, dayIdx) => {
              const primaryStop = day.stops?.[0];
              const mediaOnRight = dayIdx % 2 === 1;
              const isAdaptedDay =
                activeRescue?.addedDestinationIds?.some((did) =>
                  day.stops?.some((s) => s.destinationId === did)
                ) || false;

              return (
                <article
                  key={day.dayNumber}
                  className="bg-surface-container-lowest rounded-xl overflow-hidden border border-primary/12"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    {/* Day Photograph */}
                    <div
                      className={cn(
                        "lg:col-span-4 relative aspect-[16/10] lg:aspect-auto lg:min-h-[320px] bg-surface-container",
                        mediaOnRight ? "order-1 lg:order-2" : "order-1"
                      )}
                    >
                      <DestinationImage
                        destinationId={primaryStop?.destinationId}
                        name={primaryStop?.destinationName || day.theme}
                      />
                      <div className="absolute inset-0 bg-black/40" />

                      <div className="absolute top-4 left-4 flex items-center gap-2">
                        <span className="px-3 py-1 rounded-md bg-primary-container/90 backdrop-blur-sm text-on-primary text-label-caps uppercase tracking-wider tabular-nums">
                          Day {String(day.dayNumber).padStart(2, "0")}
                        </span>
                        {isAdaptedDay && (
                          <span className="px-2.5 py-1 rounded-md bg-terracotta text-white text-label-caps uppercase tracking-wider">
                            Adapted
                          </span>
                        )}
                      </div>

                      {primaryStop && (
                        <div className="absolute bottom-4 left-4 right-4 text-on-primary">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-secondary-fixed block">
                            {day.regionFocus}
                          </span>
                          <span className="font-serif text-[18px] font-semibold leading-snug block">
                            {primaryStop.destinationName}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Day Timeline Spine & Stops */}
                    <div
                      className={cn(
                        "lg:col-span-8 p-6 md:p-8 space-y-6",
                        mediaOnRight ? "order-2 lg:order-1" : "order-2"
                      )}
                    >
                      <div className="pb-4 border-b border-primary/10 flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <span className="text-label-caps uppercase text-secondary tracking-widest">
                            Day {String(day.dayNumber).padStart(2, "0")} · {day.regionFocus}
                          </span>
                          <h3 className="font-serif text-display-md-mobile text-primary mt-0.5">
                            {day.theme}
                          </h3>
                        </div>
                        <span className="text-label-md text-on-surface-variant tabular-nums">
                          {day.stops?.length || 0} {day.stops?.length === 1 ? "stop" : "stops"}
                        </span>
                      </div>

                      {/* Vertical Timeline Rail */}
                      <ol className="relative border-l-2 border-primary/15 ml-2 pl-6 space-y-8">
                        {(day.stops || []).map((stop, stopIdx) => {
                          const shortAccessBadges = (
                            stop.accessibilityConsiderations || []
                          ).filter((n) => n.length <= 58);
                          const longAccessNotes = (
                            stop.accessibilityConsiderations || []
                          ).filter((n) => n.length > 58);

                          return (
                            <li
                              key={`${stop.destinationId}-${stopIdx}`}
                              className="relative space-y-4"
                            >
                              {/* Timeline Node Marker */}
                              <span
                                aria-hidden="true"
                                className="absolute -left-[31px] top-1 w-3.5 h-3.5 rounded-full bg-secondary ring-4 ring-surface-container-lowest"
                              />

                              {/* Stop Header */}
                              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center gap-1 text-label-caps uppercase tracking-wider text-secondary">
                                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                                      {SLOT_LABELS[stop.timeSlot] || stop.timeSlot}
                                    </span>
                                    <DataProvenanceBadge
                                      status={stop.dataVerificationStatus}
                                      isDemoData={
                                        stop.dataVerificationStatus === "simulated_demo"
                                      }
                                    />
                                  </div>

                                  <h4 className="font-serif text-[22px] leading-snug font-semibold text-primary">
                                    <Link
                                      to={`/destinations/${stop.destinationId}`}
                                      className="hover:text-secondary transition-colors inline-flex items-center gap-1.5"
                                    >
                                      <span>{stop.destinationName}</span>
                                      <ArrowRight className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
                                    </Link>
                                  </h4>

                                  <p className="text-label-md text-on-surface-variant inline-flex items-center gap-1">
                                    <MapPin className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                                    {stop.region}
                                  </p>
                                </div>

                                <div className="sm:text-right shrink-0">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant block">
                                    Approximate Cost
                                  </span>
                                  <span className="text-numerical-data text-primary tabular-nums">
                                    {stop.estimatedCostRangeLKR}
                                  </span>
                                </div>
                              </div>

                              {/* Why Selected */}
                              <p className="text-body-sm text-on-surface leading-relaxed bg-ivory p-3.5 rounded-md border border-primary/10">
                                <strong className="text-primary">Why this place suits you:</strong>{" "}
                                {stop.explanation}
                              </p>

                              {/* Activities & Formatted Transport */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                                <div className="space-y-1.5">
                                  <h5 className="text-label-caps uppercase text-on-surface-variant font-semibold">
                                    Things to Do
                                  </h5>
                                  <ul className="space-y-1.5 text-body-sm text-on-surface">
                                    {(stop.suggestedActivities || []).map((act, i) => (
                                      <li key={i} className="flex items-start gap-2">
                                        <CheckCircle2
                                          className="w-4 h-4 text-[#1F6F50] shrink-0 mt-0.5"
                                          aria-hidden="true"
                                        />
                                        <span>{act}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>

                                <div className="space-y-1.5">
                                  <h5 className="text-label-caps uppercase text-on-surface-variant flex items-center gap-1.5 font-semibold">
                                    <Car className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                                    <span>Getting Here</span>
                                  </h5>
                                  <p className="text-body-sm text-on-surface leading-relaxed">
                                    {formatTransportOption(stop.transportOption)}
                                  </p>
                                </div>
                              </div>

                              {/* Accessibility Confirmations (short pills) + Long Field Notes (prose) */}
                              {(shortAccessBadges.length > 0 || longAccessNotes.length > 0) && (
                                <div className="space-y-2 pt-2 border-t border-primary/8">
                                  {shortAccessBadges.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#047857] mr-1">
                                        Available Facilities:
                                      </span>
                                      {shortAccessBadges.map((badge, i) => (
                                        <span
                                          key={i}
                                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#ECFDF5] text-[#047857] border border-[#10B981]/25 text-[12px] font-medium"
                                        >
                                          <ShieldCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                                          <span>{badge}</span>
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                  {longAccessNotes.map((note, i) => (
                                    <p
                                      key={i}
                                      className="text-[13px] text-on-surface-variant leading-relaxed"
                                    >
                                      <strong className="text-primary">Helpful tip:</strong>{" "}
                                      {note}
                                    </p>
                                  ))}
                                </div>
                              )}

                              {/* What Remains Unknown / Verification Flags */}
                              {stop.uncertaintyFlags?.length > 0 && (
                                <div className="p-3 rounded-md bg-[#FDF5EB] border-l-4 border-l-[#B86B14] border border-[#B86B14]/30 space-y-1">
                                  <p className="text-label-caps uppercase text-[#7A4406] flex items-center gap-1.5 font-semibold">
                                    <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    <span>Please Check Before Visiting</span>
                                  </p>
                                  <ul className="space-y-0.5 text-[13px] text-[#7A4406]">
                                    {stop.uncertaintyFlags.map((flag, i) => (
                                      <li key={i}>• {flag}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {/* Official Sources */}
                              {stop.sources?.length > 0 && (
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-on-surface-variant">
                                  <span className="font-semibold uppercase tracking-wider text-[10px]">
                                    Sources:
                                  </span>
                                  {stop.sources.map((src, i) => (
                                    <a
                                      key={i}
                                      href={src.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-secondary hover:text-primary underline"
                                    >
                                      <span>{src.label}</span>
                                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                    </a>
                                  ))}
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contingency Alternatives & Corridor Support */}
      <section className="w-full bg-ivory px-margin-mobile md:px-margin py-12 border-t border-primary/10">
        <div className="max-w-[1360px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left 7 Cols: Held-Back Alternatives + Disclaimers */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="text-label-caps uppercase text-secondary tracking-widest font-semibold">
                Places to Consider
              </p>
              <h2 className="font-serif text-headline-lg-mobile text-primary mt-1">
                Places With Unconfirmed Details
              </h2>
              <p className="text-body-sm text-on-surface-variant mt-1 leading-relaxed">
                These nearby places might suit you, but some accessibility details have not yet been confirmed locally.
              </p>
            </div>

            {itinerary.unverifiedAlternatives?.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {itinerary.unverifiedAlternatives.map((alt) => (
                  <div
                    key={alt.destinationId}
                    className="bg-surface-container-lowest p-5 rounded-xl border border-primary/12 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-label-caps uppercase text-secondary">
                          {alt.region}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#FDF5EB] text-[#7A4406] border border-[#B86B14]/25 text-label-md tabular-nums font-semibold">
                          {alt.matchScore}% Match
                        </span>
                      </div>
                      <Link
                        to={`/destinations/${alt.destinationId}`}
                        className="font-serif text-[19px] font-semibold text-primary hover:text-secondary block leading-snug"
                      >
                        {alt.destinationName}
                      </Link>
                      {alt.unknownAttributes?.length > 0 && (
                        <p className="text-[12px] text-[#7A4406] font-medium">
                          Not confirmed:{" "}
                          {alt.unknownAttributes
                            .map((attr) => ACCESSIBILITY_META[attr]?.shortLabel || attr)
                            .join(", ")}
                        </p>
                      )}
                    </div>
                    <div className="pt-2.5 border-t border-primary/10">
                      <Link
                        to={`/destinations/${alt.destinationId}`}
                        className="text-label-md text-secondary hover:text-primary font-semibold inline-flex items-center gap-1"
                      >
                        <span>View Details</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-5 rounded-lg bg-surface-container-lowest border border-primary/10 text-body-sm text-on-surface-variant">
                No additional places flagged for this route.
              </div>
            )}

            {itinerary.disclaimers?.length > 0 && (
              <div className="p-5 rounded-xl bg-surface-container-lowest border border-primary/10 space-y-2">
                <p className="text-label-caps uppercase text-primary flex items-center gap-1.5 font-semibold">
                  <Info className="w-4 h-4 text-secondary" aria-hidden="true" />
                  <span>Travel &amp; Cost Notes</span>
                </p>
                <ul className="space-y-1 text-body-sm text-on-surface-variant">
                  {itinerary.disclaimers.map((d, i) => (
                    <li key={i}>• {d}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right 5 Cols: Emergency & Local Support */}
          <aside className="lg:col-span-5 bg-surface-container-lowest p-6 rounded-xl border border-primary/12 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <p className="text-label-caps uppercase text-[#8C1818] tracking-widest flex items-center gap-1.5 font-semibold">
                  <Hospital className="w-4 h-4" aria-hidden="true" />
                  <span>Emergency &amp; Local Help</span>
                </p>
                <h3 className="font-serif text-headline-sm text-primary mt-1">
                  Services Near Your Stops
                </h3>
              </div>

              <div className="p-3.5 rounded-lg bg-ivory border border-primary/12 flex items-center justify-between gap-3">
                <div>
                  <p className="text-label-lg text-primary">
                    Suwa Seriya Ambulance · Tourist Police
                  </p>
                  <p className="text-[12px] text-on-surface-variant">
                    24/7 Sri Lanka National Emergency Lines
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                  <a
                    href="tel:1990"
                    className="px-3 py-1.5 rounded bg-primary text-on-primary text-label-md inline-flex items-center gap-1"
                  >
                    <Phone className="w-3.5 h-3.5" aria-hidden="true" /> 1990
                  </a>
                  <a
                    href="tel:1912"
                    className="px-3 py-1.5 rounded bg-secondary text-on-secondary text-label-md"
                  >
                    1912
                  </a>
                </div>
              </div>

              {onRouteServices.length > 0 ? (
                <div className="divide-y divide-primary/10 border-t border-primary/10">
                  {onRouteServices.map((svc) => (
                    <div key={svc.id} className="py-3 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-label-lg text-primary">
                          {svc.name}
                        </span>
                        <DataProvenanceBadge
                          status={svc.verificationStatus}
                          isDemoData={svc.isDemoData}
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <FacilityStatusBadge
                          status={svc.accessibilityConfirmed || "unknown"}
                          compact
                        />
                        <span className="text-[12px] text-on-surface-variant">
                          {svc.region}
                        </span>
                      </div>
                      <p className="text-[13px] text-on-surface-variant leading-snug">
                        {svc.accessibilityNotes}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-body-sm text-on-surface-variant">
                  Explore the Local Services directory for regional hospitals and transfer providers.
                </p>
              )}
            </div>

            <Link
              to="/services"
              className="w-full h-11 rounded-md bg-ivory hover:bg-surface-container text-primary border border-primary/15 text-label-lg transition-colors inline-flex items-center justify-center gap-2 no-print"
            >
              <span>Open Local Services Directory</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </section>

      <SmartTripRescueDialog
        open={rescueOpen}
        onClose={() => setRescueOpen(false)}
        itinerary={itinerary}
        isSaved={isSaved}
        onEnsureSaved={handleSaveTrip}
        onRescueSuccess={handleRescueSuccess}
      />
    </div>
  );
}
