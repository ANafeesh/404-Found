import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Accessibility,
  ArrowRight,
  Bookmark,
  Compass,
  Ear,
  MapPin,
  Ruler,
  Search,
  ShieldCheck,
  Sparkles,
  Train,
  Zap,
} from "lucide-react";
import { api } from "@/lib/api";
import { useTrips } from "@/context/TripsContext";
import { DestinationImage } from "@/components/DestinationImage";
import { DataProvenanceBadge, FacilityStatusBadge } from "@/components/StatusBadge";
import { ACCESSIBILITY_KEYS, REGION_CARDS, getDestinationImage } from "@/lib/constants";
import { formatCostRange } from "@/lib/utils";

export function HomePage() {
  const navigate = useNavigate();
  const { savedTrips, openDrawer } = useTrips();
  const [destinations, setDestinations] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [quickStepFree, setQuickStepFree] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([api.getDestinations(), api.getHealth()]).then(
      ([destRes, healthRes]) => {
        if (!active) return;
        if (destRes.status === "fulfilled") {
          setDestinations(destRes.value.destinations || []);
        } else {
          setLoadError(
            destRes.reason?.message || "Unable to load Sri Lanka destination catalogue."
          );
        }
        if (healthRes.status === "fulfilled") {
          setHealth(healthRes.value);
        }
        setLoading(false);
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const handleQuickExplore = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchTerm.trim()) params.set("q", searchTerm.trim());
    if (quickStepFree) params.set("access", "stepFreeAccess");
    navigate(`/discover${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const featuredDestinations = destinations.slice(0, 4);

  return (
    <div className="flex flex-col w-full">
      {/* Editorial Hero Section on Coconut Ivory (#FAF8F3) */}
      <section className="w-full bg-ivory border-b border-primary/10">
        <div className="max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Editorial Copy + Quick CompassMatch Bar */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-3 py-1 rounded-full bg-primary-container text-on-primary text-label-caps uppercase tracking-wider">
                  CompassMatch Engine
                </span>
                <span className="text-outline text-xs">/</span>
                <span className="text-label-caps text-secondary uppercase tracking-widest">
                  Explore Sri Lanka. Your Way.
                </span>
              </div>

              <h1 className="font-serif text-display-lg-mobile md:text-display-lg text-primary tracking-tight">
                Dignified, Accessibility-First Travel Across Sri Lanka
              </h1>

              <p className="text-body-lg text-on-surface-variant max-w-2xl leading-relaxed">
                CeylonCompass pairs deterministic accessibility screening with tailored itinerary planning and Smart Trip Rescue—transparently distinguishing confirmed facilities, unverified sites, and physical barriers before you travel.
              </p>

              {/* Quick Search & Filter Entry */}
              <form
                onSubmit={handleQuickExplore}
                className="bg-surface-container-lowest p-3 rounded-xl border border-primary/12 shadow-editorial-sm space-y-3"
              >
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search
                      className="w-5 h-5 text-outline absolute left-3.5 top-1/2 -translate-y-1/2"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search Pasikudah, Batticaloa, Polonnaruwa, Ella..."
                      aria-label="Search Sri Lanka destinations"
                      className="w-full h-12 pl-11 pr-4 rounded-lg bg-ivory border border-primary/15 text-body-md text-primary placeholder:text-outline focus:border-lagoon focus:ring-2 focus:ring-lagoon/20 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-12 px-6 rounded-lg bg-primary-container text-on-primary text-label-lg hover:bg-primary transition-colors inline-flex items-center justify-center gap-2 shrink-0"
                  >
                    <span>Explore Matches</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 px-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-body-sm text-on-surface">
                    <input
                      type="checkbox"
                      checked={quickStepFree}
                      onChange={(e) => setQuickStepFree(e.target.checked)}
                      className="w-4 h-4 rounded accent-primary-container"
                    />
                    <span>Prioritize confirmed step-free / wheelchair entry</span>
                  </label>
                  <span className="text-label-md text-secondary tabular-nums">
                    {health?.dataset
                      ? `${health.dataset.destinationsCount} Destinations • ${health.dataset.servicesCount} Local Services`
                      : loading
                        ? "Connecting to CeylonCompass API..."
                        : `${destinations.length} Destinations`}
                  </span>
                </div>
              </form>

              {/* Primary & Secondary Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/planner"
                  className="inline-flex items-center justify-center gap-2.5 h-12 px-6 rounded-lg bg-primary text-on-primary text-label-lg hover:bg-primary-container transition-colors shadow-sm"
                >
                  <Compass className="w-4 h-4 text-secondary-fixed" strokeWidth={1.75} />
                  <span>Plan My Trip</span>
                </Link>

                <Link
                  to="/discover"
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-surface-container-lowest text-primary border border-primary/20 text-label-lg hover:bg-sage/60 transition-colors"
                >
                  <span>Destination Explorer</span>
                </Link>

                <Link
                  to="/services"
                  className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-lg text-secondary hover:bg-surface-container text-label-lg transition-colors"
                >
                  <span>Local Services Directory</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Right Editorial Showcase Collage */}
            <div className="lg:col-span-5 space-y-4">
              <div className="relative rounded-2xl overflow-hidden border border-primary/12 shadow-editorial-md aspect-[4/3] bg-surface-container">
                <DestinationImage
                  destinationId="pasikudah-beach"
                  name="Pasikudah Beach & Coastal Promenade"
                  loading="eager"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-primary/15 to-transparent" />
                <div className="absolute top-4 left-4 flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-surface-container-lowest/95 text-primary text-label-caps uppercase tracking-wider inline-flex items-center gap-1.5 shadow-sm">
                    <ShieldCheck className="w-3.5 h-3.5 text-verified" />
                    Step-Free East Coast
                  </span>
                </div>
                <div className="absolute bottom-4 left-4 right-4 text-on-primary flex items-end justify-between gap-3">
                  <div>
                    <span className="text-label-caps uppercase text-secondary-fixed block">
                      Eastern Province • Batticaloa
                    </span>
                    <h2 className="font-serif text-headline-sm text-on-primary mt-0.5">
                      Pasikudah Beach &amp; Coastal Promenade
                    </h2>
                  </div>
                  <Link
                    to="/destinations/pasikudah-beach"
                    className="shrink-0 px-3.5 py-2 rounded-lg bg-ivory/95 text-primary text-label-md hover:bg-surface-container-lowest transition-colors"
                  >
                    Inspect Audit
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Link
                  to="/destinations/polonnaruwa-ancient-city"
                  className="group relative rounded-xl overflow-hidden border border-primary/12 aspect-[16/10] bg-surface-container"
                >
                  <DestinationImage
                    destinationId="polonnaruwa-ancient-city"
                    name="Ancient City of Polonnaruwa"
                    className="group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-transparent to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 text-on-primary">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-secondary-fixed block">
                      UNESCO Heritage
                    </span>
                    <span className="font-serif text-[16px] font-semibold leading-tight block">
                      Polonnaruwa
                    </span>
                  </div>
                </Link>

                <Link
                  to="/destinations/ella-nine-arch-town"
                  className="group relative rounded-xl overflow-hidden border border-primary/12 aspect-[16/10] bg-surface-container"
                >
                  <DestinationImage
                    destinationId="ella-nine-arch-town"
                    name="Ella Town & Nine Arch Viewpoints"
                    className="group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-transparent to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 text-on-primary">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sand block">
                      Uva Highlands
                    </span>
                    <span className="font-serif text-[16px] font-semibold leading-tight block">
                      Ella &amp; Nine Arch
                    </span>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Saved Trips Banner (only if user has saved itineraries) */}
      {savedTrips.length > 0 && (
        <section className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin pt-8">
          <div className="p-5 rounded-xl bg-surface-container-lowest border border-primary/12 shadow-editorial-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-lg bg-secondary-container/50 text-secondary flex items-center justify-center shrink-0">
                <Bookmark className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div>
                <p className="text-label-caps uppercase text-secondary">
                  Continue Your Journey
                </p>
                <p className="font-serif text-headline-sm text-primary">
                  {savedTrips[0].title}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={openDrawer}
                className="h-10 px-4 rounded-lg bg-ivory border border-primary/15 text-primary text-label-md hover:bg-surface-container transition-colors"
              >
                All Saved ({savedTrips.length})
              </button>
              <Link
                to={`/itineraries/${savedTrips[0].id}`}
                className="h-10 px-4 rounded-lg bg-primary-container text-on-primary text-label-md hover:bg-primary transition-colors inline-flex items-center gap-1.5"
              >
                <span>Open Itinerary</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Curated Destinations Discovery Section */}
      <section className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-14 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-label-caps uppercase text-secondary tracking-widest">
              Audited Sri Lanka Catalogue
            </span>
            <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg text-primary mt-1">
              Featured Destinations &amp; Honest Access Profiles
            </h2>
          </div>
          <Link
            to="/discover"
            className="inline-flex items-center gap-1.5 text-label-lg text-secondary hover:text-primary font-semibold"
          >
            <span>Explore all {destinations.length || 10} destinations with CompassMatch</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-80 rounded-xl bg-surface-container-lowest border border-primary/10 animate-pulse"
              />
            ))}
          </div>
        ) : loadError ? (
          <div className="p-6 rounded-xl bg-error-container/40 border border-error/25 text-on-error-container text-body-sm">
            {loadError}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredDestinations.map((dest) => {
              const confirmedCount = ACCESSIBILITY_KEYS.filter(
                (k) => dest.accessibility?.[k] === "confirmed"
              ).length;
              const imgMeta = getDestinationImage(dest.id);

              return (
                <article
                  key={dest.id}
                  className="bg-surface-container-lowest rounded-xl overflow-hidden border border-primary/12 shadow-editorial-sm hover:shadow-editorial-md hover:border-lagoon/40 transition-all flex flex-col group"
                >
                  <Link
                    to={`/destinations/${dest.id}`}
                    className="relative aspect-[16/10] bg-surface-container overflow-hidden block"
                  >
                    <DestinationImage
                      destinationId={dest.id}
                      name={dest.name}
                      className="group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-primary/65 via-transparent to-transparent" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-tertiary-container/90 text-on-tertiary text-[11px] font-bold uppercase tracking-wider">
                      {dest.region}
                    </span>
                    <span className="absolute bottom-2.5 left-3 text-label-md text-on-primary">
                      {imgMeta.tag}
                    </span>
                  </Link>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <FacilityStatusBadge
                          status={dest.accessibility?.stepFreeAccess || "unknown"}
                          compact
                        />
                        <DataProvenanceBadge
                          status={dest.dataVerificationStatus}
                          isDemoData={dest.isDemoData}
                        />
                      </div>

                      <Link
                        to={`/destinations/${dest.id}`}
                        className="font-serif text-headline-sm text-primary group-hover:text-secondary transition-colors block leading-snug"
                      >
                        {dest.name}
                      </Link>

                      <p className="text-body-sm text-on-surface-variant line-clamp-2">
                        {dest.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-primary/10 flex items-center justify-between text-label-md tabular-nums">
                      <span className="text-on-surface-variant">
                        {confirmedCount}/6 features confirmed
                      </span>
                      <span className="text-primary font-semibold">
                        {formatCostRange(dest.estimatedDailyCostLKR)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Regional Corridors Grid */}
      <section className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin pb-14 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-label-caps uppercase text-secondary tracking-widest">
              Explore By Region
            </span>
            <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg text-primary mt-1">
              Curated Sri Lankan Regions
            </h2>
          </div>
          <p className="text-body-sm text-on-surface-variant max-w-md">
            Jump straight into regional filtering across Eastern Province bays, Polonnaruwa heritage, Uva tea hills, and inland reservoirs.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {REGION_CARDS.map((reg) => (
            <Link
              key={reg.value}
              to={`/discover?region=${encodeURIComponent(reg.value)}`}
              className="group bg-surface-container-lowest rounded-xl overflow-hidden border border-primary/10 shadow-editorial-sm hover:shadow-editorial-md hover:border-lagoon/40 transition-all flex flex-col"
            >
              <div className="h-36 relative overflow-hidden bg-surface-container">
                <img
                  src={reg.image}
                  alt={reg.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-primary-container/90 text-on-primary text-[10px] font-bold uppercase tracking-wider">
                  {reg.badge}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="font-serif text-headline-sm text-primary group-hover:text-secondary transition-colors">
                    {reg.title}
                  </h3>
                  <p className="text-body-sm text-on-surface-variant mt-1">
                    {reg.subtitle}
                  </p>
                </div>
                <div className="pt-2.5 border-t border-primary/10 flex items-center justify-between text-label-md text-secondary">
                  <span>{reg.meta}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Stitch Ground Methodology Strip ("How CeylonCompass Verifies Destinations") */}
      <section className="w-full bg-surface-container-low border-t border-primary/10 py-14">
        <div className="max-w-[1360px] mx-auto px-margin-mobile md:px-margin space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-label-caps uppercase text-secondary tracking-widest">
                Ground Methodology
              </span>
              <h2 className="font-serif text-headline-lg-mobile md:text-headline-lg text-primary mt-1">
                How CeylonCompass Verifies Destinations
              </h2>
            </div>
            <p className="text-body-sm text-on-surface-variant max-w-md">
              Critical accessibility requirements are hard-gated by CompassMatch. A high scenic score never overrides a physical barrier, and unknown attributes are always flagged openly.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-surface-container-lowest p-6 rounded-xl border border-primary/10 shadow-editorial-sm space-y-3">
              <div className="w-11 h-11 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                <Ruler className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <h3 className="font-serif text-headline-sm text-primary">
                Hard Accessibility Gate
              </h3>
              <p className="text-body-sm text-on-surface-variant leading-relaxed">
                Destinations are classified into <strong>Recommended Matches</strong>,{" "}
                <strong>Needs Verification</strong>, and <strong>Incompatible</strong>—blocking sites where required step-free or restroom access is unavailable.
              </p>
            </div>

            <div className="bg-surface-container-lowest p-6 rounded-xl border border-primary/10 shadow-editorial-sm space-y-3">
              <div className="w-11 h-11 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                <Ear className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <h3 className="font-serif text-headline-sm text-primary">
                Sensory &amp; Provenance Honesty
              </h3>
              <p className="text-body-sm text-on-surface-variant leading-relaxed">
                Every record separates confirmed access, unknown attributes, and simulated demo scenarios so travellers always know what requires local confirmation.
              </p>
            </div>

            <div className="bg-surface-container-lowest p-6 rounded-xl border border-primary/10 shadow-editorial-sm space-y-3">
              <div className="w-11 h-11 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                <Zap className="w-5 h-5 text-terracotta" strokeWidth={1.75} />
              </div>
              <h3 className="font-serif text-headline-sm text-primary">
                Smart Trip Rescue
              </h3>
              <p className="text-body-sm text-on-surface-variant leading-relaxed">
                If your mobility needs, budget, duration, or transport change mid-plan, Smart Trip Rescue re-evaluates stops and shows a transparent What Changed &amp; Why comparison.
              </p>
            </div>
          </div>

          {/* Bottom Editorial CTA Card */}
          <div className="p-6 md:p-8 rounded-2xl bg-primary-container text-on-primary flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-secondary-fixed text-label-caps uppercase tracking-widest">
                <Sparkles className="w-4 h-4" />
                <span>Ready to build your route?</span>
              </div>
              <h3 className="font-serif text-headline-lg-mobile md:text-headline-lg text-on-primary">
                Generate a Personalized, Accessibility-Safe Sri Lanka Itinerary
              </h3>
              <p className="text-body-sm text-on-primary/80">
                Choose your days, budget tier, transport mode, and non-negotiable accessibility requirements. Powered by CompassMatch with automatic deterministic fallback.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/planner"
                className="h-12 px-6 rounded-lg bg-terracotta text-white text-label-lg hover:bg-terracotta-dark transition-colors inline-flex items-center gap-2 shadow-sm"
              >
                <Accessibility className="w-4 h-4" />
                <span>Start Trip Planner</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/services"
                className="h-12 px-5 rounded-lg bg-white/10 text-on-primary border border-white/20 text-label-lg hover:bg-white/15 transition-colors inline-flex items-center gap-2"
              >
                <Train className="w-4 h-4" />
                <span>Browse Local Services</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
