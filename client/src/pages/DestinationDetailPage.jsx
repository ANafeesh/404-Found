import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  Car,
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Info,
  Loader2,
  MapPin,
  Phone,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { api } from "@/lib/api";
import { useTrips } from "@/context/TripsContext";
import { DestinationImage } from "@/components/DestinationImage";
import {
  DataProvenanceBadge,
  FacilityStatusBadge,
} from "@/components/StatusBadge";
import {
  ACCESSIBILITY_KEYS,
  ACCESSIBILITY_META,
  SERVICE_CATEGORIES,
  TRANSPORT_MODES,
  getDestinationImage,
} from "@/lib/constants";
import { cn, formatCostRange } from "@/lib/utils";

export function DestinationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { selectedDestinationIds, toggleSelectedDestination } = useTrips();

  const [destination, setDestination] = useState(null);
  const [nearbyServices, setNearbyServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .getDestinationById(id)
      .then((res) => {
        if (!active) return;
        setDestination(res.destination);
        setNearbyServices(res.nearbyServices || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Could not load destination details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-24 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-secondary" />
        <p className="text-body-md text-on-surface-variant">
          Loading destination audit dossier...
        </p>
      </div>
    );
  }

  if (error || !destination) {
    return (
      <div className="max-w-2xl mx-auto px-margin-mobile py-20 text-center space-y-4">
        <div className="p-8 rounded-2xl bg-surface-container-lowest border border-error/25 shadow-editorial-sm space-y-3">
          <AlertTriangle className="w-10 h-10 text-error mx-auto" />
          <h1 className="font-serif text-headline-lg text-primary">
            Destination Not Found
          </h1>
          <p className="text-body-md text-on-surface-variant">
            {error || "We could not find an audit record for this destination."}
          </p>
          <Link
            to="/discover"
            className="inline-flex items-center gap-2 h-11 px-5 rounded-lg bg-primary-container text-on-primary text-label-lg hover:bg-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Destination Explorer</span>
          </Link>
        </div>
      </div>
    );
  }

  const isSelected = selectedDestinationIds.includes(destination.id);
  const imgMeta = getDestinationImage(destination.id);
  const confirmedCount = ACCESSIBILITY_KEYS.filter(
    (k) => destination.accessibility?.[k] === "confirmed"
  ).length;
  const unknownCount = ACCESSIBILITY_KEYS.filter(
    (k) => (destination.accessibility?.[k] || "unknown") === "unknown"
  ).length;
  const unavailableCount = ACCESSIBILITY_KEYS.filter(
    (k) => destination.accessibility?.[k] === "unavailable"
  ).length;

  const handlePlanWithStop = () => {
    if (!isSelected) {
      toggleSelectedDestination(destination.id);
    }
    navigate(`/planner?include=${encodeURIComponent(destination.id)}`);
  };

  return (
    <div className="flex flex-col w-full">
      {/* Editorial Top Header & Breadcrumb on Coconut Ivory */}
      <section className="w-full bg-ivory border-b border-primary/10 px-margin-mobile md:px-margin py-8 lg:py-10">
        <div className="max-w-[1360px] mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/discover"
              className="inline-flex items-center gap-1.5 text-label-lg text-secondary hover:text-primary transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Destination Explorer</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <DataProvenanceBadge
                status={destination.dataVerificationStatus}
                isDemoData={destination.isDemoData}
              />
              <span className="px-3 py-1 rounded-full bg-surface-container text-primary text-label-md capitalize">
                {destination.budgetTier} budget tier
              </span>
            </div>
          </div>

          {/* Hero Split Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center gap-2 text-label-caps uppercase text-secondary tracking-widest">
                <MapPin className="w-4 h-4" />
                <span>
                  {destination.region} • {destination.district} District
                </span>
              </div>

              <h1 className="font-serif text-display-md-mobile md:text-display-lg text-primary tracking-tight">
                {destination.name}
              </h1>

              <p className="text-body-lg text-on-surface-variant leading-relaxed">
                {destination.description}
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {(destination.categories || []).map((cat) => (
                  <span
                    key={cat}
                    className="px-3 py-1 rounded-full bg-surface-container-lowest border border-primary/12 text-label-md text-primary capitalize"
                  >
                    {cat}
                  </span>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={handlePlanWithStop}
                  className="h-12 px-6 rounded-lg bg-primary-container text-on-primary text-label-lg hover:bg-primary transition-colors inline-flex items-center gap-2 shadow-sm"
                >
                  <Compass className="w-4 h-4 text-secondary-fixed" />
                  <span>Plan Trip Including This Stop</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => toggleSelectedDestination(destination.id)}
                  className={cn(
                    "h-12 px-5 rounded-lg text-label-lg border transition-colors inline-flex items-center gap-2",
                    isSelected
                      ? "bg-verified-tint text-verified border-verified/30"
                      : "bg-surface-container-lowest text-primary border-primary/20 hover:bg-surface-container"
                  )}
                >
                  {isSelected ? (
                    <>
                      <BookmarkCheck className="w-4 h-4" />
                      <span>Added to Trip Selection</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-4 h-4" />
                      <span>Add to Trip Selection</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative rounded-2xl overflow-hidden border border-primary/12 shadow-editorial-md aspect-[16/11] bg-surface-container">
                <DestinationImage
                  destinationId={destination.id}
                  name={destination.name}
                  loading="eager"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary/65 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-on-primary text-label-md">
                  <span>{imgMeta.tag}</span>
                  {destination.coordinates && (
                    <span className="tabular-nums opacity-90">
                      {destination.coordinates.lat.toFixed(4)}° N,{" "}
                      {destination.coordinates.lng.toFixed(4)}° E
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Demo / Data Honesty Banner */}
          {destination.isDemoData && (
            <div className="p-4 rounded-xl bg-unverified-tint border border-unverified/25 flex items-start gap-3 text-body-sm text-on-surface">
              <Info className="w-5 h-5 text-unverified shrink-0 mt-0.5" />
              <div>
                <strong className="text-primary">Demo Scenario Notice:</strong>{" "}
                This destination includes simulated accessibility modeling for demonstration purposes. Always verify specific property ramps, restrooms, and local conditions directly before travel.
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Audit Content Grid */}
      <section className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-space-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 8 Columns: Accessibility Audit Matrix + Highlights + Sources */}
          <div className="lg:col-span-8 space-y-8">
            {/* Accessibility Facility Matrix */}
            <div className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-primary/10 shadow-editorial-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-primary/10">
                <div>
                  <span className="text-label-caps uppercase text-secondary tracking-widest">
                    Facility Verification Matrix
                  </span>
                  <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg text-primary mt-1">
                    Accessibility &amp; Terrain Status
                  </h2>
                </div>
                <div className="flex items-center gap-3 text-label-md tabular-nums">
                  <span className="text-verified font-semibold">
                    {confirmedCount} Confirmed
                  </span>
                  <span className="text-caution font-semibold">
                    {unknownCount} Unknown
                  </span>
                  <span className="text-error font-semibold">
                    {unavailableCount} Unavailable
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {ACCESSIBILITY_KEYS.map((key) => {
                  const meta = ACCESSIBILITY_META[key];
                  const status = destination.accessibility?.[key] || "unknown";
                  return (
                    <div
                      key={key}
                      className={cn(
                        "p-4 rounded-xl border flex flex-col justify-between gap-3",
                        status === "confirmed"
                          ? "bg-verified-tint/35 border-verified/20"
                          : status === "unavailable"
                            ? "bg-error-container/25 border-error/20"
                            : "bg-caution-tint/40 border-caution/20"
                      )}
                    >
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-sans text-label-lg text-primary">
                            {meta.label}
                          </h3>
                        </div>
                        <p className="text-body-sm text-on-surface-variant">
                          {meta.description}
                        </p>
                      </div>
                      <div>
                        <FacilityStatusBadge status={status} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Field Notes */}
              {destination.accessibility?.notes && (
                <div className="p-4 rounded-xl bg-ivory border border-primary/10 space-y-1.5">
                  <div className="flex items-center gap-2 text-label-caps uppercase text-primary">
                    <ShieldCheck className="w-4 h-4 text-secondary" />
                    <span>Audit &amp; Field Notes</span>
                  </div>
                  <p className="text-body-sm text-on-surface leading-relaxed">
                    {destination.accessibility.notes}
                  </p>
                </div>
              )}
            </div>

            {/* Destination Highlights */}
            {destination.highlights?.length > 0 && (
              <div className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-primary/10 shadow-editorial-sm space-y-4">
                <div>
                  <span className="text-label-caps uppercase text-secondary tracking-widest">
                    Experience Overview
                  </span>
                  <h2 className="font-serif text-headline-lg-mobile text-primary mt-1">
                    Key Highlights
                  </h2>
                </div>
                <ul className="space-y-3">
                  {destination.highlights.map((hl, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 p-3.5 rounded-xl bg-surface-container-low text-body-md text-on-surface"
                    >
                      <CheckCircle2 className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Official Information Sources */}
            <div className="bg-surface-container-lowest rounded-2xl p-6 md:p-8 border border-primary/10 shadow-editorial-sm space-y-4">
              <div>
                <span className="text-label-caps uppercase text-secondary tracking-widest">
                  Provenance &amp; References
                </span>
                <h2 className="font-serif text-headline-lg-mobile text-primary mt-1">
                  Information Sources
                </h2>
              </div>
              {destination.sources?.length > 0 ? (
                <div className="space-y-2.5">
                  {destination.sources.map((src, idx) => (
                    <a
                      key={idx}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3.5 rounded-xl bg-ivory border border-primary/10 hover:border-lagoon/50 flex items-center justify-between gap-3 transition-colors group"
                    >
                      <span className="text-label-lg text-primary group-hover:text-secondary">
                        {src.label}
                      </span>
                      <ExternalLink className="w-4 h-4 text-secondary shrink-0" />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-body-sm text-on-surface-variant">
                  No external reference links stored for this record.
                </p>
              )}
            </div>
          </div>

          {/* Right 4 Columns: Logistics, Transport, Cost, and Nearby Services */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Logistics Summary */}
            <div className="bg-surface-container-lowest rounded-2xl p-6 border border-primary/10 shadow-editorial-sm space-y-5">
              <h2 className="font-serif text-headline-sm text-primary pb-3 border-b border-primary/10">
                Practical Travel Details
              </h2>

              {/* Approximate Cost */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-label-caps uppercase text-outline">
                  <Wallet className="w-4 h-4 text-secondary" />
                  <span>Approximate Daily Cost (LKR)</span>
                </div>
                <p className="font-serif text-headline-sm text-primary tabular-nums">
                  {formatCostRange(destination.estimatedDailyCostLKR)}
                </p>
                {destination.estimatedDailyCostLKR?.note && (
                  <p className="text-body-sm text-on-surface-variant leading-relaxed">
                    {destination.estimatedDailyCostLKR.note}
                  </p>
                )}
              </div>

              {/* Duration */}
              <div className="pt-4 border-t border-primary/10 space-y-1">
                <div className="flex items-center gap-2 text-label-caps uppercase text-outline">
                  <Clock className="w-4 h-4 text-secondary" />
                  <span>Recommended Visit Pace</span>
                </div>
                <p className="text-numerical-data text-primary tabular-nums">
                  Approx. {destination.recommendedDurationHours || 3} hours
                </p>
              </div>

              {/* Supported Transport */}
              <div className="pt-4 border-t border-primary/10 space-y-2.5">
                <div className="flex items-center gap-2 text-label-caps uppercase text-outline">
                  <Car className="w-4 h-4 text-secondary" />
                  <span>Transport Access Options</span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {TRANSPORT_MODES.map((mode) => {
                    const supported = (destination.transportAccess || []).includes(
                      mode.value
                    );
                    return (
                      <div
                        key={mode.value}
                        className={cn(
                          "px-3 py-2 rounded-lg border text-body-sm flex items-center justify-between",
                          supported
                            ? "bg-surface-container-low border-secondary/25 text-primary"
                            : "bg-ivory/60 border-primary/8 text-outline"
                        )}
                      >
                        <span className={supported ? "font-semibold" : ""}>
                          {mode.label}
                        </span>
                        <span
                          className={cn(
                            "text-[11px] font-bold uppercase tracking-wider",
                            supported ? "text-verified" : "text-outline"
                          )}
                        >
                          {supported ? "Listed" : "Not Listed"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Nearby Local Services */}
            <div className="bg-surface-container-lowest rounded-2xl p-6 border border-primary/10 shadow-editorial-sm space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-primary/10">
                <div>
                  <span className="text-label-caps uppercase text-secondary">
                    On-Route Support
                  </span>
                  <h2 className="font-serif text-headline-sm text-primary">
                    Nearby Services ({nearbyServices.length})
                  </h2>
                </div>
                <Link
                  to="/services"
                  className="text-label-md text-secondary hover:underline font-semibold"
                >
                  View All
                </Link>
              </div>

              {nearbyServices.length === 0 ? (
                <p className="text-body-sm text-on-surface-variant">
                  No local support records are currently linked to this destination.
                </p>
              ) : (
                <div className="space-y-3">
                  {nearbyServices.map((svc) => {
                    const catLabel =
                      SERVICE_CATEGORIES.find((c) => c.value === svc.category)
                        ?.label || svc.category;
                    return (
                      <div
                        key={svc.id}
                        className="p-4 rounded-xl bg-ivory border border-primary/10 space-y-2"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                            {catLabel}
                          </span>
                          <DataProvenanceBadge
                            status={svc.verificationStatus}
                            isDemoData={svc.isDemoData}
                          />
                        </div>
                        <h3 className="font-sans text-label-lg text-primary">
                          {svc.name}
                        </h3>
                        <FacilityStatusBadge
                          status={svc.accessibilityConfirmed || "unknown"}
                          compact
                        />
                        <p className="text-body-sm text-on-surface-variant">
                          {svc.accessibilityNotes}
                        </p>
                        <div className="pt-1.5 border-t border-primary/10 flex items-start gap-1.5 text-[12px] text-on-surface-variant">
                          <Phone className="w-3.5 h-3.5 text-secondary shrink-0 mt-0.5" />
                          <span>{svc.contactInfo}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
