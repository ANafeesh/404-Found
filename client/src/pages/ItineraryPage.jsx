import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Calendar,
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
import { ACCESSIBILITY_META } from "@/lib/constants";
import { cn, formatDateTime, formatShortDate } from "@/lib/utils";

const SLOT_LABELS = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
};

export function ItineraryPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { savedTrips, upsertSavedTrip, removeTrip, updateTravellerProfile } = useTrips();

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

  // Load itinerary from API whenever URL id changes (or use router state on initial navigation)
  useEffect(() => {
    let active = true;
    setConfirmDelete(false);
    const fromState =
      location.state?.itinerary?.id === id ? location.state.itinerary : null;

    if (fromState) {
      setItinerary(fromState);
      setIsSaved(Boolean(location.state?.saved));
      setLoading(false);
      return;
    }

    setLoading(true);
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
        setError(err.message || "Could not find this saved itinerary.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // Intentionally keyed only by route id so saving/rescuing never reverts to stale router state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Keep saved badge synced once savedTrips loads asynchronously
  useEffect(() => {
    if (savedTrips.some((t) => t.id === id)) {
      setIsSaved(true);
    }
  }, [savedTrips, id]);

  // Fetch local services to display on-route support linked to itinerary stops
  useEffect(() => {
    let active = true;
    api
      .getServices()
      .then((res) => {
        if (active) setAllServices(res.services || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Keep rescue history index pointed at latest rescue entry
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
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Fallback noop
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
      <div className="max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-24 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-secondary" />
        <p className="text-body-md text-on-surface-variant">
          Loading your CeylonCompass itinerary...
        </p>
      </div>
    );
  }

  if (error || !itinerary) {
    return (
      <div className="max-w-2xl mx-auto px-margin-mobile py-20 text-center">
        <div className="p-8 rounded-2xl bg-surface-container-lowest border border-error/25 shadow-editorial-sm space-y-4">
          <AlertTriangle className="w-10 h-10 text-error mx-auto" />
          <h1 className="font-serif text-headline-lg text-primary">
            Itinerary Unavailable
          </h1>
          <p className="text-body-md text-on-surface-variant">
            {error || "This itinerary could not be found."}
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link
              to="/planner"
              className="h-11 px-5 rounded-lg bg-primary-container text-on-primary text-label-lg inline-flex items-center gap-2"
            >
              <span>Create a New Itinerary</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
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

  return (
    <div className="flex flex-col w-full">
      {/* Top Trip Editorial Summary & Accessibility Deck (Stitch Screen 3) */}
      <section className="w-full bg-ivory px-margin-mobile md:px-margin py-space-xl border-b border-primary/10">
        <div className="max-w-[1360px] mx-auto flex flex-col gap-6">
          {/* Overline Metadata & Generation Status */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Link
                to="/planner"
                className="inline-flex items-center gap-1 text-label-md text-secondary hover:text-primary mr-2 no-print"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Planner</span>
              </Link>
              <PlannerModeBadge mode={itinerary.mode} />
              <span className="text-on-surface-variant text-label-md inline-flex items-center gap-1 tabular-nums">
                <Calendar className="w-4 h-4 text-secondary" />
                {itinerary.days?.length || profile.days || 1} Days • {totalStops} Stops
              </span>
              {itinerary.updatedAt && (
                <span className="text-outline text-label-md">
                  Updated {formatShortDate(itinerary.updatedAt)}
                </span>
              )}
            </div>

            {isSaved && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-verified-tint text-verified border border-verified/20 text-label-caps uppercase">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Saved to My Trips
              </span>
            )}
          </div>

          {/* Fallback Mode Honesty Banner (Required by API_CONTRACT.md) */}
          {itinerary.mode === "fallback" && (
            <div className="p-4 rounded-xl bg-caution-tint border border-caution/30 text-on-surface flex items-start gap-3">
              <Cpu className="w-5 h-5 text-caution shrink-0 mt-0.5" />
              <div className="text-body-sm">
                <strong className="text-caution">
                  Rule-Based Deterministic Generation:
                </strong>{" "}
                This itinerary was generated by CeylonCompass's deterministic CompassMatch engine
                {itinerary.fallbackReason
                  ? ` (${itinerary.fallbackReason})`
                  : " without external AI calls"}
                . All hard accessibility filters and dataset sources remain fully enforced.
              </div>
            </div>
          )}

          {/* Main Headline & Action Toolbar */}
          <div className="flex flex-col lg:flex-row items-start lg:items-end justify-between gap-6">
            <div className="space-y-2 max-w-3xl">
              <h1 className="font-serif text-display-md-mobile md:text-display-lg text-primary tracking-tight">
                {itinerary.title}
              </h1>
              <p className="text-body-lg text-on-surface-variant leading-relaxed">
                {itinerary.overallExplanation}
              </p>
            </div>

            {/* Action Matrix */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0 no-print">
              <button
                type="button"
                onClick={handleSaveTrip}
                disabled={saving}
                className={cn(
                  "inline-flex items-center justify-center gap-2 h-12 px-4 rounded-lg border text-label-lg transition-colors shadow-sm",
                  isSaved
                    ? "bg-verified-tint text-verified border-verified/30 hover:bg-verified-tint/80"
                    : "bg-surface-container-lowest text-primary border-primary/15 hover:bg-surface-variant/40"
                )}
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isSaved ? (
                  <BookmarkCheck className="w-4 h-4" />
                ) : (
                  <Bookmark className="w-4 h-4" />
                )}
                <span>{isSaved ? "Saved" : "Save Trip"}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center justify-center gap-2 h-12 px-4 rounded-lg bg-surface-container-lowest text-primary border border-primary/15 hover:bg-surface-variant/40 transition-colors shadow-sm text-label-lg"
              >
                <Share2 className="w-4 h-4" />
                <span>{copiedLink ? "Link Copied!" : "Share"}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-2 h-12 px-4 rounded-lg bg-surface-container-lowest text-primary border border-primary/15 hover:bg-surface-variant/40 transition-colors shadow-sm text-label-lg"
              >
                <Printer className="w-4 h-4" />
                <span>Print Guide</span>
              </button>

              {isSaved &&
                (confirmDelete ? (
                  <div className="inline-flex items-center gap-1.5 h-12 px-3 rounded-lg bg-error-container/50 border border-error/30">
                    <button
                      type="button"
                      onClick={handleDeleteTrip}
                      disabled={deleting}
                      className="px-3 py-1.5 rounded bg-error text-white text-label-md hover:opacity-90 disabled:opacity-60"
                    >
                      {deleting ? "Deleting..." : "Confirm Delete"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2.5 py-1.5 rounded bg-surface-container-lowest text-primary text-label-md"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    aria-label="Delete saved trip"
                    className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-surface-container-lowest text-outline hover:text-error border border-primary/15 hover:border-error/30 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                ))}

              <button
                type="button"
                onClick={() => setRescueOpen(true)}
                className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-terracotta text-white text-label-lg hover:bg-terracotta-dark transition-all shadow-md"
              >
                <Zap className="w-4 h-4" />
                <span>Smart Trip Rescue</span>
              </button>
            </div>
          </div>

          {/* Logistics & Profile Barometer Bento (Stitch Screen 3) */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
            <div className="p-4 rounded-xl bg-surface-container-lowest border border-primary/10 shadow-sm flex flex-col justify-between">
              <span className="text-label-caps uppercase text-on-surface-variant">
                Duration &amp; Pace
              </span>
              <span className="font-serif text-headline-sm text-primary mt-2 tabular-nums">
                {itinerary.days?.length || 1} Days
              </span>
              <span className="text-body-sm text-on-surface-variant">
                {totalStops} curated stops
              </span>
            </div>

            <div className="p-4 rounded-xl bg-surface-container-lowest border border-primary/10 shadow-sm flex flex-col justify-between">
              <span className="text-label-caps uppercase text-on-surface-variant">
                Budget Tier
              </span>
              <span className="font-serif text-headline-sm text-primary mt-2 capitalize">
                {profile.budgetTier || "Moderate"}
              </span>
              <span className="text-body-sm text-on-surface-variant">
                Approximate LKR per stop
              </span>
            </div>

            <div className="p-4 rounded-xl bg-surface-container-lowest border border-primary/10 shadow-sm flex flex-col justify-between">
              <span className="text-label-caps uppercase text-on-surface-variant">
                Transport Mode
              </span>
              <span className="font-serif text-headline-sm text-primary mt-2 capitalize">
                {(profile.preferredTransport || "tuktuk").replace("_", " ")}
              </span>
              <span className="text-body-sm text-on-surface-variant">
                {profile.preferredRegion || "Multi-region flow"}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-surface-container-lowest border border-primary/10 shadow-sm flex flex-col justify-between">
              <span className="text-label-caps uppercase text-on-surface-variant">
                Hard Access Rules
              </span>
              <span className="font-serif text-headline-sm text-primary mt-2 tabular-nums">
                {profile.requiredAccessibility?.length || 0} Active
              </span>
              <span className="text-body-sm text-on-surface-variant truncate">
                {profile.requiredAccessibility?.length > 0
                  ? profile.requiredAccessibility
                      .map((k) => ACCESSIBILITY_META[k]?.shortLabel || k)
                      .join(", ")
                  : "No strict gates set"}
              </span>
            </div>

            <div className="col-span-2 lg:col-span-1 p-4 rounded-xl bg-primary-container text-on-primary shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-label-caps uppercase text-on-primary-container">
                  Trip Rescue
                </span>
                <Zap className="w-4 h-4 text-secondary-container" />
              </div>
              <span className="font-serif text-headline-sm text-primary-fixed mt-1 tabular-nums">
                {rescueHistory.length === 0
                  ? "Ready"
                  : `${rescueHistory.length} Applied`}
              </span>
              <button
                type="button"
                onClick={() => setRescueOpen(true)}
                className="text-left text-label-md text-secondary-fixed hover:underline mt-1 no-print"
              >
                Adapt requirements →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SMART TRIP RESCUE "WHAT CHANGED & WHY" COMPARISON MODULE (Stitch Screen 3) */}
      {activeRescue && (
        <section
          id="rescue-comparison-panel"
          className="w-full px-margin-mobile md:px-margin pt-6"
        >
          <div className="max-w-[1360px] mx-auto">
            <div
              className={cn(
                "rounded-2xl bg-surface-container-lowest border border-terracotta/35 shadow-editorial-md overflow-hidden transition-all",
                justRescued && "ring-2 ring-terracotta"
              )}
            >
              {/* Rescue Ribbon */}
              <div className="p-5 sm:p-6 bg-gradient-to-r from-[#FAF0EB] via-surface-container-lowest to-ivory border-b border-terracotta/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-terracotta text-white flex items-center justify-center shrink-0 shadow-sm">
                    <Zap className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="font-serif text-headline-sm text-primary">
                        Smart Trip Rescue: What Changed &amp; Why
                      </h2>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-verified-tint text-verified text-label-caps uppercase">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Revised Plan Active
                      </span>
                      <PlannerModeBadge mode={activeRescue.mode} />
                    </div>
                    <p className="text-body-sm text-on-surface-variant mt-1">
                      <strong>Reason:</strong> {activeRescue.reason}
                      {activeRescue.timestamp && (
                        <span className="text-outline ml-2">
                          ({formatDateTime(activeRescue.timestamp)})
                        </span>
                      )}
                    </p>
                  </div>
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
                      className="h-10 px-3 rounded-lg bg-surface-container-low border border-primary/20 text-label-md text-primary"
                    >
                      {rescueHistory.map((entry, idx) => (
                        <option key={idx} value={idx}>
                          Rescue #{idx + 1} — {formatShortDate(entry.timestamp)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Visual Side-by-Side Comparison */}
              <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Column A: Removed / Replaced Stops */}
                <div className="lg:col-span-5 p-4 rounded-xl bg-error-container/25 border border-error/20 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between pb-2 border-b border-error/15">
                      <span className="text-label-caps uppercase text-error font-bold inline-flex items-center gap-1.5">
                        <XCircle className="w-4 h-4" />
                        Removed / Replaced Stops
                      </span>
                      <span className="text-label-md text-outline tabular-nums">
                        {activeRescue.removedDestinationIds?.length || 0} removed
                      </span>
                    </div>

                    {activeRescue.removedDestinationIds?.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {activeRescue.removedDestinationIds.map((did) => (
                          <Link
                            key={did}
                            to={`/destinations/${did}`}
                            className="px-3 py-1 rounded-full bg-surface-container-lowest border border-error/25 text-on-error-container text-label-md hover:underline"
                          >
                            {did.replace(/-/g, " ")}
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="text-body-sm text-on-surface-variant mt-3">
                        No previously scheduled stops needed removal; existing stops remained compatible.
                      </p>
                    )}
                  </div>
                </div>

                {/* Center Connector */}
                <div className="lg:col-span-2 flex flex-col items-center justify-center py-2 gap-1.5">
                  <div className="w-10 h-10 rounded-full bg-secondary text-on-secondary flex items-center justify-center shadow-sm">
                    <ArrowLeftRight className="w-5 h-5" />
                  </div>
                  <span className="text-label-caps uppercase text-on-surface-variant text-center">
                    Re-Evaluated
                  </span>
                  <span className="text-label-md text-secondary tabular-nums">
                    {activeRescue.keptDestinationIds?.length || 0} kept
                  </span>
                </div>

                {/* Column B: Added / Retained Safe Stops */}
                <div className="lg:col-span-5 p-4 rounded-xl bg-verified-tint border border-verified/25 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between pb-2 border-b border-verified/20">
                      <span className="text-label-caps uppercase text-verified font-bold inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        Added &amp; Retained Safe Stops
                      </span>
                      <span className="text-label-md text-verified tabular-nums">
                        {activeRescue.addedDestinationIds?.length || 0} added
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {(activeRescue.addedDestinationIds || []).map((did) => (
                        <Link
                          key={`add-${did}`}
                          to={`/destinations/${did}`}
                          className="px-3 py-1 rounded-full bg-verified text-white text-label-md hover:opacity-90"
                        >
                          + {did.replace(/-/g, " ")}
                        </Link>
                      ))}
                      {(activeRescue.keptDestinationIds || []).map((did) => (
                        <Link
                          key={`keep-${did}`}
                          to={`/destinations/${did}`}
                          className="px-3 py-1 rounded-full bg-surface-container-lowest border border-verified/30 text-verified text-label-md hover:underline"
                        >
                          ✓ {did.replace(/-/g, " ")}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Full Itemized What Changed & Why Explanation */}
                <div className="lg:col-span-12 p-4 rounded-xl bg-ivory border border-primary/10 space-y-2.5">
                  <p className="text-body-sm text-primary">
                    <strong>Why it changed:</strong> {activeRescue.whyChanged}
                  </p>
                  {activeRescue.whatChanged?.length > 0 && (
                    <ul className="space-y-1.5 text-body-sm text-on-surface-variant">
                      {activeRescue.whatChanged.map((line, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-terracotta font-bold">•</span>
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* DAY-BY-DAY TIMELINE STREAM (Stitch Screen 3) */}
      <section className="w-full px-margin-mobile md:px-margin py-space-xl">
        <div className="max-w-[1360px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-3">
            <div>
              <span className="text-label-caps uppercase text-secondary tracking-widest">
                Chronological Field Notes
              </span>
              <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg text-primary mt-1">
                Day-by-Day Travel Sequence
              </h2>
            </div>
            {profile.requiredAccessibility?.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-label-md text-on-surface-variant">
                  Enforced Requirements:
                </span>
                {profile.requiredAccessibility.map((key) => (
                  <span
                    key={key}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container-high text-primary text-label-md"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-secondary" />
                    {ACCESSIBILITY_META[key]?.shortLabel || key}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-10">
            {(itinerary.days || []).map((day, dayIdx) => {
              const primaryStop = day.stops?.[0];
              const mediaOnRight = dayIdx % 2 === 1;
              const isAdaptedStop =
                activeRescue?.addedDestinationIds?.some((did) =>
                  day.stops?.some((s) => s.destinationId === did)
                ) || false;

              return (
                <article
                  key={day.dayNumber}
                  className={cn(
                    "bg-surface-container-lowest rounded-2xl overflow-hidden shadow-editorial-sm border transition-shadow hover:shadow-editorial-md",
                    isAdaptedStop ? "border-2 border-verified/40" : "border-primary/10"
                  )}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    {/* Day Cover Photo */}
                    <div
                      className={cn(
                        "lg:col-span-4 relative min-h-[280px] lg:min-h-full bg-surface-container",
                        mediaOnRight ? "order-1 lg:order-2" : "order-1"
                      )}
                    >
                      <DestinationImage
                        destinationId={primaryStop?.destinationId}
                        name={primaryStop?.destinationName || day.theme}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-primary/70 via-transparent to-transparent" />
                      <div
                        className={cn(
                          "absolute top-4 px-4 py-1 rounded-full text-label-caps uppercase tracking-wider inline-flex items-center gap-1.5",
                          mediaOnRight ? "right-4" : "left-4",
                          isAdaptedStop
                            ? "bg-terracotta text-white"
                            : "bg-primary-container text-on-primary"
                        )}
                      >
                        {isAdaptedStop && <Zap className="w-3.5 h-3.5" />}
                        <span>
                          Day 0{day.dayNumber} • {day.regionFocus}
                        </span>
                      </div>

                      {primaryStop && (
                        <div className="absolute bottom-4 left-4 right-4 p-3 rounded-lg bg-ivory/95 backdrop-blur-md border border-primary/10">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-secondary block">
                            Primary Focus
                          </span>
                          <span className="text-label-md text-primary font-semibold">
                            {primaryStop.destinationName}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Day Content Narrative + Stops */}
                    <div
                      className={cn(
                        "lg:col-span-8 p-6 md:p-8 flex flex-col justify-between gap-6",
                        mediaOnRight ? "order-2 lg:order-1" : "order-2"
                      )}
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-primary/10">
                          <div>
                            <span className="text-label-caps uppercase text-secondary tracking-widest">
                              Day {day.dayNumber} • {day.regionFocus}
                            </span>
                            <h3 className="font-serif text-display-md-mobile text-primary mt-0.5">
                              {day.theme}
                            </h3>
                          </div>
                          {isAdaptedStop && (
                            <span className="px-3 py-1 rounded-full bg-verified-tint text-verified text-label-caps uppercase font-bold">
                              Rescued Stop Included
                            </span>
                          )}
                        </div>

                        {/* Chronological Stops inside this Day */}
                        <div className="mt-5 space-y-5">
                          {(day.stops || []).map((stop, stopIdx) => (
                            <div
                              key={`${stop.destinationId}-${stopIdx}`}
                              className="p-5 rounded-xl bg-surface-container-low border border-primary/8 space-y-4"
                            >
                              {/* Stop Header */}
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-primary-container text-on-primary text-label-caps uppercase">
                                      <Clock className="w-3 h-3" />
                                      {SLOT_LABELS[stop.timeSlot] || stop.timeSlot}
                                    </span>
                                    <DataProvenanceBadge
                                      status={stop.dataVerificationStatus}
                                      isDemoData={
                                        stop.dataVerificationStatus ===
                                        "simulated_demo"
                                      }
                                    />
                                  </div>
                                  <Link
                                    to={`/destinations/${stop.destinationId}`}
                                    className="font-serif text-headline-sm text-primary hover:text-secondary transition-colors inline-flex items-center gap-1.5"
                                  >
                                    <span>{stop.destinationName}</span>
                                    <ArrowRight className="w-4 h-4 text-secondary" />
                                  </Link>
                                  <p className="text-label-md text-on-surface-variant flex items-center gap-1">
                                    <MapPin className="w-3.5 h-3.5 text-secondary" />
                                    {stop.region}
                                  </p>
                                </div>

                                <div className="text-right">
                                  <span className="text-[11px] font-bold uppercase tracking-wider text-outline block">
                                    Est. Cost
                                  </span>
                                  <span className="text-numerical-data text-primary tabular-nums inline-flex items-center gap-1">
                                    <Wallet className="w-3.5 h-3.5 text-secondary" />
                                    {stop.estimatedCostRangeLKR}
                                  </span>
                                </div>
                              </div>

                              {/* Matching Explanation */}
                              <p className="text-body-sm text-on-surface leading-relaxed">
                                <strong className="text-primary">Why selected:</strong>{" "}
                                {stop.explanation}
                              </p>

                              {/* Activities & Transport */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="p-3.5 rounded-lg bg-surface-container-lowest border border-primary/8 space-y-1.5">
                                  <span className="text-label-caps uppercase text-secondary block">
                                    Suggested Activities
                                  </span>
                                  <ul className="space-y-1 text-body-sm text-on-surface">
                                    {(stop.suggestedActivities || []).map(
                                      (act, i) => (
                                        <li key={i} className="flex items-start gap-2">
                                          <CheckCircle2 className="w-4 h-4 text-verified shrink-0 mt-0.5" />
                                          <span>{act}</span>
                                        </li>
                                      )
                                    )}
                                  </ul>
                                </div>

                                <div className="p-3.5 rounded-lg bg-surface-container-lowest border border-primary/8 space-y-1.5">
                                  <span className="text-label-caps uppercase text-secondary flex items-center gap-1">
                                    <Car className="w-3.5 h-3.5" />
                                    Transport Suggestion
                                  </span>
                                  <p className="text-body-sm text-on-surface">
                                    {stop.transportOption}
                                  </p>
                                </div>
                              </div>

                              {/* Accessibility Considerations */}
                              {stop.accessibilityConsiderations?.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-label-caps uppercase text-outline mr-1">
                                    Accessibility Notes:
                                  </span>
                                  {stop.accessibilityConsiderations.map(
                                    (note, i) => (
                                      <span
                                        key={i}
                                        className="px-2.5 py-1 rounded-md bg-verified-tint text-verified text-[12px] font-medium border border-verified/20"
                                      >
                                        {note}
                                      </span>
                                    )
                                  )}
                                </div>
                              )}

                              {/* Uncertainty Flags */}
                              {stop.uncertaintyFlags?.length > 0 && (
                                <div className="p-3 rounded-lg bg-caution-tint border border-caution/25 space-y-1">
                                  <div className="flex items-center gap-1.5 text-caution text-label-caps uppercase">
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                    <span>Verification &amp; Uncertainty Notes</span>
                                  </div>
                                  <ul className="space-y-1 text-[13px] text-on-surface">
                                    {stop.uncertaintyFlags.map((flag, i) => (
                                      <li key={i}>• {flag}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {/* Information Source Links */}
                              {stop.sources?.length > 0 && (
                                <div className="pt-2 border-t border-primary/10 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
                                  <span className="text-label-caps uppercase text-outline">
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
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom Contingency Alternatives & Local Support Grid (Stitch Screen 3) */}
      <section className="w-full bg-ivory px-margin-mobile md:px-margin py-space-xl border-t border-primary/10">
        <div className="max-w-[1360px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left 7 Cols: Unverified Alternatives + Disclaimers */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <span className="text-label-caps uppercase text-secondary tracking-widest">
                Contingency &amp; Transparency
              </span>
              <h2 className="font-serif text-headline-lg-mobile text-primary mt-1">
                Unverified Alternatives (Confirm Locally)
              </h2>
              <p className="text-body-sm text-on-surface-variant mt-1">
                These nearby destinations have no confirmed barriers, but one or more required accessibility attributes are marked unknown and were held back from your primary schedule for safety.
              </p>
            </div>

            {itinerary.unverifiedAlternatives?.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {itinerary.unverifiedAlternatives.map((alt) => (
                  <div
                    key={alt.destinationId}
                    className="bg-surface-container-lowest p-5 rounded-xl border border-caution/25 shadow-sm flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-label-caps uppercase text-secondary">
                          {alt.region}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-caution-tint text-caution text-label-md tabular-nums">
                          {alt.matchScore}% Match
                        </span>
                      </div>
                      <Link
                        to={`/destinations/${alt.destinationId}`}
                        className="font-serif text-headline-sm text-primary hover:text-secondary block"
                      >
                        {alt.destinationName}
                      </Link>
                      {alt.unknownAttributes?.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {alt.unknownAttributes.map((attr) => (
                            <span
                              key={attr}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-caution-tint text-caution text-[11px] font-semibold"
                            >
                              <HelpCircle className="w-3 h-3" />
                              {ACCESSIBILITY_META[attr]?.shortLabel || attr}: Unknown
                            </span>
                          ))}
                        </div>
                      )}
                      {alt.warnings?.length > 0 && (
                        <p className="text-[12px] text-on-surface-variant">
                          {alt.warnings[0]}
                        </p>
                      )}
                    </div>
                    <div className="pt-2 border-t border-primary/10">
                      <Link
                        to={`/destinations/${alt.destinationId}`}
                        className="text-label-md text-secondary hover:underline inline-flex items-center gap-1 font-semibold"
                      >
                        <span>Inspect Audit Dossier</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-5 rounded-xl bg-surface-container-lowest border border-primary/10 text-body-sm text-on-surface-variant">
                No unverified alternative destinations were flagged for this itinerary profile.
              </div>
            )}

            {/* Disclaimers */}
            {itinerary.disclaimers?.length > 0 && (
              <div className="p-5 rounded-xl bg-surface-container-lowest border border-primary/10 space-y-2">
                <div className="flex items-center gap-2 text-label-caps uppercase text-primary">
                  <Info className="w-4 h-4 text-secondary" />
                  <span>Important Travel &amp; Data Disclaimers</span>
                </div>
                <ul className="space-y-1.5 text-body-sm text-on-surface-variant">
                  {itinerary.disclaimers.map((d, i) => (
                    <li key={i}>• {d}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right 5 Cols: On-Route Local Services & Emergency Contacts */}
          <div className="lg:col-span-5 bg-surface-container-lowest p-6 rounded-2xl border border-primary/10 shadow-editorial-sm space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2 text-error">
                  <Hospital className="w-4 h-4" />
                  <span className="text-label-caps uppercase tracking-wider">
                    On-Route Local &amp; Medical Support
                  </span>
                </div>
                <h3 className="font-serif text-headline-sm text-primary mt-1">
                  Linked Services Along Your Corridor
                </h3>
              </div>

              {/* Sri Lanka National Emergency Numbers */}
              <div className="p-3.5 rounded-xl bg-surface-container-low flex items-center justify-between gap-3">
                <div>
                  <p className="text-label-lg text-primary">
                    Suwa Seriya Ambulance / Tourist Police
                  </p>
                  <p className="text-body-sm text-on-surface-variant">
                    24/7 National Emergency Dispatch (Sri Lanka)
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href="tel:1990"
                    className="px-3 py-1.5 rounded-md bg-primary text-on-primary text-label-md inline-flex items-center gap-1"
                  >
                    <Phone className="w-3.5 h-3.5" /> 1990
                  </a>
                  <a
                    href="tel:1912"
                    className="px-3 py-1.5 rounded-md bg-secondary text-on-secondary text-label-md inline-flex items-center gap-1"
                  >
                    1912
                  </a>
                </div>
              </div>

              {/* Real Linked Services from API */}
              <div className="space-y-2.5">
                {onRouteServices.map((svc) => (
                  <div
                    key={svc.id}
                    className="p-3.5 rounded-xl bg-ivory border border-primary/10 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-label-lg text-primary">
                        {svc.name}
                      </span>
                      <DataProvenanceBadge
                        status={svc.verificationStatus}
                        isDemoData={svc.isDemoData}
                      />
                    </div>
                    <FacilityStatusBadge
                      status={svc.accessibilityConfirmed || "unknown"}
                      compact
                    />
                    <p className="text-[13px] text-on-surface-variant">
                      {svc.accessibilityNotes}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <Link
              to="/services"
              className="w-full h-11 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary text-label-lg transition-colors inline-flex items-center justify-center gap-2 no-print"
            >
              <span>Browse Full Local Services Directory</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Smart Trip Rescue Slide-Over Dialog */}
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
