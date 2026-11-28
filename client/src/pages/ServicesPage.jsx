import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  FlaskConical,
  Loader2,
  MapPin,
  Phone,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  DataProvenanceBadge,
  FacilityStatusBadge,
} from "@/components/StatusBadge";
import { SERVICE_CATEGORIES } from "@/lib/constants";
import { cn, formatDestinationName } from "@/lib/utils";

const REGION_FILTERS = [
  "",
  "Eastern Province",
  "North Central Province",
  "Uva Province",
];

export function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [region, setRegion] = useState(searchParams.get("region") || "");
  const [accessibleOnly, setAccessibleOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getServices({
        ...(category ? { category } : {}),
        ...(region ? { region } : {}),
        ...(accessibleOnly ? { accessibleOnly: "true" } : {}),
      });
      setServices(res.services || []);
    } catch (err) {
      setError(err.message || "Could not load local services directory.");
    } finally {
      setLoading(false);
    }
  }, [category, region, accessibleOnly]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const filteredServices = useMemo(() => {
    if (!searchQuery.trim()) return services;
    const q = searchQuery.trim().toLowerCase();
    return services.filter((svc) => {
      const haystack = [
        svc.name,
        svc.region,
        svc.category,
        svc.accessibilityNotes,
        svc.contactInfo,
        svc.estimatedCostNote,
        ...(svc.destinationIds || []).map((id) => formatDestinationName(id)),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [services, searchQuery]);

  const demoCount = filteredServices.filter(
    (s) => s.isDemoData || s.verificationStatus === "simulated_demo"
  ).length;
  const officialCount = filteredServices.length - demoCount;

  const handleCategoryChange = (val) => {
    setCategory(val);
    const next = new URLSearchParams(searchParams);
    if (val) next.set("category", val);
    else next.delete("category");
    setSearchParams(next);
  };

  const resetFilters = () => {
    setCategory("");
    setRegion("");
    setAccessibleOnly(false);
    setSearchQuery("");
    setSearchParams({});
  };

  return (
    <div className="flex flex-col w-full">
      {/* Editorial Header */}
      <section className="w-full bg-ivory border-b border-primary/10 px-margin-mobile md:px-margin py-10">
        <div className="max-w-[1360px] mx-auto space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl space-y-2.5">
              <p className="text-label-caps uppercase tracking-widest text-secondary">
                Local Support Directory
              </p>
              <h1 className="font-serif text-display-lg-mobile md:text-display-lg text-primary tracking-tight">
                On-Route Mobility, Medical &amp; Support Services
              </h1>
              <p className="text-body-lg text-on-surface-variant leading-relaxed">
                Search accessible transfer providers, public hospitals, rest stops, dining, and regional guides across Sri Lanka—with explicit separation between official references, demo models, and unknown details.
              </p>
            </div>

            <div
              aria-live="polite"
              className="p-4 rounded-xl bg-surface-container-lowest border border-primary/12 shrink-0 tabular-nums space-y-1"
            >
              <div className="font-serif text-headline-sm text-primary">
                {filteredServices.length}{" "}
                <span className="font-sans text-body-sm text-on-surface-variant font-normal">
                  {filteredServices.length === 1 ? "service" : "services"} shown
                </span>
              </div>
              <div className="flex items-center gap-3 text-label-md">
                <span className="text-[#14533B] font-semibold">
                  {officialCount} Official Reference
                </span>
                <span className="text-[#3B4A48] font-semibold">
                  {demoCount} Demo Scenario
                </span>
              </div>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="bg-surface-container-lowest p-4 rounded-xl border border-primary/12 space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-6 relative">
                <label htmlFor="services-search-input" className="sr-only">
                  Search local services
                </label>
                <Search
                  className="w-5 h-5 text-outline absolute left-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="services-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search hospital, van, Pasikudah, Batticaloa, restroom…"
                  className="w-full h-11 pl-11 pr-9 rounded-md bg-ivory border border-primary/15 text-body-md text-primary placeholder:text-outline focus:border-lagoon"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear service search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-primary"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="md:col-span-3">
                <label htmlFor="services-region-select" className="sr-only">
                  Filter services by region
                </label>
                <select
                  id="services-region-select"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-md bg-ivory border border-primary/15 text-body-sm text-primary focus:border-lagoon"
                >
                  <option value="">All Regions</option>
                  {REGION_FILTERS.filter(Boolean).map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="h-11 px-3.5 rounded-md bg-ivory border border-primary/15 flex items-center gap-2.5 cursor-pointer text-body-sm text-primary">
                  <input
                    type="checkbox"
                    checked={accessibleOnly}
                    onChange={(e) => setAccessibleOnly(e.target.checked)}
                    className="w-4 h-4 rounded accent-primary"
                  />
                  <span>Confirmed Accessible Only</span>
                </label>
              </div>
            </div>

            {/* Category Tabs */}
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Filter by service category"
            >
              <button
                type="button"
                onClick={() => handleCategoryChange("")}
                aria-pressed={category === ""}
                className={cn(
                  "h-9 px-3.5 rounded-md text-label-md border transition-colors",
                  category === ""
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-ivory text-on-surface-variant border-primary/15 hover:bg-surface-container"
                )}
              >
                All Categories
              </button>

              {SERVICE_CATEGORIES.map((cat) => {
                const active = category === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => handleCategoryChange(cat.value)}
                    aria-pressed={active}
                    className={cn(
                      "h-9 px-3.5 rounded-md text-label-md border transition-colors",
                      active
                        ? "bg-primary-container text-on-primary border-primary-container"
                        : "bg-ivory text-on-surface-variant border-primary/15 hover:bg-surface-container"
                    )}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Provenance Policy */}
          <div className="p-4 rounded-lg bg-[#EEF2F1] border border-[#5A6A68]/25 flex items-start gap-3 text-body-sm text-on-surface">
            <FlaskConical className="w-4 h-4 text-[#3B4A48] shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              <strong>Provenance Policy:</strong> Records labeled{" "}
              <strong>Demo Scenario</strong> model representative regional support options and must be confirmed with licensed local operators. Public hospitals are{" "}
              <strong>Official References</strong> whose internal ward accessibility remains{" "}
              <strong>Unknown</strong> until audited on-site.
            </p>
          </div>
        </div>
      </section>

      {/* Services Directory Listing */}
      <section className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-10">
        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-lg bg-[#FDECE9] border border-error/25 text-[#8C1818] flex items-center justify-between gap-4"
          >
            <span className="text-body-sm">{error}</span>
            <button
              type="button"
              onClick={fetchServices}
              className="text-label-md underline font-semibold"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div
            role="status"
            className="py-16 flex flex-col items-center justify-center gap-3"
          >
            <Loader2 className="w-6 h-6 animate-spin text-secondary" aria-hidden="true" />
            <p className="text-body-sm text-on-surface-variant">
              Loading directory entries…
            </p>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="p-12 text-center bg-surface-container-lowest rounded-xl border border-primary/12 space-y-3">
            <AlertTriangle className="w-7 h-7 text-[#7A4406] mx-auto" aria-hidden="true" />
            <h2 className="font-serif text-headline-sm text-primary">
              No services match these filters
            </h2>
            <p className="text-body-sm text-on-surface-variant">
              Uncheck Confirmed Accessible Only or clear your search query to view public reference records with unknown accessibility.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="h-11 px-5 rounded-md bg-primary-container text-on-primary text-label-lg"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredServices.map((svc) => {
              const catMeta = SERVICE_CATEGORIES.find(
                (c) => c.value === svc.category
              );

              return (
                <article
                  key={svc.id}
                  className="bg-surface-container-lowest rounded-xl p-5 sm:p-6 border border-primary/12 hover:border-primary/25 transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    {/* Single-line Kicker + Provenance */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-label-caps uppercase tracking-wider text-secondary">
                        {catMeta?.label || svc.category}
                      </span>
                      <DataProvenanceBadge
                        status={svc.verificationStatus}
                        isDemoData={svc.isDemoData}
                      />
                    </div>

                    <div>
                      <h2 className="font-serif text-[20px] font-semibold text-primary leading-snug">
                        {svc.name}
                      </h2>
                      <p className="text-label-md text-on-surface-variant inline-flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                        {svc.region}
                      </p>
                    </div>

                    <div>
                      <FacilityStatusBadge
                        status={svc.accessibilityConfirmed || "unknown"}
                      />
                    </div>

                    <p className="text-body-sm text-on-surface-variant leading-relaxed">
                      {svc.accessibilityNotes}
                    </p>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-primary/10">
                    <div className="space-y-1.5 text-[13px] text-on-surface">
                      <p className="flex items-start gap-2">
                        <Phone className="w-3.5 h-3.5 text-secondary shrink-0 mt-1" aria-hidden="true" />
                        <span>{svc.contactInfo}</span>
                      </p>
                      <p className="flex items-start gap-2 text-on-surface-variant">
                        <Wallet className="w-3.5 h-3.5 text-secondary shrink-0 mt-1" aria-hidden="true" />
                        <span>{svc.estimatedCostNote}</span>
                      </p>
                    </div>

                    {svc.destinationIds?.length > 0 && (
                      <div className="pt-2.5 border-t border-primary/8 space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant block">
                          Serves Destinations
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {svc.destinationIds.map((destId) => (
                            <Link
                              key={destId}
                              to={`/destinations/${destId}`}
                              className="px-2.5 py-0.5 rounded bg-ivory border border-primary/15 text-[12px] font-medium text-primary hover:border-lagoon hover:text-secondary transition-colors"
                            >
                              {formatDestinationName(destId)}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
