import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Car,
  Compass,
  FlaskConical,
  Hospital,
  Loader2,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Utensils,
  Wallet,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  DataProvenanceBadge,
  FacilityStatusBadge,
} from "@/components/StatusBadge";
import { SERVICE_CATEGORIES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const CATEGORY_ICONS = {
  accessible_transport: Car,
  medical_pharmacy: Hospital,
  restroom_reststop: ShieldCheck,
  dining: Utensils,
  guide_rental: Compass,
};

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
        ...(svc.destinationIds || []),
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
      {/* Editorial Header on Coconut Ivory */}
      <section className="w-full bg-ivory border-b border-primary/10 px-margin-mobile md:px-margin py-space-xl">
        <div className="max-w-[1360px] mx-auto space-y-6">
          <div className="flex items-center gap-2 text-on-surface-variant text-label-md tracking-wider uppercase">
            <span className="text-secondary font-bold">CeylonCompass</span>
            <span className="text-outline-variant">/</span>
            <span className="text-primary font-semibold">
              Local Services Directory
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl space-y-2">
              <h1 className="font-serif text-display-lg-mobile md:text-display-lg text-primary tracking-tight">
                On-Route Mobility, Medical &amp; Support Services
              </h1>
              <p className="text-body-lg text-on-surface-variant leading-relaxed">
                Search accessible transfers, public hospitals, step-free rest stops, dining, and local guides across Sri Lanka. Every record clearly separates official public references from simulated demonstration entries and unknown details.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-surface-container-lowest border border-primary/10 shadow-editorial-sm shrink-0 tabular-nums space-y-1">
              <div className="font-serif text-headline-sm text-primary">
                {filteredServices.length}{" "}
                <span className="font-sans text-body-sm text-on-surface-variant font-normal">
                  Listed Services
                </span>
              </div>
              <div className="flex items-center gap-3 text-label-md">
                <span className="text-verified font-semibold">
                  {officialCount} Official Reference
                </span>
                <span className="text-unverified font-semibold">
                  {demoCount} Demo Scenario
                </span>
              </div>
            </div>
          </div>

          {/* Search + Filter Controls */}
          <div className="bg-surface-container-lowest p-4 rounded-xl border border-primary/12 shadow-editorial-sm space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-6 relative">
                <Search className="w-5 h-5 text-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search hospital, van, Pasikudah, Batticaloa, restroom..."
                  aria-label="Search local services"
                  className="w-full h-12 pl-11 pr-9 rounded-lg bg-ivory border border-primary/15 text-body-md text-primary placeholder:text-outline focus:border-lagoon focus:ring-2 focus:ring-lagoon/20 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-primary"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="md:col-span-3">
                <select
                  aria-label="Filter by region"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full h-12 px-3.5 rounded-lg bg-ivory border border-primary/15 text-body-sm text-primary focus:border-lagoon focus:ring-2 focus:ring-lagoon/20 focus:outline-none"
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
                <label className="h-12 px-3.5 rounded-lg bg-ivory border border-primary/15 flex items-center gap-2.5 cursor-pointer text-body-sm text-primary">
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

            {/* Category Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleCategoryChange("")}
                className={cn(
                  "h-10 px-4 rounded-full text-label-md border transition-colors",
                  category === ""
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-ivory text-on-surface-variant border-primary/15 hover:bg-surface-container"
                )}
              >
                All Categories
              </button>

              {SERVICE_CATEGORIES.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.value] || Compass;
                const active = category === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => handleCategoryChange(cat.value)}
                    aria-pressed={active}
                    className={cn(
                      "h-10 px-4 rounded-full text-label-md border transition-colors inline-flex items-center gap-1.5",
                      active
                        ? "bg-primary-container text-on-primary border-primary-container"
                        : "bg-ivory text-on-surface-variant border-primary/15 hover:bg-surface-container"
                    )}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Transparency Banner */}
          <div className="p-4 rounded-xl bg-unverified-tint border border-unverified/25 flex items-start gap-3 text-body-sm text-on-surface">
            <FlaskConical className="w-5 h-5 text-unverified shrink-0 mt-0.5" />
            <p>
              <strong>Directory Provenance Policy:</strong> Entries marked{" "}
              <strong className="text-unverified">Demo Scenario</strong> represent realistic regional service models for demonstration and must be confirmed with licensed local operators. Public hospital entries are{" "}
              <strong className="text-verified">Official References</strong> whose internal ward accessibility remains{" "}
              <strong className="text-caution">Unknown</strong> until physically audited.
            </p>
          </div>
        </div>
      </section>

      {/* Services Grid */}
      <section className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-space-xl">
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-error-container/50 border border-error/25 text-on-error-container flex items-center justify-between gap-4">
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
          <div className="py-16 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-7 h-7 animate-spin text-secondary" />
            <p className="text-body-sm text-on-surface-variant">
              Loading local services...
            </p>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="p-12 text-center bg-surface-container-lowest rounded-2xl border border-primary/10 space-y-3">
            <AlertTriangle className="w-8 h-8 text-caution mx-auto" />
            <h2 className="font-serif text-headline-sm text-primary">
              No services match these filters
            </h2>
            <p className="text-body-sm text-on-surface-variant">
              Try turning off Confirmed Accessible Only or clearing your search query to view reference records with unverified accessibility.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="h-11 px-5 rounded-lg bg-primary-container text-on-primary text-label-lg"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((svc) => {
              const catMeta = SERVICE_CATEGORIES.find(
                (c) => c.value === svc.category
              );
              const Icon = CATEGORY_ICONS[svc.category] || Compass;

              return (
                <article
                  key={svc.id}
                  className="bg-surface-container-lowest rounded-xl p-6 border border-primary/12 shadow-editorial-sm hover:shadow-editorial-md hover:border-lagoon/40 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-container text-primary text-label-caps uppercase">
                        <Icon className="w-3.5 h-3.5 text-secondary" />
                        {catMeta?.label || svc.category}
                      </span>
                      <DataProvenanceBadge
                        status={svc.verificationStatus}
                        isDemoData={svc.isDemoData}
                      />
                    </div>

                    <div>
                      <h2 className="font-serif text-headline-sm text-primary leading-snug">
                        {svc.name}
                      </h2>
                      <p className="text-label-md text-secondary flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5" />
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
                      <div className="flex items-start gap-2">
                        <Phone className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                        <span>{svc.contactInfo}</span>
                      </div>
                      <div className="flex items-start gap-2 text-on-surface-variant">
                        <Wallet className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                        <span>{svc.estimatedCostNote}</span>
                      </div>
                    </div>

                    {svc.destinationIds?.length > 0 && (
                      <div className="pt-2 border-t border-primary/8 space-y-1.5">
                        <span className="text-label-caps uppercase text-outline block">
                          Linked Destinations
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {svc.destinationIds.map((destId) => (
                            <Link
                              key={destId}
                              to={`/destinations/${destId}`}
                              className="px-2.5 py-1 rounded-full bg-ivory border border-primary/15 text-[12px] font-semibold text-primary hover:border-lagoon hover:text-secondary transition-colors capitalize"
                            >
                              {destId.replace(/-/g, " ")}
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
