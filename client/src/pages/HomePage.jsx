import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bookmark,
  MapPin,
  Search,
  ShieldCheck,
} from "lucide-react";
import { api } from "@/lib/api";
import { useTrips } from "@/context/TripsContext";
import { DestinationImage } from "@/components/DestinationImage";
import { DataProvenanceBadge, FacilityStatusBadge } from "@/components/StatusBadge";
import {
  ACCESSIBILITY_KEYS,
  BUDGET_TIER_LABELS,
  REGION_CARDS,
  getDestinationImage,
} from "@/lib/constants";
import { formatCostRange } from "@/lib/utils";

export function HomePage() {
  const navigate = useNavigate();
  const {
    savedTrips,
    openDrawer,
    travellerProfile,
    updateTravellerProfile,
  } = useTrips();
  const [destinations, setDestinations] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [quickStepFree, setQuickStepFree] = useState(
    (travellerProfile.requiredAccessibility || []).includes("stepFreeAccess")
  );

  const loadHomeData = () => {
    setLoading(true);
    setLoadError(null);
    Promise.allSettled([api.getDestinations(), api.getHealth()]).then(
      ([destRes, healthRes]) => {
        if (destRes.status === "fulfilled") {
          setDestinations(destRes.value.destinations || []);
        } else {
          setLoadError(
            destRes.reason?.message ||
              "Unable to load the Sri Lanka destination catalogue."
          );
        }
        if (healthRes.status === "fulfilled") {
          setHealth(healthRes.value);
        }
        setLoading(false);
      }
    );
  };

  useEffect(() => {
    loadHomeData();
  }, []);

  const handleQuickExplore = (e) => {
    e.preventDefault();
    const current = travellerProfile.requiredAccessibility || [];
    const nextAccess = quickStepFree
      ? Array.from(new Set([...current, "stepFreeAccess"]))
      : current.filter((k) => k !== "stepFreeAccess");
    updateTravellerProfile({ requiredAccessibility: nextAccess });

    const params = new URLSearchParams();
    if (searchTerm.trim()) params.set("q", searchTerm.trim());
    params.set("access", nextAccess.join(","));
    navigate(`/discover?${params.toString()}`);
  };

  const leadDestination = destinations[0];
  const companionDestinations = destinations.slice(1, 4);

  return (
    <div className="flex flex-col w-full">
      {/* Editorial Hero on Coconut Ivory */}
      <section className="w-full bg-ivory border-b border-primary/10">
        <div className="max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left 7 Cols: Grounded Narrative & Search */}
            <div className="lg:col-span-7 space-y-6">
              <p className="text-label-caps uppercase tracking-[0.14em] text-secondary">
                Explore Sri Lanka · Your Way
              </p>

              <h1 className="font-serif text-display-lg-mobile md:text-display-lg text-primary tracking-tight">
                Sri Lanka, Planned Around How You Actually Move
              </h1>

              <p className="text-body-lg text-on-surface-variant max-w-2xl leading-relaxed">
                From the calm shallow bays of Pasikudah to the flat monument avenues of Polonnaruwa, CeylonCompass screens every stop against your physical, sensory, and transit realities—separating confirmed access from unknown terrain before you set out.
              </p>

              {/* Search & Step-Free Entry Bar */}
              <form
                onSubmit={handleQuickExplore}
                className="bg-surface-container-lowest p-3.5 rounded-xl border border-primary/15 space-y-3"
              >
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <label htmlFor="home-destination-search" className="sr-only">
                      Search Sri Lanka destinations
                    </label>
                    <Search
                      className="w-5 h-5 text-outline absolute left-3.5 top-1/2 -translate-y-1/2"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <input
                      id="home-destination-search"
                      type="search"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Pasikudah, Batticaloa Fort, Polonnaruwa, Ella…"
                      className="w-full h-12 pl-11 pr-4 rounded-md bg-ivory border border-primary/15 text-body-md text-primary placeholder:text-outline focus:border-lagoon"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-12 px-6 rounded-md bg-primary-container text-on-primary text-label-lg hover:bg-primary transition-colors inline-flex items-center justify-center gap-2 shrink-0"
                  >
                    <span>Screen Destinations</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-body-sm text-on-surface">
                    <input
                      type="checkbox"
                      checked={quickStepFree}
                      onChange={(e) => setQuickStepFree(e.target.checked)}
                      className="w-4 h-4 rounded accent-primary-container"
                    />
                    <span>Require confirmed step-free / wheelchair entry</span>
                  </label>
                  <span className="text-label-md text-on-surface-variant tabular-nums">
                    {health?.dataset
                      ? `${health.dataset.destinationsCount} audited sites · ${health.dataset.servicesCount} support services`
                      : loading
                        ? "Connecting to catalogue…"
                        : `${destinations.length} audited sites`}
                  </span>
                </div>
              </form>

              {/* Primary CTAs */}
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/planner"
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-md bg-primary text-on-primary text-label-lg hover:bg-primary-container transition-colors"
                >
                  <span>Plan a Tailored Trip</span>
                  <ArrowRight className="w-4 h-4 text-secondary-fixed" aria-hidden="true" />
                </Link>

                <Link
                  to="/discover"
                  className="inline-flex items-center justify-center h-12 px-5 rounded-md bg-surface-container-lowest text-primary border border-primary/20 text-label-lg hover:bg-surface-container transition-colors"
                >
                  Explore All Sites
                </Link>

                <Link
                  to="/services"
                  className="inline-flex items-center gap-1.5 h-12 px-3 text-label-lg text-secondary hover:text-primary transition-colors"
                >
                  <span>Local Services Directory</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Right 5 Cols: Editorial Photography Composition */}
            <div className="lg:col-span-5 space-y-3.5">
              <figure className="relative rounded-xl overflow-hidden border border-primary/12 aspect-[4/3] bg-surface-container m-0">
                <DestinationImage
                  destinationId="pasikudah-beach"
                  name="Pasikudah Beach & Coastal Promenade"
                  loading="eager"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-primary/15 to-transparent" />
                <div className="absolute top-3.5 left-3.5">
                  <span className="px-2.5 py-1 rounded-md bg-surface-container-lowest/95 text-[#14533B] text-label-caps uppercase tracking-wider inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    5/6 Access Features Confirmed
                  </span>
                </div>
                <figcaption className="absolute bottom-3.5 left-4 right-4 text-on-primary flex items-end justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-secondary-fixed block">
                      Eastern Province · Batticaloa
                    </span>
                    <span className="font-serif text-[20px] font-semibold leading-snug block mt-0.5">
                      Pasikudah Bay &amp; Promenade
                    </span>
                  </div>
                  <Link
                    to="/destinations/pasikudah-beach"
                    className="shrink-0 px-3.5 py-2 rounded-md bg-ivory text-primary text-label-md hover:bg-surface-container-lowest transition-colors"
                  >
                    Audit Dossier
                  </Link>
                </figcaption>
              </figure>

              <div className="grid grid-cols-2 gap-3.5">
                <Link
                  to="/destinations/polonnaruwa-ancient-city"
                  className="group relative rounded-lg overflow-hidden border border-primary/12 aspect-[16/10] bg-surface-container"
                >
                  <DestinationImage
                    destinationId="polonnaruwa-ancient-city"
                    name="Ancient City of Polonnaruwa"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-transparent to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 text-on-primary">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-secondary-fixed block">
                      UNESCO Capital
                    </span>
                    <span className="font-serif text-[16px] font-semibold leading-tight block group-hover:underline">
                      Polonnaruwa
                    </span>
                  </div>
                </Link>

                <Link
                  to="/destinations/ella-nine-arch-town"
                  className="group relative rounded-lg overflow-hidden border border-primary/12 aspect-[16/10] bg-surface-container"
                >
                  <DestinationImage
                    destinationId="ella-nine-arch-town"
                    name="Ella Town & Nine Arch Viewpoints"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-transparent to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 text-on-primary">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sand block">
                      Uva Highlands
                    </span>
                    <span className="font-serif text-[16px] font-semibold leading-tight block group-hover:underline">
                      Ella &amp; Nine Arch
                    </span>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Saved Itinerary Bar (only if user has saved itineraries) */}
      {savedTrips.length > 0 && (
        <section className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin pt-8">
          <div className="p-4 sm:p-5 rounded-xl bg-surface-container-lowest border border-primary/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <Bookmark className="w-5 h-5 text-secondary shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-label-caps uppercase text-secondary">
                  Saved Journey Ready
                </p>
                <p className="font-serif text-headline-sm text-primary truncate">
                  {savedTrips[0].title}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={openDrawer}
                className="h-10 px-4 rounded-md bg-ivory border border-primary/15 text-primary text-label-md hover:bg-surface-container transition-colors tabular-nums"
              >
                All Saved ({savedTrips.length})
              </button>
              <Link
                to={`/itineraries/${savedTrips[0].id}`}
                className="h-10 px-4 rounded-md bg-primary-container text-on-primary text-label-md hover:bg-primary transition-colors inline-flex items-center gap-1.5"
              >
                <span>Open Itinerary</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Asymmetric Editorial Feature: Audited Destinations */}
      <section className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-14 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-primary/10">
          <div>
            <p className="text-label-caps uppercase text-secondary tracking-widest">
              Field Dossiers
            </p>
            <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg text-primary mt-1">
              Selected Sri Lankan Sites &amp; Access Realities
            </h2>
          </div>
          <Link
            to="/discover"
            className="inline-flex items-center gap-1.5 text-label-lg text-secondary hover:text-primary font-semibold"
          >
            <span>Compare all {destinations.length || 10} sites in CompassMatch</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 h-96 rounded-xl bg-surface-container-lowest border border-primary/10 animate-pulse" />
            <div className="lg:col-span-6 space-y-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-28 rounded-xl bg-surface-container-lowest border border-primary/10 animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="p-6 rounded-xl bg-[#FDECE9] border border-error/25 text-[#8C1818] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <span className="text-body-sm">{loadError}</span>
            <button
              type="button"
              onClick={loadHomeData}
              className="h-10 px-4 rounded-md bg-primary-container text-on-primary text-label-md shrink-0"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
            {/* Lead Editorial Dossier Card (6 cols) */}
            {leadDestination && (
              <article className="lg:col-span-6 bg-surface-container-lowest rounded-xl overflow-hidden border border-primary/12 flex flex-col justify-between">
                <div>
                  <Link
                    to={`/destinations/${leadDestination.id}`}
                    aria-label={`View audit dossier for ${leadDestination.name}`}
                    className="relative aspect-[16/10] bg-surface-container overflow-hidden block"
                  >
                    <DestinationImage
                      destinationId={leadDestination.id}
                      name={leadDestination.name}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-primary/70 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-on-primary text-label-md">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-secondary-fixed" aria-hidden="true" />
                        {leadDestination.region} · {leadDestination.district}
                      </span>
                      <span className="tabular-nums">
                        {formatCostRange(leadDestination.estimatedDailyCostLKR)}
                      </span>
                    </div>
                  </Link>

                  <div className="p-6 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <FacilityStatusBadge
                        status={leadDestination.accessibility?.stepFreeAccess || "unknown"}
                        compact
                      />
                      <DataProvenanceBadge
                        status={leadDestination.dataVerificationStatus}
                        isDemoData={leadDestination.isDemoData}
                      />
                      <span className="text-label-md text-on-surface-variant">
                        {BUDGET_TIER_LABELS[leadDestination.budgetTier] || leadDestination.budgetTier}
                      </span>
                    </div>

                    <h3 className="font-serif text-[24px] leading-snug font-semibold text-primary">
                      <Link
                        to={`/destinations/${leadDestination.id}`}
                        className="hover:text-secondary transition-colors"
                      >
                        {leadDestination.name}
                      </Link>
                    </h3>

                    <p className="text-body-md text-on-surface-variant leading-relaxed">
                      {leadDestination.description}
                    </p>
                  </div>
                </div>

                <div className="px-6 py-4 bg-ivory border-t border-primary/10 flex items-center justify-between gap-3 text-label-md">
                  <span className="text-on-surface-variant tabular-nums">
                    {
                      ACCESSIBILITY_KEYS.filter(
                        (k) => leadDestination.accessibility?.[k] === "confirmed"
                      ).length
                    }
                    /6 facilities confirmed on record
                  </span>
                  <Link
                    to={`/destinations/${leadDestination.id}`}
                    className="text-secondary hover:text-primary font-semibold inline-flex items-center gap-1"
                  >
                    <span>Read Dossier</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            )}

            {/* Companion Dossier Stack (6 cols — contrasts step-free, unknown, and coastal sites) */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-4">
              {companionDestinations.map((dest) => {
                const confirmedCount = ACCESSIBILITY_KEYS.filter(
                  (k) => dest.accessibility?.[k] === "confirmed"
                ).length;
                const imgMeta = getDestinationImage(dest.id);

                return (
                  <article
                    key={dest.id}
                    className="bg-surface-container-lowest rounded-xl overflow-hidden border border-primary/12 hover:border-primary/25 transition-colors grid grid-cols-1 sm:grid-cols-12 flex-1"
                  >
                    <Link
                      to={`/destinations/${dest.id}`}
                      aria-label={`View audit dossier for ${dest.name}`}
                      className="sm:col-span-4 relative aspect-[16/10] sm:aspect-auto bg-surface-container block overflow-hidden"
                    >
                      <DestinationImage destinationId={dest.id} name={dest.name} />
                    </Link>

                    <div className="sm:col-span-8 p-4 sm:p-5 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <FacilityStatusBadge
                            status={dest.accessibility?.stepFreeAccess || "unknown"}
                            compact
                          />
                          <DataProvenanceBadge
                            status={dest.dataVerificationStatus}
                            isDemoData={dest.isDemoData}
                          />
                        </div>

                        <h3 className="font-serif text-[19px] leading-snug font-semibold text-primary">
                          <Link
                            to={`/destinations/${dest.id}`}
                            className="hover:text-secondary transition-colors"
                          >
                            {dest.name}
                          </Link>
                        </h3>

                        <p className="text-body-sm text-on-surface-variant line-clamp-2">
                          {dest.description}
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-primary/10 flex flex-wrap items-center justify-between gap-2 text-label-md tabular-nums">
                        <span className="text-on-surface-variant">
                          {dest.district} · {confirmedCount}/6 confirmed · {imgMeta.tag}
                        </span>
                        <span className="text-primary font-semibold shrink-0">
                          {formatCostRange(dest.estimatedDailyCostLKR)}
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Architectural Regional Corridors Index (hairline columns, not another card deck) */}
      <section className="w-full bg-ivory border-y border-primary/10 py-14">
        <div className="max-w-[1360px] mx-auto px-margin-mobile md:px-margin space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-label-caps uppercase text-secondary tracking-widest">
                Regional Corridors
              </p>
              <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg text-primary mt-1">
                Four Distinct Topographies
              </h2>
            </div>
            <p className="text-body-sm text-on-surface-variant max-w-md">
              Terrain, monsoon timing, and road gradients shift sharply between Sri Lanka's east coast bays, dry-zone capitals, and central highlands.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-surface-container-lowest rounded-xl border border-primary/12 overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-primary/10">
            {REGION_CARDS.map((reg) => (
              <Link
                key={reg.value}
                to={`/discover?region=${encodeURIComponent(reg.value)}`}
                className="group flex flex-col justify-between hover:bg-ivory/70 transition-colors"
              >
                <div>
                  <div className="aspect-[16/10] w-full overflow-hidden bg-surface-container relative">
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
                  <div className="p-5 space-y-1.5">
                    <h3 className="font-serif text-[19px] font-semibold text-primary group-hover:text-secondary transition-colors leading-snug">
                      {reg.title}
                    </h3>
                    <p className="text-body-sm text-on-surface-variant leading-relaxed">
                      {reg.subtitle}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-5 pt-2 flex items-center justify-between text-label-md text-secondary">
                  <span>{reg.meta}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Three-Column Verification Principles + Editorial Closing Banner */}
      <section className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-14 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2 border-t-2 border-primary pt-4">
            <span className="text-label-caps uppercase tracking-widest text-secondary">
              01 · Hard Accessibility Gate
            </span>
            <h2 className="font-serif text-headline-sm text-primary">
              Safety Before Suitability Score
            </h2>
            <p className="text-body-sm text-on-surface-variant leading-relaxed">
              If a required facility such as step-free entry or an accessible restroom is unavailable, CompassMatch isolates the site under Incompatible—even if its scenery or budget score is high.
            </p>
          </div>

          <div className="space-y-2 border-t-2 border-primary pt-4">
            <span className="text-label-caps uppercase tracking-widest text-secondary">
              02 · Honest Provenance
            </span>
            <h2 className="font-serif text-headline-sm text-primary">
              Unknown Is Never Reported as Confirmed
            </h2>
            <p className="text-body-sm text-on-surface-variant leading-relaxed">
              Unchecked facilities are explicitly flagged for local confirmation, and simulated demonstration scenarios are badged separately from official public references.
            </p>
          </div>

          <div className="space-y-2 border-t-2 border-primary pt-4">
            <span className="text-label-caps uppercase tracking-widest text-secondary">
              03 · Adaptive Re-Routing
            </span>
            <h2 className="font-serif text-headline-sm text-primary">
              Smart Trip Rescue When Plans Shift
            </h2>
            <p className="text-body-sm text-on-surface-variant leading-relaxed">
              Update your mobility needs, budget tier, transport mode, or trip length at any point to re-screen your itinerary and inspect a clear What Changed &amp; Why ledger.
            </p>
          </div>
        </div>

        <div className="p-7 md:p-9 rounded-xl bg-primary-container text-on-primary flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-label-caps uppercase tracking-widest text-secondary-fixed">
              Start Planning
            </p>
            <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg text-on-primary">
              Build Your Sri Lanka Itinerary With CompassMatch
            </h2>
            <p className="text-body-sm text-on-primary/85 leading-relaxed">
              Set your duration, daily budget, transit preference, and required accessibility gates. Generates with Google Gemini when configured, with automatic deterministic fallback.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/planner"
              className="h-12 px-6 rounded-md bg-terracotta text-white text-label-lg hover:bg-terracotta-dark transition-colors inline-flex items-center gap-2"
            >
              <span>Open Trip Planner</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/discover"
              className="h-12 px-5 rounded-md bg-white/10 text-on-primary border border-white/25 text-label-lg hover:bg-white/15 transition-colors inline-flex items-center"
            >
              Browse Explorer
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
