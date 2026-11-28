/**
 * Isolated fallback fixtures strictly matching API_CONTRACT.md schemas.
 * Used ONLY when the backend API is unreachable (network error).
 * Safe to remove once deployed with guaranteed backend connectivity.
 */
import { ACCESSIBILITY_KEYS, ACCESSIBILITY_META } from "./constants";

export const FIXTURE_DESTINATIONS = [
  {
    id: "pasikudah-beach",
    name: "Pasikudah Beach & Coastal Promenade",
    region: "Eastern Province",
    district: "Batticaloa",
    coordinates: { lat: 7.9283, lng: 81.5617 },
    description:
      "A crescent-shaped shallow bay on Sri Lanka's east coast known for calm turquoise water and resort-lined beachfront access.",
    categories: ["beach", "relaxation", "coastal", "family"],
    budgetTier: "moderate",
    estimatedDailyCostLKR: {
      min: 2500,
      max: 9500,
      note: "Approximate local food, tuk-tuk, and optional resort day-use range; public beach access is free.",
    },
    recommendedDurationHours: 4,
    transportAccess: ["public", "tuktuk", "private_van", "accessible_van"],
    highlights: [
      "Calm shallow bay suitable for gentle wading",
      "Flat coastal resort zone with paved walkways",
      "Dry-season calm waters typically between May and September",
    ],
    accessibility: {
      stepFreeAccess: "confirmed",
      wheelchairRestroom: "confirmed",
      pavedLowGradientPaths: "confirmed",
      sensoryQuietZones: "confirmed",
      accessibleParkingDropoff: "confirmed",
      tactileOrAudioGuides: "unknown",
      notes:
        "Demo scenario: models step-free coastal resort promenade access and accessible restroom availability; verify specific resort facilities before arrival.",
    },
    nearbyServiceIds: [
      "svc-pasikudah-van",
      "svc-batticaloa-hospital",
      "svc-pasikudah-reststop",
    ],
    sources: [
      {
        label: "Sri Lanka Tourism Development Authority (SLTDA)",
        url: "https://www.srilanka.travel/",
      },
    ],
    dataVerificationStatus: "simulated_demo",
    isDemoData: true,
  },
  {
    id: "batticaloa-fort-lagoon",
    name: "Batticaloa Fort & Lagoon Waterfront",
    region: "Eastern Province",
    district: "Batticaloa",
    coordinates: { lat: 7.7119, lng: 81.7024 },
    description:
      "17th-century coastal fort originally built by the Portuguese and expanded by the Dutch, framed by the scenic Batticaloa Lagoon.",
    categories: ["heritage", "culture", "lagoon", "photography"],
    budgetTier: "budget",
    estimatedDailyCostLKR: {
      min: 1000,
      max: 4500,
      note: "Approximate local transport and snacks range; exterior fort grounds and lagoon park are open public spaces.",
    },
    recommendedDurationHours: 3,
    transportAccess: ["public", "tuktuk", "private_van", "accessible_van"],
    highlights: [
      "Historic Dutch-era rampart walls overlooking Batticaloa Lagoon",
      "Level waterfront road suitable for slow scenic strolls",
      "Gateway to Kallady Bridge and local East Coast heritage",
    ],
    accessibility: {
      stepFreeAccess: "confirmed",
      wheelchairRestroom: "confirmed",
      pavedLowGradientPaths: "confirmed",
      sensoryQuietZones: "confirmed",
      accessibleParkingDropoff: "confirmed",
      tactileOrAudioGuides: "unknown",
      notes:
        "Demo scenario: models paved lagoon promenade and municipal accessible restroom access; interior historic masonry walls may still have uneven surfaces.",
    },
    nearbyServiceIds: ["svc-batticaloa-hospital"],
    sources: [
      {
        label: "Batticaloa Fort Reference (Wikipedia)",
        url: "https://en.wikipedia.org/wiki/Batticaloa_Fort",
      },
    ],
    dataVerificationStatus: "simulated_demo",
    isDemoData: true,
  },
  {
    id: "deegavapi-stupa",
    name: "Deegavapi Raja Maha Viharaya Precinct",
    region: "Eastern Province",
    district: "Ampara",
    coordinates: { lat: 7.2842, lng: 81.7867 },
    description:
      "Ancient sacred Buddhist stupa and archaeological temple precinct in Ampara District near Oluvil, set in flat rural surroundings.",
    categories: ["heritage", "spiritual", "culture", "history"],
    budgetTier: "budget",
    estimatedDailyCostLKR: {
      min: 800,
      max: 3500,
      note: "Approximate local transport and temple offering/refreshment range; no formal entrance ticket verified.",
    },
    recommendedDurationHours: 2,
    transportAccess: ["public", "tuktuk", "private_van"],
    highlights: [
      "Major historic Buddhist pilgrimage site in Eastern Sri Lanka",
      "Close to Oluvil and South Eastern University of Sri Lanka",
      "Peaceful rural courtyard setting",
    ],
    accessibility: {
      stepFreeAccess: "unknown",
      wheelchairRestroom: "unknown",
      pavedLowGradientPaths: "unknown",
      sensoryQuietZones: "confirmed",
      accessibleParkingDropoff: "confirmed",
      tactileOrAudioGuides: "unavailable",
      notes:
        "Real-world record with unverified accessibility details: grounds are generally flat, but active restoration zones, footwear removal rules, and restroom accessibility are unconfirmed.",
    },
    nearbyServiceIds: [],
    sources: [
      {
        label: "Deegavapi Reference (Wikipedia)",
        url: "https://en.wikipedia.org/wiki/Deegavapi",
      },
    ],
    dataVerificationStatus: "partially_verified",
    isDemoData: false,
  },
  {
    id: "kumana-national-park",
    name: "Kumana National Park",
    region: "Eastern Province",
    district: "Ampara",
    coordinates: { lat: 6.5817, lng: 81.7042 },
    description:
      "Renowned eastern wildlife and bird sanctuary featuring Kumana Villu mangrove swamps, migratory waterbirds, elephants, and leopards.",
    categories: ["wildlife", "nature", "photography", "adventure"],
    budgetTier: "flexible",
    estimatedDailyCostLKR: {
      min: 14000,
      max: 32000,
      note: "Approximate park entry and 4x4 safari jeep charter estimate; check DWC for current official park tariffs.",
    },
    recommendedDurationHours: 6,
    transportAccess: ["private_van"],
    highlights: [
      "Major breeding and nesting swamp for migratory waterbirds",
      "Less crowded wildlife tracks than Yala",
    ],
    accessibility: {
      stepFreeAccess: "unavailable",
      wheelchairRestroom: "unavailable",
      pavedLowGradientPaths: "unavailable",
      sensoryQuietZones: "confirmed",
      accessibleParkingDropoff: "unknown",
      tactileOrAudioGuides: "unavailable",
      notes:
        "Real-world record: requires boarding high-clearance 4x4 safari jeeps over rough unpaved park tracks; step-free access is unavailable.",
    },
    nearbyServiceIds: [],
    sources: [
      {
        label: "Department of Wildlife Conservation Sri Lanka",
        url: "https://www.dwc.gov.lk/",
      },
    ],
    dataVerificationStatus: "partially_verified",
    isDemoData: false,
  },
];

export const FIXTURE_SERVICES = [
  {
    id: "svc-pasikudah-van",
    name: "East Coast Accessible Van Transfer (Demo)",
    category: "accessible_transport",
    destinationIds: ["pasikudah-beach", "batticaloa-fort-lagoon"],
    region: "Eastern Province",
    accessibilityConfirmed: "confirmed",
    accessibilityNotes:
      "Simulated demo service representing ramp-assisted van hire between Batticaloa, Pasikudah, and Polonnaruwa.",
    contactInfo: "Demo record — confirm availability with licensed local tour operators",
    estimatedCostNote: "Approximate private charter pricing varies by distance",
    verificationStatus: "simulated_demo",
    isDemoData: true,
  },
  {
    id: "svc-batticaloa-hospital",
    name: "Teaching Hospital Batticaloa (Public Medical Reference)",
    category: "medical_pharmacy",
    destinationIds: ["batticaloa-fort-lagoon", "pasikudah-beach"],
    region: "Eastern Province",
    accessibilityConfirmed: "unknown",
    accessibilityNotes:
      "Major provincial government hospital serving Batticaloa and Pasikudah; specific ward accessibility details not audited.",
    contactInfo: "Public hospital in Batticaloa city — verify emergency lines via Sri Lanka 1990 Suwa Seriya",
    estimatedCostNote: "Sri Lanka public emergency healthcare",
    verificationStatus: "official_reference",
    isDemoData: false,
  },
  {
    id: "svc-pasikudah-reststop",
    name: "Pasikudah Promenade Accessible Restroom Hub (Demo)",
    category: "restroom_reststop",
    destinationIds: ["pasikudah-beach"],
    region: "Eastern Province",
    accessibilityConfirmed: "confirmed",
    accessibilityNotes:
      "Simulated demo rest stop representing wide-doorway step-free washroom and shaded seating near bay entry.",
    contactInfo: "Demo record — inquire locally at beachfront promenade",
    estimatedCostNote: "Nominal or free public/visitor access",
    verificationStatus: "simulated_demo",
    isDemoData: true,
  },
];

// Deterministic local matcher strictly mirroring server/src/services/compassMatch.js for offline fallback only
export function runFixtureCompassMatch(profile = {}) {
  const required = profile.requiredAccessibility || [];
  const evaluated = FIXTURE_DESTINATIONS.map((dest) => {
    const blockingReasons = [];
    const unknownRequiredAttributes = [];
    const explanations = [];
    const warnings = [];
    const unknownAttributes = ACCESSIBILITY_KEYS.filter(
      (k) => (dest.accessibility?.[k] || "unknown") === "unknown"
    );

    for (const reqKey of required) {
      const st = dest.accessibility?.[reqKey] || "unknown";
      const label = ACCESSIBILITY_META[reqKey]?.label || reqKey;
      if (st === "unavailable") {
        blockingReasons.push(`Unavailable required facility: ${label}`);
      } else if (st === "unknown") {
        unknownRequiredAttributes.push(reqKey);
        warnings.push(`Required facility status is unknown: ${label}`);
      } else {
        explanations.push(`Confirmed required facility: ${label}`);
      }
    }

    const matchCategory =
      blockingReasons.length > 0
        ? "incompatible"
        : unknownRequiredAttributes.length > 0
          ? "needs_verification"
          : "compatible";

    if (dest.isDemoData) {
      warnings.push("Simulated demo accessibility scenario — verify real-world conditions before travel");
    }

    const score = matchCategory === "compatible" ? 84 : matchCategory === "needs_verification" ? 64 : 38;

    return {
      destinationId: dest.id,
      destinationName: dest.name,
      region: dest.region,
      district: dest.district,
      coordinates: dest.coordinates,
      budgetTier: dest.budgetTier,
      dataVerificationStatus: dest.dataVerificationStatus,
      isDemoData: Boolean(dest.isDemoData),
      score,
      matchCategory,
      accessibleSafe: matchCategory === "compatible",
      regionMatch: Boolean(
        profile.preferredRegion &&
          dest.region.toLowerCase().includes(profile.preferredRegion.toLowerCase())
      ),
      breakdown: {
        interestPoints: 25,
        budgetPoints: 22,
        transportPoints: 18,
        accessibilityConfidencePoints: 16,
      },
      explanations,
      warnings,
      unknownAttributes,
      unknownRequiredAttributes,
      blockingReasons,
      destination: dest,
    };
  });

  const compatible = evaluated.filter((r) => r.matchCategory === "compatible");
  const needsVerification = evaluated.filter((r) => r.matchCategory === "needs_verification");
  const incompatible = evaluated.filter((r) => r.matchCategory === "incompatible");

  return {
    profile,
    summary: {
      totalEvaluated: evaluated.length,
      compatibleCount: compatible.length,
      needsVerificationCount: needsVerification.length,
      incompatibleCount: incompatible.length,
    },
    compatible,
    needsVerification,
    incompatible,
    _offlineFixture: true,
  };
}
