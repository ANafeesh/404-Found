import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Compass,
  Eye,
  Filter,
  HelpCircle,
  Loader2,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { useTrips } from "@/context/TripsContext";
import { DestinationImage } from "@/components/DestinationImage";
import {
  DataProvenanceBadge,
  FacilityStatusBadge,
  MatchCategoryBadge,
} from "@/components/StatusBadge";
import { SriLankaMap } from "@/components/SriLankaMap";
import {
  ACCESSIBILITY_KEYS,
  ACCESSIBILITY_META,
  BUDGET_TIERS,
  INTEREST_OPTIONS,
  TRANSPORT_MODES,
  getDestinationImage,
} from "@/lib/constants";
import { cn, formatCostRange } from "@/lib/utils";

const REGION_OPTIONS = [
  { value: "", label: "All Regions" },
  { value: "Eastern Province", label: "Eastern Province (Pasikudah, Batticaloa, Trinco, Ampara)" },
  { value: "North Central Province", label: "North Central (Polonnaruwa UNESCO)" },
  { value: "Uva Province", label: "Uva Highlands (Ella)" },
  { value: "Eastern-Uva Border", label: "Eastern-Uva Border (Gal Oya)" },
];

export function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    selectedDestinationIds,
    toggleSelectedDestination,
    travellerProfile,
    updateTravellerProfile,
    resetTravellerProfile,
  } = useTrips();

  // Sync URL query params into shared traveller profile when explicitly navigated with filters
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");

  useEffect(() => {
    const qParam = searchParams.get("q");
    if (qParam !== null) setSearchQuery(qParam);

    const patch = {};
    const regParam = searchParams.get("region");
    const catParam = searchParams.get("category");
    const budgetParam = searchParams.get("budgetTier");
    const transportParam = searchParams.get("transport");
    const accessParam = searchParams.get("access");

    if (regParam !== null) patch.preferredRegion = regParam;
    if (catParam !== null) patch.interests = catParam.split(",").filter(Boolean);
    if (budgetParam !== null) patch.budgetTier = budgetParam;
    if (transportParam !== null) patch.preferredTransport = transportParam;
    if (accessParam !== null) {
      patch.requiredAccessibility = accessParam
        .split(",")
        .filter((k) => ACCESSIBILITY_KEYS.includes(k));
    }

    if (Object.keys(patch).length > 0) {
      updateTravellerProfile(patch);
    }
  }, [searchParams, updateTravellerProfile]);

  const preferredRegion = travellerProfile.preferredRegion || "";
  const selectedCategories = travellerProfile.interests || [];
  const budgetTier = travellerProfile.budgetTier || "moderate";
  const preferredTransport = travellerProfile.preferredTransport || "accessible_van";
  const requiredAccessibility = travellerProfile.requiredAccessibility || [];

  const setPreferredRegion = (val) => updateTravellerProfile({ preferredRegion: val });
  const setBudgetTier = (val) => updateTravellerProfile({ budgetTier: val });
  const setPreferredTransport = (val) =>
    updateTravellerProfile({ preferredTransport: val });

  const [matchResponse, setMatchResponse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPinId, setSelectedPinId] = useState(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const runMatch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const profile = {
        days: travellerProfile.days || 3,
        budgetTier,
        interests: selectedCategories,
        preferredTransport,
        requiredAccessibility,
        ...(preferredRegion ? { preferredRegion } : {}),
      };
      const res = await api.matchDestinations(profile);
      setMatchResponse(res);
    } catch (err) {
      setError(err.message || "Failed to evaluate destinations with CompassMatch.");
    } finally {
      setLoading(false);
    }
  }, [
    travellerProfile.days,
    budgetTier,
    selectedCategories,
    preferredTransport,
    requiredAccessibility,
    preferredRegion,
  ]);

  useEffect(() => {
    runMatch();
  }, [runMatch]);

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

  const toggleCategory = (cat) => {
    updateTravellerProfile((prev) => {
      const list = prev.interests || [];
      return {
        ...prev,
        interests: list.includes(cat)
          ? list.filter((c) => c !== cat)
          : [...list, cat],
      };
    });
  };

  const resetAllFilters = () => {
    setSearchQuery("");
    resetTravellerProfile();
    setSearchParams({});
  };

  // Apply keyword search & strict region filter (optional narrow) client-side on top of CompassMatch groups
  const filterItem = useCallback(
    (item) => {
      const dest = item.destination || {};
      if (preferredRegion) {
        const reg = preferredRegion.toLowerCase();
        if (!item.region.toLowerCase().includes(reg)) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const haystack = [
          item.destinationName,
          item.region,
          item.district,
          dest.description || "",
          ...(dest.categories || []),
          ...(dest.highlights || []),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    },
    [preferredRegion, searchQuery]
  );

  const grouped = useMemo(() => {
    const compatible = (matchResponse?.compatible || []).filter(filterItem);
    const needsVerification = (matchResponse?.needsVerification || []).filter(
      filterItem
    );
    const incompatible = (matchResponse?.incompatible || []).filter(filterItem);
    return {
      compatible,
      needsVerification,
      incompatible,
      all: [...compatible, ...needsVerification, ...incompatible],
    };
  }, [matchResponse, filterItem]);

  const handleSelectPin = (destId) => {
    setSelectedPinId(destId);
    const el = document.getElementById(`dest-card-${destId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const activeFilterCount =
    requiredAccessibility.length +
    selectedCategories.length +
    (preferredRegion ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const renderFilterControls = () => (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-primary/10">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-secondary" strokeWidth={2} />
          <span className="font-serif text-headline-sm text-primary">
            CompassMatch Filters
          </span>
        </div>
        <button
          type="button"
          onClick={resetAllFilters}
          className="text-label-md text-secondary hover:underline font-semibold"
        >
          Reset All
        </button>
      </div>

      {/* Critical Accessibility Requirements */}
      <div className="space-y-2.5">
        <span className="text-label-caps uppercase tracking-wider text-secondary block">
          Accessibility Requirements (Hard Gate)
        </span>
        <p className="text-[12px] text-on-surface-variant">
          Unavailable facilities block a destination into Incompatible; unknown facilities flag Needs Verification.
        </p>
        <div className="space-y-2 pt-1">
          {ACCESSIBILITY_KEYS.map((key) => {
            const meta = ACCESSIBILITY_META[key];
            const checked = requiredAccessibility.includes(key);
            return (
              <label
                key={key}
                className={cn(
                  "flex items-start gap-2.5 p-2.5 rounded-lg cursor-pointer border transition-colors",
                  checked
                    ? "bg-surface-container-low border-secondary/35"
                    : "bg-ivory/60 border-transparent hover:bg-ivory"
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleAccessibility(key)}
                  className="mt-0.5 w-4 h-4 rounded accent-primary-container shrink-0"
                />
                <span className="text-body-sm text-on-surface leading-snug">
                  {meta.label}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Region Selector */}
      <div className="space-y-2">
        <span className="text-label-caps uppercase tracking-wider text-outline block">
          Provincial Region
        </span>
        <div className="space-y-1 pt-1">
          {REGION_OPTIONS.map((opt) => (
            <label
              key={opt.value || "all"}
              className="flex items-start gap-2.5 py-1.5 px-2 rounded-lg cursor-pointer hover:bg-ivory text-body-sm text-on-surface-variant"
            >
              <input
                type="radio"
                name="discover-region"
                checked={preferredRegion === opt.value}
                onChange={() => setPreferredRegion(opt.value)}
                className="mt-1 accent-primary-container shrink-0"
              />
              <span className={preferredRegion === opt.value ? "text-primary font-semibold" : ""}>
                {opt.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Category / Interest Filter */}
      <div className="space-y-2">
        <span className="text-label-caps uppercase tracking-wider text-outline block">
          Categories &amp; Interests
        </span>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {INTEREST_OPTIONS.map((cat) => {
            const active = selectedCategories.includes(cat.value);
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => toggleCategory(cat.value)}
                aria-pressed={active}
                className={cn(
                  "px-2.5 py-1.5 rounded-full text-label-md border transition-colors inline-flex items-center gap-1",
                  active
                    ? "bg-primary-container text-on-primary border-primary-container"
                    : "bg-ivory text-on-surface-variant border-primary/15 hover:bg-surface-container"
                )}
              >
                {active && <Check className="w-3 h-3" />}
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Transport Mode */}
      <div className="space-y-2">
        <span className="text-label-caps uppercase tracking-wider text-outline block">
          Transport Preference
        </span>
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          {TRANSPORT_MODES.map((mode) => {
            const active = preferredTransport === mode.value;
            return (
              <button
                key={mode.value}
                type="button"
                onClick={() => setPreferredTransport(mode.value)}
                aria-pressed={active}
                className={cn(
                  "py-2 px-2.5 text-center rounded-lg text-label-md border transition-colors",
                  active
                    ? "bg-primary-container text-on-primary border-primary-container"
                    : "bg-ivory text-on-surface-variant border-primary/10 hover:bg-surface-container"
                )}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Budget Preference */}
      <div className="space-y-2">
        <span className="text-label-caps uppercase tracking-wider text-outline block">
          Budget Tier
        </span>
        <div className="grid grid-cols-3 gap-1.5 pt-1">
          {BUDGET_TIERS.map((tier) => {
            const active = budgetTier === tier.value;
            return (
              <button
                key={tier.value}
                type="button"
                onClick={() => setBudgetTier(tier.value)}
                aria-pressed={active}
                className={cn(
                  "py-2 text-center rounded-lg text-label-md border transition-colors",
                  active
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-ivory text-on-surface-variant border-primary/10 hover:bg-surface-container"
                )}
              >
                {tier.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col w-full">
      {/* Editorial Header & Dynamic Search Canvas (Stitch Screen 2) */}
      <section className="w-full bg-ivory border-b border-primary/10 px-margin-mobile md:px-margin py-space-xl">
        <div className="max-w-[1360px] mx-auto flex flex-col gap-6">
          <div className="flex items-center gap-2 text-on-surface-variant text-label-md tracking-wider uppercase">
            <span className="text-secondary font-bold">CeylonCompass</span>
            <span className="text-outline-variant">/</span>
            <span>Destination Intelligence</span>
            <span className="text-outline-variant">/</span>
            <span className="text-primary font-semibold">CompassMatch Explorer</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl space-y-2">
              <h1 className="font-serif text-display-lg-mobile md:text-display-lg text-primary tracking-tight">
                Explore Sri Lanka: Matched to Your Real Journey
              </h1>
              <p className="text-body-lg text-on-surface-variant leading-relaxed">
                Every destination is evaluated deterministically against your mobility, sensory, budget, and transport preferences—grouped transparently into Recommended Matches, Needs Verification, and Incompatible.
              </p>
            </div>

            {/* Live Match Summary Counter */}
            <div className="flex items-center gap-4 p-4 rounded-xl bg-surface-container-lowest border border-primary/10 shadow-editorial-sm self-start lg:self-auto shrink-0">
              <div className="w-12 h-12 rounded-lg bg-secondary-container/40 flex items-center justify-center text-secondary">
                <SlidersHorizontal className="w-6 h-6" strokeWidth={1.75} />
              </div>
              <div className="tabular-nums">
                <div className="font-serif text-headline-sm text-primary flex items-baseline gap-1.5">
                  <span>{grouped.all.length}</span>
                  <span className="font-sans text-body-sm text-on-surface-variant font-normal">
                    Evaluated Sites
                  </span>
                </div>
                <div className="flex items-center gap-3 text-label-md mt-0.5">
                  <span className="text-verified font-semibold">
                    {grouped.compatible.length} Recommended
                  </span>
                  <span className="text-caution font-semibold">
                    {grouped.needsVerification.length} Verify
                  </span>
                  <span className="text-error font-semibold">
                    {grouped.incompatible.length} Blocked
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Search Bar + Quick Select Chips */}
          <div className="w-full bg-surface-container-lowest rounded-xl p-4 border border-primary/12 shadow-editorial-sm flex flex-col gap-3.5">
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
              <div className="relative flex-1 flex items-center">
                <Search
                  className="w-5 h-5 text-outline absolute left-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  id="destination-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by destination, district, or keyword (e.g. Pasikudah, Batticaloa, Polonnaruwa, lagoon, wildlife)..."
                  aria-label="Search destinations"
                  className="w-full pl-12 pr-10 h-12 rounded-lg bg-ivory border border-primary/15 text-primary placeholder:text-outline text-body-md focus:outline-none focus:ring-2 focus:ring-lagoon focus:border-lagoon transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3 p-1 rounded text-outline hover:text-primary"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="lg:hidden h-12 px-4 rounded-lg bg-surface-container-high text-on-surface text-label-lg inline-flex items-center gap-2 hover:bg-surface-container"
                >
                  <Filter className="w-4 h-4" />
                  <span>Filters ({activeFilterCount})</span>
                </button>
                <button
                  type="button"
                  onClick={runMatch}
                  className="h-12 px-6 rounded-lg bg-primary-container text-on-primary text-label-lg inline-flex items-center justify-center gap-2 hover:bg-primary transition-colors shadow-sm"
                >
                  <Compass className="w-4 h-4 text-secondary-fixed" />
                  <span>Recalculate Match</span>
                </button>
              </div>
            </div>

            {/* Quick Access Chips */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <span className="text-label-caps uppercase tracking-wider text-outline shrink-0 mr-1">
                Quick Requirements:
              </span>
              <button
                type="button"
                onClick={() => setPreferredRegion("")}
                className={cn(
                  "px-3.5 py-1.5 rounded-full text-label-md inline-flex items-center gap-1.5 shrink-0 border transition-colors",
                  preferredRegion === ""
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-ivory text-on-surface-variant border-primary/15 hover:bg-surface-container"
                )}
              >
                {preferredRegion === "" && <Check className="w-3.5 h-3.5" />}
                <span>All Regions</span>
              </button>

              {[
                { key: "stepFreeAccess", label: "Step-Free Entry" },
                { key: "wheelchairRestroom", label: "Wheelchair Restroom" },
                { key: "pavedLowGradientPaths", label: "Paved Low-Gradient" },
                { key: "sensoryQuietZones", label: "Sensory Quiet" },
                { key: "accessibleParkingDropoff", label: "Accessible Drop-Off" },
              ].map((chip) => {
                const active = requiredAccessibility.includes(chip.key);
                return (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => toggleAccessibility(chip.key)}
                    aria-pressed={active}
                    className={cn(
                      "px-3.5 py-1.5 rounded-full text-label-md inline-flex items-center gap-1.5 shrink-0 border transition-colors",
                      active
                        ? "bg-primary-container text-on-primary border-primary-container"
                        : "bg-ivory text-on-surface-variant border-primary/15 hover:bg-surface-container"
                    )}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Selected Stops Action Bar */}
      {selectedDestinationIds.length > 0 && (
        <div className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin pt-6">
          <div className="p-4 rounded-xl bg-primary-container text-on-primary flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-editorial-sm">
            <div className="flex items-center gap-2.5 text-body-sm">
              <BookmarkCheck className="w-5 h-5 text-secondary-fixed shrink-0" />
              <span>
                <strong>{selectedDestinationIds.length}</strong>{" "}
                {selectedDestinationIds.length === 1 ? "destination" : "destinations"}{" "}
                selected for your custom itinerary.
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate("/planner")}
              className="h-10 px-5 rounded-lg bg-terracotta text-white text-label-md hover:bg-terracotta-dark transition-colors inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <span>Continue to Trip Planner</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Exploration Workspace */}
      <section className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-space-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop Left Filter Sidebar (3 cols) */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-24 bg-surface-container-lowest p-5 rounded-xl border border-primary/10 shadow-editorial-sm">
            {renderFilterControls()}
          </aside>

          {/* Right Workspace (9 cols) -> Cards Stream + Synchronized Map */}
          <div className="col-span-1 lg:col-span-9">
            {error && (
              <div className="mb-6 p-4 rounded-xl bg-error-container/50 border border-error/25 text-on-error-container flex items-center justify-between gap-4">
                <span className="text-body-sm">{error}</span>
                <button
                  type="button"
                  onClick={runMatch}
                  className="text-label-md underline font-semibold shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* 3-Group CompassMatch Results Column (7 cols on XL) */}
              <div className="xl:col-span-7 space-y-10">
                {loading ? (
                  <div className="py-16 flex flex-col items-center justify-center gap-3 bg-surface-container-lowest rounded-xl border border-primary/10">
                    <Loader2 className="w-7 h-7 animate-spin text-secondary" />
                    <p className="text-body-sm text-on-surface-variant">
                      Evaluating destinations with CompassMatch...
                    </p>
                  </div>
                ) : grouped.all.length === 0 ? (
                  <div className="p-10 text-center bg-surface-container-lowest rounded-xl border border-primary/10 space-y-3">
                    <h2 className="font-serif text-headline-sm text-primary">
                      No destinations match your search query
                    </h2>
                    <p className="text-body-sm text-on-surface-variant">
                      Try clearing your text search or selecting All Regions to see all evaluated Sri Lanka destinations.
                    </p>
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="h-11 px-5 rounded-lg bg-primary-container text-on-primary text-label-lg hover:bg-primary transition-colors"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <>
                    {/* GROUP 1: RECOMMENDED MATCHES */}
                    <MatchGroupSection
                      id="group-recommended"
                      title="Recommended Matches"
                      subtitle="All selected critical accessibility requirements are confirmed safe."
                      count={grouped.compatible.length}
                      tone="verified"
                      emptyText="No destinations currently satisfy every selected requirement with confirmed access. Try adjusting requirements or check Needs Verification below."
                      items={grouped.compatible}
                      selectedPinId={selectedPinId}
                      selectedDestinationIds={selectedDestinationIds}
                      onFocusCard={setSelectedPinId}
                      onToggleSelect={toggleSelectedDestination}
                    />

                    {/* GROUP 2: NEEDS VERIFICATION */}
                    <MatchGroupSection
                      id="group-needs-verification"
                      title="Needs Verification"
                      subtitle="No hard barriers detected, but one or more required facilities are marked unknown — verify locally before travel."
                      count={grouped.needsVerification.length}
                      tone="caution"
                      emptyText="No destinations fall in the Needs Verification tier for your current requirements."
                      items={grouped.needsVerification}
                      selectedPinId={selectedPinId}
                      selectedDestinationIds={selectedDestinationIds}
                      onFocusCard={setSelectedPinId}
                      onToggleSelect={toggleSelectedDestination}
                    />

                    {/* GROUP 3: INCOMPATIBLE */}
                    <MatchGroupSection
                      id="group-incompatible"
                      title="Incompatible"
                      subtitle="Blocked by critical accessibility requirements. A high scenic or budget score never overrides physical safety."
                      count={grouped.incompatible.length}
                      tone="error"
                      emptyText="No destinations are blocked by your current accessibility requirements."
                      items={grouped.incompatible}
                      selectedPinId={selectedPinId}
                      selectedDestinationIds={selectedDestinationIds}
                      onFocusCard={setSelectedPinId}
                      onToggleSelect={toggleSelectedDestination}
                    />
                  </>
                )}
              </div>

              {/* Right Synchronized Map Column (5 cols on XL) */}
              <div className="xl:col-span-5 sticky top-24 space-y-5">
                <SriLankaMap
                  items={grouped.all}
                  selectedId={selectedPinId}
                  onSelectPin={handleSelectPin}
                  onResetSelection={() => setSelectedPinId(null)}
                />

                <div className="bg-primary-container text-on-primary p-5 rounded-xl space-y-3 shadow-editorial-sm">
                  <div className="flex items-center gap-2">
                    <Compass className="w-5 h-5 text-secondary-container" />
                    <h3 className="font-serif text-[18px] text-on-primary">
                      Turn Matches Into a Day-by-Day Plan
                    </h3>
                  </div>
                  <p className="text-body-sm text-on-primary-container leading-relaxed">
                    Carry your current accessibility profile ({requiredAccessibility.length} required{" "}
                    {requiredAccessibility.length === 1 ? "facility" : "facilities"}) straight into the AI Trip Planner with Smart Trip Rescue support.
                  </p>
                  <Link
                    to="/planner"
                    className="w-full h-11 rounded-lg bg-secondary-container text-on-secondary-fixed text-label-lg hover:bg-primary-fixed transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <span>Open Trip Planner</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-[70] lg:hidden flex justify-start"
          role="dialog"
          aria-modal="true"
          aria-label="CompassMatch Filters"
        >
          <div
            className="fixed inset-0 bg-[#163C3A]/45 backdrop-blur-[2px]"
            onClick={() => setMobileFilterOpen(false)}
          />
          <div className="relative z-10 w-full max-w-sm bg-surface-container-lowest h-full overflow-y-auto p-6 shadow-editorial-lg">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Close filters"
                className="w-10 h-10 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderFilterControls()}
            <div className="mt-6 pt-4 border-t border-primary/10">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="w-full h-12 rounded-lg bg-primary-container text-on-primary text-label-lg"
              >
                Show Results ({grouped.all.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MatchGroupSection({
  id,
  title,
  subtitle,
  count,
  tone,
  emptyText,
  items,
  selectedPinId,
  selectedDestinationIds,
  onFocusCard,
  onToggleSelect,
}) {
  const toneStyles = {
    verified: {
      icon: ShieldCheck,
      badge: "bg-verified-tint text-verified border-verified/25",
      bar: "border-l-verified",
    },
    caution: {
      icon: HelpCircle,
      badge: "bg-caution-tint text-caution border-caution/30",
      bar: "border-l-caution",
    },
    error: {
      icon: Ban,
      badge: "bg-error-container/70 text-on-error-container border-error/30",
      bar: "border-l-error",
    },
  }[tone];

  const Icon = toneStyles.icon;

  return (
    <section id={id} className="space-y-4">
      <div
        className={cn(
          "p-4 rounded-xl bg-surface-container-lowest border border-primary/10 border-l-4 shadow-editorial-sm",
          toneStyles.bar
        )}
      >
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-label-md",
                toneStyles.badge
              )}
            >
              <Icon className="w-4 h-4" strokeWidth={2} />
              <span>{title}</span>
            </span>
          </div>
          <span className="text-numerical-data text-primary tabular-nums">
            {count} {count === 1 ? "destination" : "destinations"}
          </span>
        </div>
        <p className="text-body-sm text-on-surface-variant mt-2">{subtitle}</p>
      </div>

      {items.length === 0 ? (
        <div className="p-5 rounded-xl bg-ivory border border-primary/10 text-body-sm text-on-surface-variant">
          {emptyText}
        </div>
      ) : (
        <div className="space-y-5">
          {items.map((item) => (
            <MatchDestinationCard
              key={item.destinationId}
              item={item}
              isFocused={selectedPinId === item.destinationId}
              isSelected={selectedDestinationIds.includes(item.destinationId)}
              onFocus={() => onFocusCard(item.destinationId)}
              onToggleSelect={() => onToggleSelect(item.destinationId)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function MatchDestinationCard({
  item,
  isFocused,
  isSelected,
  onFocus,
  onToggleSelect,
}) {
  const dest = item.destination || {};
  const imgMeta = getDestinationImage(item.destinationId);

  return (
    <article
      id={`dest-card-${item.destinationId}`}
      onClick={onFocus}
      className={cn(
        "bg-surface-container-lowest rounded-xl overflow-hidden border transition-all duration-300 flex flex-col group shadow-editorial-sm hover:shadow-editorial-md",
        isFocused
          ? "border-lagoon ring-2 ring-lagoon/35"
          : item.matchCategory === "incompatible"
            ? "border-error/25"
            : "border-primary/12"
      )}
    >
      {/* Image Header */}
      <div className="relative w-full h-52 bg-surface-container overflow-hidden">
        <DestinationImage
          destinationId={item.destinationId}
          name={item.destinationName}
          className={cn(
            "transition-transform duration-700 group-hover:scale-105",
            item.matchCategory === "incompatible" && "saturate-[0.7]"
          )}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-primary/70 via-primary/10 to-transparent" />

        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
          <MatchCategoryBadge
            category={item.matchCategory}
            score={item.score}
          />
        </div>

        <div className="absolute top-3 right-3 px-3 py-1 rounded bg-primary-container/85 backdrop-blur-sm text-on-primary text-label-md">
          {item.region}
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-on-primary">
          <span className="text-label-md inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-secondary-fixed" />
            {item.district} • {imgMeta.tag}
          </span>
          <span className="text-numerical-data tabular-nums shrink-0">
            {formatCostRange(dest.estimatedDailyCostLKR)}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-5 flex flex-col gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <DataProvenanceBadge
              status={item.dataVerificationStatus}
              isDemoData={item.isDemoData}
            />
            <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-label-md capitalize">
              {item.budgetTier} tier
            </span>
            {dest.recommendedDurationHours && (
              <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-label-md tabular-nums">
                ~{dest.recommendedDurationHours} hrs
              </span>
            )}
          </div>

          <Link
            to={`/destinations/${item.destinationId}`}
            className="font-serif text-headline-sm text-primary hover:text-secondary transition-colors block"
          >
            {item.destinationName}
          </Link>
          <p className="text-body-sm text-on-surface-variant">
            {dest.description}
          </p>
        </div>

        {/* Blocking Reasons (for Incompatible) */}
        {item.blockingReasons?.length > 0 && (
          <div className="rounded-lg bg-error-container/45 border border-error/25 p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-on-error-container text-label-caps uppercase tracking-wider">
              <Ban className="w-4 h-4 shrink-0" />
              <span>Blocking Accessibility Reasons</span>
            </div>
            <ul className="space-y-1 text-body-sm text-on-error-container">
              {item.blockingReasons.map((reason, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-bold">•</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Unknown Required Attributes Warning (for Needs Verification) */}
        {item.unknownRequiredAttributes?.length > 0 && (
          <div className="rounded-lg bg-caution-tint border border-caution/25 p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-caution text-label-caps uppercase tracking-wider">
              <HelpCircle className="w-4 h-4 shrink-0" />
              <span>Requires Local Verification Before Travel</span>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {item.unknownRequiredAttributes.map((attr) => (
                <span
                  key={attr}
                  className="px-2.5 py-0.5 rounded-full bg-surface-container-lowest text-caution border border-caution/30 text-label-md"
                >
                  {ACCESSIBILITY_META[attr]?.label || attr}: Unknown
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Score Breakdown & Explanations */}
        <div className="rounded-lg bg-ivory p-3.5 border border-primary/8 space-y-2.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[12px] tabular-nums">
            <div className="p-2 rounded bg-surface-container-lowest border border-primary/8">
              <span className="text-outline block">Interests</span>
              <strong className="text-primary">{item.breakdown?.interestPoints ?? 0}/35</strong>
            </div>
            <div className="p-2 rounded bg-surface-container-lowest border border-primary/8">
              <span className="text-outline block">Budget</span>
              <strong className="text-primary">{item.breakdown?.budgetPoints ?? 0}/25</strong>
            </div>
            <div className="p-2 rounded bg-surface-container-lowest border border-primary/8">
              <span className="text-outline block">Transport</span>
              <strong className="text-primary">{item.breakdown?.transportPoints ?? 0}/20</strong>
            </div>
            <div className="p-2 rounded bg-surface-container-lowest border border-primary/8">
              <span className="text-outline block">Access Trust</span>
              <strong className="text-primary">
                {item.breakdown?.accessibilityConfidencePoints ?? 0}/20
              </strong>
            </div>
          </div>

          <div className="space-y-1.5">
            {(item.explanations || []).slice(0, 4).map((exp, i) => (
              <div key={i} className="flex items-start gap-2 text-body-sm text-on-surface">
                <CheckCircle2
                  className="w-4 h-4 text-verified shrink-0 mt-0.5"
                  strokeWidth={2}
                />
                <span>{exp}</span>
              </div>
            ))}
            {(item.warnings || []).slice(0, 2).map((warn, i) => (
              <div
                key={`w-${i}`}
                className="flex items-start gap-2 text-body-sm text-caution"
              >
                <AlertTriangle
                  className="w-4 h-4 text-caution shrink-0 mt-0.5"
                  strokeWidth={2}
                />
                <span>{warn}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Key Facility Status Snapshot */}
        <div className="flex flex-wrap items-center gap-2 text-label-md">
          <span className="text-outline text-[11px] uppercase font-bold tracking-wider">
            Step-Free:
          </span>
          <FacilityStatusBadge
            status={dest.accessibility?.stepFreeAccess || "unknown"}
            compact
          />
          <span className="text-outline text-[11px] uppercase font-bold tracking-wider ml-1">
            Restroom:
          </span>
          <FacilityStatusBadge
            status={dest.accessibility?.wheelchairRestroom || "unknown"}
            compact
          />
        </div>

        {/* Action Footer */}
        <div className="pt-3 border-t border-primary/10 flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/destinations/${item.destinationId}`}
            className="h-10 px-4 rounded-lg bg-ivory hover:bg-surface-container text-primary border border-primary/15 text-label-lg transition-colors inline-flex items-center gap-1.5"
          >
            <Eye className="w-4 h-4" strokeWidth={1.75} />
            <span>Audit Dossier</span>
          </Link>

          <button
            type="button"
            disabled={item.matchCategory === "incompatible"}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSelect();
            }}
            className={cn(
              "h-10 px-4 rounded-lg text-label-lg transition-all inline-flex items-center gap-1.5",
              item.matchCategory === "incompatible"
                ? "bg-surface-variant text-outline cursor-not-allowed"
                : isSelected
                  ? "bg-verified text-white hover:bg-verified/90"
                  : "bg-primary-container text-on-primary hover:bg-primary shadow-sm"
            )}
          >
            {isSelected ? (
              <>
                <BookmarkCheck className="w-4 h-4" />
                <span>Selected for Trip</span>
              </>
            ) : (
              <>
                <BookmarkPlus className="w-4 h-4" />
                <span>
                  {item.matchCategory === "incompatible"
                    ? "Blocked by Access Filter"
                    : "Add to Trip Selection"}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
