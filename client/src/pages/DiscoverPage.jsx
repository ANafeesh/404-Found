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
  MatchCategoryBadge,
} from "@/components/StatusBadge";
import { SriLankaMap } from "@/components/SriLankaMap";
import {
  ACCESSIBILITY_KEYS,
  ACCESSIBILITY_META,
  BUDGET_TIERS,
  BUDGET_TIER_LABELS,
  INTEREST_OPTIONS,
  TRANSPORT_MODES,
  getDestinationImage,
} from "@/lib/constants";
import { cn, formatCostRange } from "@/lib/utils";

const REGION_OPTIONS = [
  { value: "", label: "All Regions" },
  { value: "Eastern Province", label: "Eastern Province (Pasikudah, Batticaloa, Trinco)" },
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
      <div className="flex items-center justify-between pb-3 border-b border-primary/10">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-secondary" strokeWidth={1.75} aria-hidden="true" />
          <h2 className="font-serif text-[19px] font-semibold text-primary">
            Traveller Filters
          </h2>
        </div>
        <button
          type="button"
          onClick={resetAllFilters}
          className="text-label-md text-secondary hover:text-primary underline font-semibold"
        >
          Reset
        </button>
      </div>

      {/* Hard Gate Accessibility Requirements */}
      <fieldset className="space-y-2">
        <legend className="text-label-caps uppercase tracking-wider text-primary block">
          Required Accessibility (Hard Gate)
        </legend>
        <p className="text-[12px] text-on-surface-variant leading-relaxed">
          Unavailable features move a site to Incompatible; unknown features move it to Needs Verification.
        </p>
        <div className="space-y-1.5 pt-1">
          {ACCESSIBILITY_KEYS.map((key) => {
            const meta = ACCESSIBILITY_META[key];
            const checked = requiredAccessibility.includes(key);
            return (
              <label
                key={key}
                className={cn(
                  "flex items-start gap-2.5 p-2.5 rounded-md cursor-pointer border transition-colors",
                  checked
                    ? "bg-surface-container-low border-secondary/40"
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
      </fieldset>

      {/* Region Selector */}
      <fieldset className="space-y-1.5 pt-4 border-t border-primary/10">
        <legend className="text-label-caps uppercase tracking-wider text-on-surface-variant block mb-1">
          Region
        </legend>
        {REGION_OPTIONS.map((opt) => (
          <label
            key={opt.value || "all"}
            className="flex items-start gap-2.5 py-1.5 px-2 rounded-md cursor-pointer hover:bg-ivory text-body-sm text-on-surface-variant"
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
      </fieldset>

      {/* Interests */}
      <fieldset className="space-y-2 pt-4 border-t border-primary/10">
        <legend className="text-label-caps uppercase tracking-wider text-on-surface-variant block mb-1">
          Interests (35 pts weight)
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {INTEREST_OPTIONS.map((cat) => {
            const active = selectedCategories.includes(cat.value);
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => toggleCategory(cat.value)}
                aria-pressed={active}
                className={cn(
                  "px-2.5 py-1.5 rounded-md text-label-md border transition-colors inline-flex items-center gap-1",
                  active
                    ? "bg-primary-container text-on-primary border-primary-container"
                    : "bg-ivory text-on-surface-variant border-primary/15 hover:bg-surface-container"
                )}
              >
                {active && <Check className="w-3 h-3" aria-hidden="true" />}
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Transport */}
      <fieldset className="space-y-2 pt-4 border-t border-primary/10">
        <legend className="text-label-caps uppercase tracking-wider text-on-surface-variant block mb-1">
          Transport (20 pts weight)
        </legend>
        <div className="grid grid-cols-2 gap-1.5">
          {TRANSPORT_MODES.map((mode) => {
            const active = preferredTransport === mode.value;
            return (
              <button
                key={mode.value}
                type="button"
                onClick={() => setPreferredTransport(mode.value)}
                aria-pressed={active}
                className={cn(
                  "py-2 px-2 text-center rounded-md text-label-md border transition-colors",
                  active
                    ? "bg-primary-container text-on-primary border-primary-container"
                    : "bg-ivory text-on-surface-variant border-primary/12 hover:bg-surface-container"
                )}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Budget */}
      <fieldset className="space-y-2 pt-4 border-t border-primary/10">
        <legend className="text-label-caps uppercase tracking-wider text-on-surface-variant block mb-1">
          Daily Budget (25 pts weight)
        </legend>
        <div className="grid grid-cols-3 gap-1.5">
          {BUDGET_TIERS.map((tier) => {
            const active = budgetTier === tier.value;
            return (
              <button
                key={tier.value}
                type="button"
                onClick={() => setBudgetTier(tier.value)}
                aria-pressed={active}
                className={cn(
                  "py-2 text-center rounded-md text-label-md border transition-colors",
                  active
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-ivory text-on-surface-variant border-primary/12 hover:bg-surface-container"
                )}
              >
                {tier.label}
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );

  return (
    <div className="flex flex-col w-full">
      {/* Editorial Header */}
      <section className="w-full bg-ivory border-b border-primary/10 px-margin-mobile md:px-margin py-10">
        <div className="max-w-[1360px] mx-auto space-y-6">
          <div className="max-w-3xl space-y-2.5">
            <p className="text-label-caps uppercase tracking-widest text-secondary">
              CompassMatch Destination Screening
            </p>
            <h1 className="font-serif text-display-lg-mobile md:text-display-lg text-primary tracking-tight">
              Explore Sri Lanka, Screened Against Your Needs
            </h1>
            <p className="text-body-lg text-on-surface-variant leading-relaxed">
              Every destination is evaluated against your required facilities first, then scored out of 100 across interests, budget, transport, and audit confidence.
            </p>
          </div>

          {/* Search Bar & Quick Access Requirements */}
          <div className="bg-surface-container-lowest rounded-xl p-4 border border-primary/12 space-y-3">
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
              <div className="relative flex-1 flex items-center">
                <label htmlFor="destination-search-input" className="sr-only">
                  Search destinations by name, district, or keyword
                </label>
                <Search
                  className="w-5 h-5 text-outline absolute left-3.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  id="destination-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Pasikudah, Batticaloa, Polonnaruwa, Ella, lagoon, wildlife…"
                  className="w-full pl-11 pr-9 h-12 rounded-md bg-ivory border border-primary/15 text-primary placeholder:text-outline text-body-md focus:border-lagoon"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search query"
                    className="absolute right-2.5 p-1.5 rounded text-on-surface-variant hover:text-primary"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="lg:hidden h-12 px-4 rounded-md bg-surface-container text-primary border border-primary/15 text-label-lg inline-flex items-center gap-2"
                >
                  <Filter className="w-4 h-4" aria-hidden="true" />
                  <span>Filters ({activeFilterCount})</span>
                </button>
                <Link
                  to="/planner"
                  className="h-12 px-5 rounded-md bg-primary-container text-on-primary text-label-lg inline-flex items-center justify-center gap-2 hover:bg-primary transition-colors"
                >
                  <span>Build Itinerary</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Quick Requirement Toggles */}
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
              <span className="text-label-caps uppercase tracking-wider text-on-surface-variant shrink-0 mr-1">
                Hard Gates:
              </span>
              {[
                { key: "stepFreeAccess", label: "Step-Free Entry" },
                { key: "wheelchairRestroom", label: "Wheelchair Restroom" },
                { key: "pavedLowGradientPaths", label: "Paved Low-Gradient" },
                { key: "sensoryQuietZones", label: "Sensory Quiet" },
                { key: "accessibleParkingDropoff", label: "Accessible Drop-Off" },
                { key: "tactileOrAudioGuides", label: "Tactile / Audio Guides" },
              ].map((chip) => {
                const active = requiredAccessibility.includes(chip.key);
                return (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => toggleAccessibility(chip.key)}
                    aria-pressed={active}
                    className={cn(
                      "px-3 py-1.5 rounded-md text-label-md inline-flex items-center gap-1.5 shrink-0 border transition-colors",
                      active
                        ? "bg-primary-container text-on-primary border-primary-container"
                        : "bg-ivory text-on-surface-variant border-primary/15 hover:bg-surface-container"
                    )}
                  >
                    {active && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Selected Stops Tray */}
      {selectedDestinationIds.length > 0 && (
        <div className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin pt-6">
          <div
            role="status"
            aria-live="polite"
            className="p-4 rounded-lg bg-primary-container text-on-primary flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 text-body-sm">
              <BookmarkCheck className="w-5 h-5 text-secondary-fixed shrink-0" aria-hidden="true" />
              <span>
                <strong>{selectedDestinationIds.length}</strong>{" "}
                {selectedDestinationIds.length === 1 ? "destination" : "destinations"}{" "}
                shortlisted for your trip plan.
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate("/planner")}
              className="h-10 px-5 rounded-md bg-terracotta text-white text-label-md hover:bg-terracotta-dark transition-colors inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <span>Generate Itinerary With Shortlist</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Main Exploration Workspace */}
      <section className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Desktop Left Filter Sidebar */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-24 bg-surface-container-lowest p-5 rounded-xl border border-primary/12">
            {renderFilterControls()}
          </aside>

          {/* Right Workspace */}
          <div className="col-span-1 lg:col-span-9 space-y-6">
            {/* Interactive 3-Group CompassMatch Summary & Anchor Bar */}
            <nav
              aria-label="CompassMatch suitability tiers"
              aria-live="polite"
              className="grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <a
                href="#group-recommended"
                className="p-3.5 rounded-lg bg-surface-container-lowest border border-primary/12 border-l-4 border-l-[#1F6F50] hover:bg-ivory transition-colors flex items-center justify-between gap-3"
              >
                <span className="inline-flex items-center gap-2 text-label-lg text-[#14533B]">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Recommended</span>
                </span>
                <span className="font-serif text-headline-sm text-primary tabular-nums">
                  {grouped.compatible.length}
                </span>
              </a>

              <a
                href="#group-needs-verification"
                className="p-3.5 rounded-lg bg-surface-container-lowest border border-primary/12 border-l-4 border-l-[#B86B14] hover:bg-ivory transition-colors flex items-center justify-between gap-3"
              >
                <span className="inline-flex items-center gap-2 text-label-lg text-[#7A4406]">
                  <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Needs Verification</span>
                </span>
                <span className="font-serif text-headline-sm text-primary tabular-nums">
                  {grouped.needsVerification.length}
                </span>
              </a>

              <a
                href="#group-incompatible"
                className="p-3.5 rounded-lg bg-surface-container-lowest border border-primary/12 border-l-4 border-l-error hover:bg-ivory transition-colors flex items-center justify-between gap-3"
              >
                <span className="inline-flex items-center gap-2 text-label-lg text-[#8C1818]">
                  <Ban className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Incompatible</span>
                </span>
                <span className="font-serif text-headline-sm text-primary tabular-nums">
                  {grouped.incompatible.length}
                </span>
              </a>
            </nav>

            {error && (
              <div
                role="alert"
                className="p-4 rounded-lg bg-[#FDECE9] border border-error/25 text-[#8C1818] flex items-center justify-between gap-4"
              >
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
              {/* 3-Group CompassMatch Stream */}
              <div className="xl:col-span-7 space-y-12">
                {loading ? (
                  <div
                    role="status"
                    className="py-16 flex flex-col items-center justify-center gap-3 bg-surface-container-lowest rounded-xl border border-primary/10"
                  >
                    <Loader2 className="w-6 h-6 animate-spin text-secondary" aria-hidden="true" />
                    <p className="text-body-sm text-on-surface-variant">
                      Screening Sri Lanka destinations against your requirements…
                    </p>
                  </div>
                ) : grouped.all.length === 0 ? (
                  <div className="p-10 text-center bg-surface-container-lowest rounded-xl border border-primary/10 space-y-3">
                    <h2 className="font-serif text-headline-sm text-primary">
                      No destinations match your search
                    </h2>
                    <p className="text-body-sm text-on-surface-variant">
                      Clear your keyword filter or switch back to All Regions to view all 10 audited Sri Lanka sites.
                    </p>
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="h-11 px-5 rounded-md bg-primary-container text-on-primary text-label-lg hover:bg-primary transition-colors"
                    >
                      Reset All Filters
                    </button>
                  </div>
                ) : (
                  <>
                    <MatchGroupSection
                      id="group-recommended"
                      title="Recommended Matches"
                      subtitle="Every required accessibility facility you selected is confirmed on record."
                      count={grouped.compatible.length}
                      tone="verified"
                      emptyText="Zero destinations have every selected requirement confirmed. Relax one requirement or review Needs Verification below."
                      items={grouped.compatible}
                      requiredAccessibility={requiredAccessibility}
                      selectedPinId={selectedPinId}
                      selectedDestinationIds={selectedDestinationIds}
                      onFocusCard={setSelectedPinId}
                      onToggleSelect={toggleSelectedDestination}
                    />

                    <MatchGroupSection
                      id="group-needs-verification"
                      title="Needs Verification"
                      subtitle="No confirmed barriers, but at least one required facility is marked unknown and must be verified locally before arrival."
                      count={grouped.needsVerification.length}
                      tone="caution"
                      emptyText="No destinations fall under Needs Verification for your current filter set."
                      items={grouped.needsVerification}
                      requiredAccessibility={requiredAccessibility}
                      selectedPinId={selectedPinId}
                      selectedDestinationIds={selectedDestinationIds}
                      onFocusCard={setSelectedPinId}
                      onToggleSelect={toggleSelectedDestination}
                    />

                    <MatchGroupSection
                      id="group-incompatible"
                      title="Incompatible"
                      subtitle="Excluded because one or more required facilities are confirmed unavailable. Scenic or budget scores never override accessibility safety."
                      count={grouped.incompatible.length}
                      tone="error"
                      emptyText="No destinations are blocked by your current accessibility gates."
                      items={grouped.incompatible}
                      requiredAccessibility={requiredAccessibility}
                      selectedPinId={selectedPinId}
                      selectedDestinationIds={selectedDestinationIds}
                      onFocusCard={setSelectedPinId}
                      onToggleSelect={toggleSelectedDestination}
                    />
                  </>
                )}
              </div>

              {/* Right Synchronized Map */}
              <div className="xl:col-span-5 sticky top-24 space-y-4">
                <SriLankaMap
                  items={grouped.all}
                  selectedId={selectedPinId}
                  onSelectPin={handleSelectPin}
                  onResetSelection={() => setSelectedPinId(null)}
                />

                <div className="bg-ivory p-5 rounded-xl border border-primary/12 space-y-3">
                  <h3 className="font-serif text-[19px] font-semibold text-primary">
                    Ready to sequence your route?
                  </h3>
                  <p className="text-body-sm text-on-surface-variant leading-relaxed">
                    Your active preferences ({requiredAccessibility.length}{" "}
                    {requiredAccessibility.length === 1 ? "hard gate" : "hard gates"},{" "}
                    {budgetTier} budget) carry directly into the Trip Planner.
                  </p>
                  <Link
                    to="/planner"
                    className="w-full h-11 rounded-md bg-primary-container text-on-primary text-label-lg hover:bg-primary transition-colors inline-flex items-center justify-center gap-2"
                  >
                    <span>Continue to Trip Planner</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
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
                className="w-11 h-11 rounded-md flex items-center justify-center text-on-surface-variant hover:bg-surface-container"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {renderFilterControls()}
            <div className="mt-6 pt-4 border-t border-primary/10">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="w-full h-12 rounded-md bg-primary-container text-on-primary text-label-lg"
              >
                View {grouped.all.length} Destinations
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
  requiredAccessibility,
  selectedPinId,
  selectedDestinationIds,
  onFocusCard,
  onToggleSelect,
}) {
  const toneMeta = {
    verified: {
      icon: ShieldCheck,
      accent: "text-[#14533B]",
      rule: "border-[#1F6F50]/35",
    },
    caution: {
      icon: HelpCircle,
      accent: "text-[#7A4406]",
      rule: "border-[#B86B14]/40",
    },
    error: {
      icon: Ban,
      accent: "text-[#8C1818]",
      rule: "border-error/40",
    },
  }[tone];

  const Icon = toneMeta.icon;

  return (
    <section id={id} className="space-y-4 scroll-mt-24">
      <header className={cn("pb-3 border-b-2", toneMeta.rule)}>
        <div className="flex items-baseline justify-between gap-3">
          <div className="flex items-center gap-2">
            <Icon className={cn("w-5 h-5 shrink-0", toneMeta.accent)} strokeWidth={2} aria-hidden="true" />
            <h2 className="font-serif text-headline-lg-mobile text-primary">
              {title}
            </h2>
          </div>
          <span className="text-label-md text-on-surface-variant tabular-nums">
            {count} {count === 1 ? "site" : "sites"}
          </span>
        </div>
        <p className="text-body-sm text-on-surface-variant mt-1">{subtitle}</p>
      </header>

      {items.length === 0 ? (
        <div className="p-5 rounded-lg bg-ivory border border-primary/10 text-body-sm text-on-surface-variant">
          {emptyText}
        </div>
      ) : (
        <div className="space-y-6">
          {items.map((item, idx) => (
            <MatchDestinationCard
              key={item.destinationId}
              item={item}
              eagerImage={idx < 3}
              requiredAccessibility={requiredAccessibility}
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
  eagerImage = false,
  requiredAccessibility,
  isFocused,
  isSelected,
  onFocus,
  onToggleSelect,
}) {
  const dest = item.destination || {};
  const imgMeta = getDestinationImage(item.destinationId);

  // Separate confirmed required facilities vs non-facility match explanations
  const satisfiedRequired = (requiredAccessibility || []).filter(
    (k) => dest.accessibility?.[k] === "confirmed"
  );
  const matchReasons = (item.explanations || []).filter(
    (exp) => !exp.startsWith("Confirmed required facility:")
  );
  const nonDemoWarnings = (item.warnings || []).filter(
    (w) =>
      !w.startsWith("Blocked by critical accessibility") &&
      !w.startsWith("Required facility status is unknown:")
  );

  // Unknown attributes (both required and general so nothing unknown is ever hidden)
  const unknownRequired = item.unknownRequiredAttributes || [];
  const otherUnknown = (item.unknownAttributes || []).filter(
    (k) => !unknownRequired.includes(k)
  );

  const bd = item.breakdown || {};

  return (
    <article
      id={`dest-card-${item.destinationId}`}
      onClick={onFocus}
      className={cn(
        "bg-surface-container-lowest rounded-xl overflow-hidden border transition-colors flex flex-col",
        isFocused
          ? "border-lagoon ring-2 ring-lagoon/30"
          : item.matchCategory === "incompatible"
            ? "border-error/30"
            : "border-primary/12 hover:border-primary/25"
      )}
    >
      {/* Editorial 16:9 Photograph */}
      <div className="relative w-full aspect-[16/9] bg-surface-container overflow-hidden">
        <DestinationImage
          destinationId={item.destinationId}
          name={item.destinationName}
          loading={eagerImage ? "eager" : "lazy"}
          className={cn(item.matchCategory === "incompatible" && "saturate-[0.65]")}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-primary/75 via-primary/15 to-transparent" />

        <div className="absolute top-3 left-3">
          <MatchCategoryBadge category={item.matchCategory} score={item.score} />
        </div>

        <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-end justify-between gap-2 text-on-primary">
          <span className="text-label-md inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-secondary-fixed shrink-0" aria-hidden="true" />
            <span>
              {item.region} · {item.district}
            </span>
          </span>
          <span className="text-numerical-data tabular-nums">
            {formatCostRange(dest.estimatedDailyCostLKR)}
            {dest.recommendedDurationHours ? ` · ~${dest.recommendedDurationHours}h` : ""}
          </span>
        </div>
      </div>

      {/* Editorial Dossier Body */}
      <div className="p-5 sm:p-6 flex flex-col gap-5">
        {/* Title & Metadata Line */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-label-md text-on-surface-variant">
            <DataProvenanceBadge
              status={item.dataVerificationStatus}
              isDemoData={item.isDemoData}
            />
            <span>·</span>
            <span>{BUDGET_TIER_LABELS[item.budgetTier] || item.budgetTier}</span>
            <span>·</span>
            <span>{imgMeta.tag}</span>
          </div>

          <h3 className="font-serif text-[22px] leading-snug font-semibold text-primary">
            <Link
              to={`/destinations/${item.destinationId}`}
              className="hover:text-secondary transition-colors"
            >
              {item.destinationName}
            </Link>
          </h3>

          <p className="text-body-sm text-on-surface-variant leading-relaxed">
            {dest.description}
          </p>
        </div>

        {/* 100-Point CompassMatch Meter */}
        <div className="space-y-2 pt-3 border-t border-primary/10">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant tabular-nums">
            <span>CompassMatch Suitability Breakdown</span>
            <span className="text-primary font-bold">{item.score} / 100 pts</span>
          </div>
          <div
            className="h-2 w-full rounded-full bg-surface-container overflow-hidden flex gap-0.5"
            aria-hidden="true"
          >
            <div
              className="bg-primary-container h-full"
              style={{ width: `${bd.interestPoints ?? 0}%` }}
            />
            <div
              className="bg-secondary h-full"
              style={{ width: `${bd.budgetPoints ?? 0}%` }}
            />
            <div
              className="bg-lagoon/75 h-full"
              style={{ width: `${bd.transportPoints ?? 0}%` }}
            />
            <div
              className="bg-[#1F6F50] h-full"
              style={{ width: `${bd.accessibilityConfidencePoints ?? 0}%` }}
            />
          </div>
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-1 text-[12px] text-on-surface-variant tabular-nums">
            <div className="flex justify-between sm:block">
              <dt className="inline">Interests </dt>
              <dd className="inline font-semibold text-primary">{bd.interestPoints ?? 0}/35</dd>
            </div>
            <div className="flex justify-between sm:block">
              <dt className="inline">Budget </dt>
              <dd className="inline font-semibold text-primary">{bd.budgetPoints ?? 0}/25</dd>
            </div>
            <div className="flex justify-between sm:block">
              <dt className="inline">Transport </dt>
              <dd className="inline font-semibold text-primary">{bd.transportPoints ?? 0}/20</dd>
            </div>
            <div className="flex justify-between sm:block">
              <dt className="inline">Access Trust </dt>
              <dd className="inline font-semibold text-primary">
                {bd.accessibilityConfidencePoints ?? 0}/20
              </dd>
            </div>
          </dl>
        </div>

        {/* 1. WHY INCOMPATIBLE (Hard Gate Blockers) */}
        {item.blockingReasons?.length > 0 && (
          <div className="rounded-md bg-[#FDECE9] border-l-4 border-l-error border border-error/25 p-3.5 space-y-1.5">
            <p className="text-label-caps uppercase tracking-wider text-[#8C1818] flex items-center gap-1.5">
              <Ban className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Why Incompatible — Excluded From Trips</span>
            </p>
            <ul className="space-y-1 text-body-sm text-[#8C1818]">
              {item.blockingReasons.map((reason, idx) => (
                <li key={idx}>• {reason}</li>
              ))}
            </ul>
          </div>
        )}

        {/* 2. SATISFIED REQUIREMENTS & WHY IT MATCHES */}
        <div className="space-y-2">
          {satisfiedRequired.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#14533B] mr-1">
                Satisfied:
              </span>
              {satisfiedRequired.map((k) => (
                <span
                  key={k}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E8F4EE] text-[#14533B] border border-[#1F6F50]/25 text-[12px] font-semibold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{ACCESSIBILITY_META[k]?.shortLabel || k}</span>
                </span>
              ))}
            </div>
          )}

          {matchReasons.length > 0 && (
            <ul className="space-y-1 text-body-sm text-on-surface">
              {matchReasons.slice(0, 3).map((exp, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-secondary shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{exp}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 3. WHAT REMAINS UNKNOWN (Required unknowns + general unknowns) */}
        {(unknownRequired.length > 0 || otherUnknown.length > 0 || nonDemoWarnings.length > 0) && (
          <div
            className={cn(
              "rounded-md p-3.5 space-y-1.5 border",
              unknownRequired.length > 0
                ? "bg-[#FDF5EB] border-l-4 border-l-[#B86B14] border-[#B86B14]/30"
                : "bg-ivory border-primary/10"
            )}
          >
            {unknownRequired.length > 0 && (
              <div>
                <p className="text-label-caps uppercase tracking-wider text-[#7A4406] flex items-center gap-1.5 mb-1">
                  <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Required Facility Unknown — Confirm Locally</span>
                </p>
                <p className="text-body-sm text-[#7A4406] font-medium">
                  {unknownRequired
                    .map((k) => ACCESSIBILITY_META[k]?.label || k)
                    .join(" · ")}
                </p>
              </div>
            )}

            {otherUnknown.length > 0 && (
              <p className="text-[12px] text-on-surface-variant">
                <strong className="text-on-surface">Also unverified on record:</strong>{" "}
                {otherUnknown
                  .map((k) => ACCESSIBILITY_META[k]?.shortLabel || k)
                  .join(", ")}
              </p>
            )}

            {nonDemoWarnings.slice(0, 2).map((warn, i) => (
              <p key={i} className="text-[12px] text-[#7A4406] flex items-start gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{warn}</span>
              </p>
            ))}
          </div>
        )}

        {/* Action Footer */}
        <div className="pt-3 border-t border-primary/10 flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/destinations/${item.destinationId}`}
            onClick={(e) => e.stopPropagation()}
            className="h-10 px-4 rounded-md bg-ivory hover:bg-surface-container text-primary border border-primary/15 text-label-lg transition-colors inline-flex items-center gap-1.5"
          >
            <span>Full Audit Dossier</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>

          <button
            type="button"
            disabled={item.matchCategory === "incompatible"}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSelect();
            }}
            className={cn(
              "h-10 px-4 rounded-md text-label-lg transition-colors inline-flex items-center gap-1.5",
              item.matchCategory === "incompatible"
                ? "bg-surface-container text-on-surface-variant cursor-not-allowed"
                : isSelected
                  ? "bg-[#1F6F50] text-white hover:opacity-95"
                  : "bg-primary-container text-on-primary hover:bg-primary"
            )}
          >
            {isSelected ? (
              <>
                <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                <span>Shortlisted</span>
              </>
            ) : (
              <>
                {item.matchCategory !== "incompatible" && (
                  <BookmarkPlus className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {item.matchCategory === "incompatible"
                    ? "Excluded by Access Gate"
                    : "Shortlist for Trip"}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
