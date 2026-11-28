import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BookmarkPlus,
  Car,
  Clock,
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
  BUDGET_TIER_LABELS,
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
      <div
        role="status"
        className="max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-24 flex flex-col items-center justify-center gap-3"
      >
        <Loader2 className="w-7 h-7 animate-spin text-secondary" aria-hidden="true" />
        <p className="text-body-md text-on-surface-variant">
          Loading destination audit dossier…
        </p>
      </div>
    );
  }

  if (error || !destination) {
    return (
      <div className="max-w-2xl mx-auto px-margin-mobile py-20 text-center space-y-4">
        <div
          role="alert"
          className="p-8 rounded-xl bg-surface-container-lowest border border-error/25 space-y-3"
        >
          <AlertTriangle className="w-9 h-9 text-error mx-auto" aria-hidden="true" />
          <h1 className="font-serif text-headline-lg text-primary">
            Destination Not Found
          </h1>
          <p className="text-body-md text-on-surface-variant">
            {error || "We could not find an audit record for this destination."}
          </p>
          <Link
            to="/discover"
            className="inline-flex items-center gap-2 h-11 px-5 rounded-md bg-primary-container text-on-primary text-label-lg hover:bg-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Explorer</span>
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
      {/* Editorial Dossier Header on Coconut Ivory */}
      <section className="w-full bg-ivory border-b border-primary/10 px-margin-mobile md:px-margin py-8 lg:py-12">
        <div className="max-w-[1360px] mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/discover"
              className="inline-flex items-center gap-1.5 text-label-lg text-secondary hover:text-primary transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Explorer</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <DataProvenanceBadge
                status={destination.dataVerificationStatus}
                isDemoData={destination.isDemoData}
              />
              <span className="px-2.5 py-0.5 rounded bg-surface-container text-primary text-label-md">
                {BUDGET_TIER_LABELS[destination.budgetTier] || destination.budgetTier}
              </span>
            </div>
          </div>

          {/* Asymmetric Hero Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <p className="flex items-center gap-1.5 text-label-caps uppercase text-secondary tracking-widest">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {destination.region} · {destination.district} District
                </span>
              </p>

              <h1 className="font-serif text-display-md-mobile md:text-display-lg text-primary tracking-tight">
                {destination.name}
              </h1>

              <p className="text-body-lg text-on-surface-variant leading-relaxed">
                {destination.description}
              </p>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {(destination.categories || []).map((cat) => (
                  <span
                    key={cat}
                    className="px-2.5 py-1 rounded bg-surface-container-lowest border border-primary/12 text-label-md text-on-surface-variant capitalize"
                  >
                    {cat}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={handlePlanWithStop}
                  className="h-12 px-6 rounded-md bg-primary-container text-on-primary text-label-lg hover:bg-primary transition-colors inline-flex items-center gap-2"
                >
                  <span>Plan Trip Including This Stop</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => toggleSelectedDestination(destination.id)}
                  className={cn(
                    "h-12 px-5 rounded-md text-label-lg border transition-colors inline-flex items-center gap-2",
                    isSelected
                      ? "bg-[#E8F4EE] text-[#14533B] border-[#1F6F50]/30"
                      : "bg-surface-container-lowest text-primary border-primary/20 hover:bg-surface-container"
                  )}
                >
                  {isSelected ? (
                    <>
                      <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                      <span>Shortlisted for Trip</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-4 h-4" aria-hidden="true" />
                      <span>Shortlist for Trip</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <figure className="lg:col-span-5 m-0">
              <div className="relative rounded-xl overflow-hidden border border-primary/12 aspect-[16/10] bg-surface-container">
                <DestinationImage
                  destinationId={destination.id}
                  name={destination.name}
                  loading="eager"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary/70 via-transparent to-transparent" />
                <figcaption className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-on-primary text-label-md">
                  <span>{imgMeta.tag}</span>
                  {destination.coordinates && (
                    <span className="tabular-nums opacity-95">
                      {destination.coordinates.lat.toFixed(4)}° N,{" "}
                      {destination.coordinates.lng.toFixed(4)}° E
                    </span>
                  )}
                </figcaption>
              </div>
            </figure>
          </div>

          {destination.isDemoData && (
            <div className="p-4 rounded-lg bg-[#EEF2F1] border border-[#5A6A68]/25 flex items-start gap-3 text-body-sm text-on-surface">
              <Info className="w-5 h-5 text-[#3B4A48] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong className="text-primary">Demo Scenario Notice:</strong>{" "}
                This dossier includes simulated accessibility modeling for demonstration purposes. Confirm specific property ramps, doorway widths, and washroom access directly before arrival.
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Dossier Body */}
      <section className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 8 Cols: Architectural Accessibility Ledger + Highlights + Sources */}
          <div className="lg:col-span-8 space-y-8">
            {/* Architectural Accessibility Audit Ledger */}
            <div className="bg-surface-container-lowest rounded-xl border border-primary/12 overflow-hidden">
              <div className="p-6 md:p-7 border-b border-primary/10 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <p className="text-label-caps uppercase text-secondary tracking-widest">
                      Six-Point Facility Ledger
                    </p>
                    <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg text-primary mt-1">
                      Accessibility &amp; Terrain Status
                    </h2>
                  </div>
                  <div className="flex items-center gap-3 text-label-md tabular-nums">
                    <span className="text-[#14533B] font-semibold">
                      {confirmedCount} Confirmed
                    </span>
                    <span className="text-[#7A4406] font-semibold">
                      {unknownCount} Unknown
                    </span>
                    <span className="text-[#8C1818] font-semibold">
                      {unavailableCount} Unavailable
                    </span>
                  </div>
                </div>

                {/* 6-Segment Visual Summary Bar */}
                <div
                  className="h-2 w-full rounded-full bg-surface-container overflow-hidden flex gap-0.5"
                  aria-hidden="true"
                >
                  {confirmedCount > 0 && (
                    <div
                      className="bg-[#1F6F50] h-full"
                      style={{ width: `${(confirmedCount / 6) * 100}%` }}
                    />
                  )}
                  {unknownCount > 0 && (
                    <div
                      className="bg-[#B86B14] h-full"
                      style={{ width: `${(unknownCount / 6) * 100}%` }}
                    />
                  )}
                  {unavailableCount > 0 && (
                    <div
                      className="bg-error h-full"
                      style={{ width: `${(unavailableCount / 6) * 100}%` }}
                    />
                  )}
                </div>
              </div>

              <div className="divide-y divide-primary/10">
                {ACCESSIBILITY_KEYS.map((key) => {
                  const meta = ACCESSIBILITY_META[key];
                  const status = destination.accessibility?.[key] || "unknown";
                  return (
                    <div
                      key={key}
                      className="p-5 md:px-7 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-ivory/50 transition-colors"
                    >
                      <div className="space-y-0.5 max-w-xl">
                        <h3 className="text-label-lg text-primary">
                          {meta.label}
                        </h3>
                        <p className="text-body-sm text-on-surface-variant">
                          {meta.description}
                        </p>
                      </div>
                      <div className="shrink-0">
                        <FacilityStatusBadge status={status} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {destination.accessibility?.notes && (
                <div className="p-6 md:px-7 bg-ivory border-t border-primary/10 space-y-1.5">
                  <p className="text-label-caps uppercase text-primary flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-secondary" aria-hidden="true" />
                    <span>Field Audit Notes</span>
                  </p>
                  <p className="text-body-sm text-on-surface leading-relaxed">
                    {destination.accessibility.notes}
                  </p>
                </div>
              )}
            </div>

            {/* Editorial Numbered Highlights */}
            {destination.highlights?.length > 0 && (
              <div className="bg-surface-container-lowest rounded-xl p-6 md:p-7 border border-primary/12 space-y-4">
                <div>
                  <p className="text-label-caps uppercase text-secondary tracking-widest">
                    On-Site Experience
                  </p>
                  <h2 className="font-serif text-headline-lg-mobile text-primary mt-1">
                    Site Highlights
                  </h2>
                </div>
                <ol className="divide-y divide-primary/10">
                  {destination.highlights.map((hl, idx) => (
                    <li
                      key={idx}
                      className="py-3.5 first:pt-1 last:pb-0 flex items-baseline gap-4 text-body-md text-on-surface"
                    >
                      <span className="font-serif text-[18px] font-semibold text-secondary tabular-nums shrink-0">
                        0{idx + 1}
                      </span>
                      <span>{hl}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Official Information Sources */}
            <div className="bg-surface-container-lowest rounded-xl p-6 md:p-7 border border-primary/12 space-y-4">
              <div>
                <p className="text-label-caps uppercase text-secondary tracking-widest">
                  Provenance &amp; References
                </p>
                <h2 className="font-serif text-headline-lg-mobile text-primary mt-1">
                  Information Sources
                </h2>
              </div>
              {destination.sources?.length > 0 ? (
                <div className="divide-y divide-primary/10 border-t border-primary/10">
                  {destination.sources.map((src, idx) => (
                    <a
                      key={idx}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-3.5 flex items-center justify-between gap-3 hover:text-secondary transition-colors group"
                    >
                      <span className="text-label-lg text-primary group-hover:text-secondary underline">
                        {src.label}
                      </span>
                      <ExternalLink className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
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

          {/* Right 4 Cols: Practical Details + Nearby Services */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-surface-container-lowest rounded-xl p-6 border border-primary/12 space-y-5">
              <h2 className="font-serif text-headline-sm text-primary pb-3 border-b border-primary/10">
                Practical Travel Details
              </h2>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-label-caps uppercase text-on-surface-variant">
                  <Wallet className="w-4 h-4 text-secondary" aria-hidden="true" />
                  <span>Approximate Daily Cost</span>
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

              <div className="pt-4 border-t border-primary/10 space-y-1">
                <div className="flex items-center gap-2 text-label-caps uppercase text-on-surface-variant">
                  <Clock className="w-4 h-4 text-secondary" aria-hidden="true" />
                  <span>Recommended Visit Pace</span>
                </div>
                <p className="text-numerical-data text-primary tabular-nums">
                  Approx. {destination.recommendedDurationHours || 3} hours
                </p>
              </div>

              <div className="pt-4 border-t border-primary/10 space-y-2.5">
                <div className="flex items-center gap-2 text-label-caps uppercase text-on-surface-variant">
                  <Car className="w-4 h-4 text-secondary" aria-hidden="true" />
                  <span>Transport Access</span>
                </div>
                <div className="divide-y divide-primary/10 border border-primary/10 rounded-lg overflow-hidden">
                  {TRANSPORT_MODES.map((mode) => {
                    const supported = (destination.transportAccess || []).includes(
                      mode.value
                    );
                    return (
                      <div
                        key={mode.value}
                        className={cn(
                          "px-3.5 py-2.5 text-body-sm flex items-center justify-between",
                          supported ? "bg-surface-container-lowest text-primary" : "bg-ivory/60 text-on-surface-variant"
                        )}
                      >
                        <span className={supported ? "font-semibold" : ""}>
                          {mode.label}
                        </span>
                        <span
                          className={cn(
                            "text-[11px] font-bold uppercase tracking-wider",
                            supported ? "text-[#14533B]" : "text-on-surface-variant"
                          )}
                        >
                          {supported ? "Available" : "Not Listed"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Nearby Services */}
            <div className="bg-surface-container-lowest rounded-xl p-6 border border-primary/12 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-primary/10">
                <div>
                  <span className="text-label-caps uppercase text-secondary">
                    Local Support
                  </span>
                  <h2 className="font-serif text-headline-sm text-primary">
                    Nearby Services ({nearbyServices.length})
                  </h2>
                </div>
                <Link
                  to="/services"
                  className="text-label-md text-secondary hover:text-primary underline font-semibold"
                >
                  Directory
                </Link>
              </div>

              {nearbyServices.length === 0 ? (
                <p className="text-body-sm text-on-surface-variant">
                  No local support records are linked to this destination.
                </p>
              ) : (
                <div className="divide-y divide-primary/10">
                  {nearbyServices.map((svc) => {
                    const catLabel =
                      SERVICE_CATEGORIES.find((c) => c.value === svc.category)
                        ?.label || svc.category;
                    return (
                      <div key={svc.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                            {catLabel}
                          </span>
                          <DataProvenanceBadge
                            status={svc.verificationStatus}
                            isDemoData={svc.isDemoData}
                          />
                        </div>
                        <h3 className="text-label-lg text-primary leading-snug">
                          {svc.name}
                        </h3>
                        <FacilityStatusBadge
                          status={svc.accessibilityConfirmed || "unknown"}
                          compact
                        />
                        <p className="text-body-sm text-on-surface-variant leading-relaxed">
                          {svc.accessibilityNotes}
                        </p>
                        <p className="flex items-start gap-1.5 text-[12px] text-on-surface-variant">
                          <Phone className="w-3.5 h-3.5 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{svc.contactInfo}</span>
                        </p>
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
