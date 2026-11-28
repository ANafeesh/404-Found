import crypto from "node:crypto";
import { ACCESSIBILITY_LABELS } from "../schemas/index.js";

const EARTH_RADIUS_KM = 6371;

export function distanceKm(coordA, coordB) {
  if (!coordA || !coordB) return 999;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(coordB.lat - coordA.lat);
  const dLng = toRad(coordB.lng - coordA.lng);
  const lat1 = toRad(coordA.lat);
  const lat2 = toRad(coordB.lat);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function buildStopFromMatch(matchItem, profile, services, timeSlot = "morning") {
  const dest = matchItem.destination;
  const nearbyServices = services.filter((s) => s.destinationIds.includes(dest.id));

  const accessibilityConsiderations = [];
  for (const reqKey of profile.requiredAccessibility || []) {
    const label = ACCESSIBILITY_LABELS[reqKey] || reqKey;
    const status = dest.accessibility?.[reqKey] || "unknown";
    accessibilityConsiderations.push(`${label}: ${status}`);
  }
  if (dest.accessibility?.notes) {
    accessibilityConsiderations.push(dest.accessibility.notes);
  }

  const uncertaintyFlags = [];
  if (dest.isDemoData) {
    uncertaintyFlags.push("Simulated demo scenario — confirm real-world accessibility before travel");
  }
  if (matchItem.unknownAttributes.length > 0) {
    uncertaintyFlags.push(
      `Unknown attributes: ${matchItem.unknownAttributes
        .map((k) => ACCESSIBILITY_LABELS[k] || k)
        .join(", ")}`
    );
  }

  const transportOption = dest.transportAccess.includes(profile.preferredTransport)
    ? `Preferred: ${profile.preferredTransport.replace("_", " ")} (verify local operator availability)`
    : `Available locally: ${dest.transportAccess.join(", ").replaceAll("_", " ")}`;

  const minLkr = dest.estimatedDailyCostLKR?.min ?? 1500;
  const maxLkr = dest.estimatedDailyCostLKR?.max ?? 6000;

  return {
    destinationId: dest.id,
    destinationName: dest.name,
    region: dest.region,
    timeSlot,
    suggestedActivities: (dest.highlights || []).slice(0, 3),
    transportOption,
    estimatedCostRangeLKR: `LKR ${minLkr.toLocaleString()} – ${maxLkr.toLocaleString()} (approximate)`,
    accessibilityConsiderations,
    uncertaintyFlags,
    explanation: matchItem.explanations.slice(0, 3).join(". "),
    nearbyServiceIds: nearbyServices.map((s) => s.id),
    dataVerificationStatus: dest.dataVerificationStatus,
    sources: dest.sources || [],
  };
}

/**
 * Orders compatible destinations geographically to avoid unrealistic cross-island hops.
 */
function selectGeographicallyCoherentRoute(candidates, days, selectedIds) {
  let pool = [...candidates];
  if (Array.isArray(selectedIds) && selectedIds.length > 0) {
    const selectedSet = new Set(selectedIds);
    const chosen = pool.filter((c) => selectedSet.has(c.destinationId));
    if (chosen.length > 0) {
      pool = chosen;
    }
  }

  if (pool.length === 0) return [];

  const maxStops = Math.min(pool.length, Math.max(days, Math.min(days * 2, pool.length)));
  const ordered = [pool[0]];
  const remaining = pool.slice(1);

  while (ordered.length < maxStops && remaining.length > 0) {
    const last = ordered[ordered.length - 1];
    remaining.sort((a, b) => {
      const distA = distanceKm(last.coordinates, a.coordinates);
      const distB = distanceKm(last.coordinates, b.coordinates);
      const penaltyA = distA > 140 ? 40 : 0;
      const penaltyB = distB > 140 ? 40 : 0;
      const rankA = a.score - penaltyA - distA * 0.12;
      const rankB = b.score - penaltyB - distB * 0.12;
      return rankB - rankA;
    });
    const next = remaining.shift();
    if (next) ordered.push(next);
  }

  return ordered;
}

export function generateFallbackItinerary({
  profile,
  matchResult,
  services,
  selectedDestinationIds,
  title,
  fallbackReason,
}) {
  const compatible = matchResult.compatible || [];
  const needsVerification = matchResult.needsVerification || [];
  const routeStops = selectGeographicallyCoherentRoute(
    compatible,
    profile.days,
    selectedDestinationIds
  );

  const disclaimers = [
    "Approximate LKR cost ranges only — verify current tickets, vehicle rates, and opening hours locally.",
    "Only destinations without unavailable critical accessibility barriers are scheduled automatically.",
  ];

  if (Array.isArray(selectedDestinationIds) && selectedDestinationIds.length > 0) {
    const compatibleIdSet = new Set(compatible.map((c) => c.destinationId));
    const excludedSelected = selectedDestinationIds.filter((id) => !compatibleIdSet.has(id));
    if (excludedSelected.length > 0) {
      disclaimers.push(
        `Excluded selected destination(s) due to unavailable or unverified critical accessibility requirements: ${excludedSelected.join(", ")}.`
      );
    }
  }

  if (routeStops.length === 0) {
    const error = new Error(
      "No fully confirmed compatible destinations match all critical accessibility requirements. Check the unverified alternatives in CompassMatch."
    );
    error.statusCode = 422;
    error.details = {
      needsVerificationCount: needsVerification.length,
      incompatibleCount: (matchResult.incompatible || []).length,
    };
    throw error;
  }

  const days = [];
  const slots = ["morning", "afternoon"];

  // Distribute stops realistically across days without splitting distant regions onto the same day
  let cursor = 0;
  for (let dayNum = 1; dayNum <= profile.days && cursor < routeStops.length; dayNum++) {
    const first = routeStops[cursor++];
    const dayStops = [buildStopFromMatch(first, profile, services, slots[0])];

    if (
      cursor < routeStops.length &&
      routeStops.length - cursor >= profile.days - dayNum
    ) {
      const candidateSecond = routeStops[cursor];
      const gapKm = distanceKm(first.coordinates, candidateSecond.coordinates);
      // Only pair two destinations on the same day if within realistic 95 km road proximity
      if (gapKm <= 95) {
        cursor++;
        dayStops.push(buildStopFromMatch(candidateSecond, profile, services, slots[1]));
      }
    }

    days.push({
      dayNumber: dayNum,
      regionFocus: first.region,
      theme: `Accessible ${first.region} Exploration`,
      stops: dayStops,
    });
  }

  const unverifiedAlternatives = needsVerification.slice(0, 4).map((item) => ({
    destinationId: item.destinationId,
    destinationName: item.destinationName,
    region: item.region,
    matchScore: item.score,
    unknownAttributes: item.unknownRequiredAttributes,
    warnings: item.warnings,
  }));

  const now = new Date().toISOString();
  const regionLabel = days[0]?.regionFocus || "Sri Lanka";

  return {
    id: `itin-${crypto.randomUUID().slice(0, 8)}`,
    title: title || `${profile.days}-Day Accessible ${regionLabel} Plan`,
    createdAt: now,
    updatedAt: now,
    mode: "fallback",
    fallbackReason: fallbackReason || "Rule-based deterministic planner selected",
    profileSnapshot: profile,
    days,
    unverifiedAlternatives,
    overallExplanation: `Generated deterministically using CompassMatch scores (${compatible.length} compatible destination(s) evaluated) and regional proximity grouping (max 95 km same-day pairing).`,
    disclaimers,
    rescueHistory: [],
  };
}
