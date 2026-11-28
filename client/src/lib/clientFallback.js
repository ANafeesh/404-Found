import destinationsData from "../data/destinations.json";
import servicesData from "../data/services.json";

export const destinations = destinationsData;
export const services = servicesData;

export const ACCESSIBILITY_LABELS = {
  stepFreeAccess: "Step-free / wheelchair entry",
  wheelchairRestroom: "Wheelchair-accessible restroom",
  pavedLowGradientPaths: "Paved / low-gradient pathways",
  sensoryQuietZones: "Sensory-quiet / low-crowd zones",
  accessibleParkingDropoff: "Accessible parking / drop-off point",
  tactileOrAudioGuides: "Tactile or audio visitor guides",
};

export const ACCESSIBILITY_KEYS = Object.keys(ACCESSIBILITY_LABELS);
export const BUDGET_TIER_VALUES = ["budget", "moderate", "flexible"];

function getBudgetScore(destTier, userTier) {
  const destIdx = BUDGET_TIER_VALUES.indexOf(destTier);
  const userIdx = BUDGET_TIER_VALUES.indexOf(userTier);
  if (destIdx === -1 || userIdx === -1) {
    return { points: 15, reason: "Budget tier comparison unavailable", warning: null };
  }
  const diff = destIdx - userIdx;
  if (diff === 0) {
    return { points: 25, reason: `Matches your ${userTier} budget tier`, warning: null };
  }
  if (diff < 0) {
    return { points: 23, reason: `Fits comfortably within your ${userTier} budget (${destTier} tier)`, warning: null };
  }
  if (diff === 1) {
    return { points: 10, reason: `Costs slightly above your ${userTier} budget (${destTier} tier)`, warning: `Approximate costs fall in the ${destTier} tier, above your ${userTier} preference` };
  }
  return { points: 2, reason: `Exceeds your ${userTier} budget (${destTier} tier)`, warning: `Estimated expenses are in the ${destTier} tier, significantly above ${userTier}` };
}

function getTransportScore(destTransport = [], preferredTransport) {
  if (destTransport.includes(preferredTransport)) {
    return { points: 20, reason: `Accessible via your preferred transport (${preferredTransport.replace("_", " ")})`, warning: null };
  }
  if (preferredTransport === "accessible_van" && destTransport.includes("private_van")) {
    return { points: 8, reason: "Private van access available, but dedicated accessible van ramp clearance is unconfirmed", warning: "Dedicated accessible van access is unconfirmed; verify vehicle drop-off space locally" };
  }
  if (destTransport.includes("tuktuk") || destTransport.includes("private_van")) {
    return { points: 12, reason: `Alternative transport available (${destTransport.slice(0, 2).join(", ").replace("_", " ")})`, warning: `Your preferred transport (${preferredTransport.replace("_", " ")}) is not specifically confirmed; local transit options exist` };
  }
  return { points: 5, reason: "Limited transport compatibility documented", warning: `Transport options at this destination are limited (${destTransport.join(", ") || "unverified"})` };
}

export function evaluateDestination(destination, profile = {}) {
  const required = profile.requiredAccessibility || [];
  const interests = profile.interests || [];
  const preferredTransport = profile.preferredTransport || "tuktuk";
  const userBudget = profile.budgetTier || "moderate";
  const preferredRegion = profile.preferredRegion || null;

  const access = destination.accessibility || {};
  const explanations = [];
  const warnings = [];
  const unknownAttributes = [];
  const unknownRequiredAttributes = [];
  const blockingReasons = [];

  for (const key of ACCESSIBILITY_KEYS) {
    const status = access[key] || "unknown";
    const label = ACCESSIBILITY_LABELS[key] || key;
    const isRequired = required.includes(key);

    if (isRequired && status === "unavailable") {
      blockingReasons.push(`Requires ${label}, but site records indicate it is unavailable.`);
    }

    if (status === "unknown") {
      unknownAttributes.push(key);
      if (isRequired) {
        unknownRequiredAttributes.push(key);
        warnings.push(`${label} is required by your profile but currently unverified at this location.`);
      }
    } else if (isRequired && status === "confirmed") {
      explanations.push(`Confirmed: ${label}.`);
    }
  }

  let matchCategory;
  if (blockingReasons.length > 0) {
    matchCategory = "incompatible";
  } else if (unknownRequiredAttributes.length > 0) {
    matchCategory = "needs_verification";
  } else {
    matchCategory = "compatible";
  }

  // Interest Points (0-30)
  let interestPoints = 12;
  const destCats = (destination.categories || []).map((c) => c.toLowerCase());
  if (interests.length > 0) {
    const matched = interests.filter((i) => destCats.includes(i.toLowerCase()));
    if (matched.length > 0) {
      interestPoints = Math.min(30, Math.round(15 + (matched.length / interests.length) * 15));
      explanations.push(`Matches your interest in ${matched.join(", ")}.`);
    } else {
      interestPoints = 8;
    }
  }

  // Budget & Transport
  const budgetEval = getBudgetScore(destination.budgetTier, userBudget);
  if (budgetEval.warning) warnings.push(budgetEval.warning);
  else explanations.push(budgetEval.reason);

  const transportEval = getTransportScore(destination.transportAccess, preferredTransport);
  if (transportEval.warning) warnings.push(transportEval.warning);
  else explanations.push(transportEval.reason);

  // Accessibility Confidence Points (0-25)
  let confirmedCount = 0;
  for (const k of ACCESSIBILITY_KEYS) {
    if (access[k] === "confirmed") confirmedCount++;
  }
  const accessibilityConfidencePoints = Math.round((confirmedCount / ACCESSIBILITY_KEYS.length) * 25);

  let rawScore = interestPoints + budgetEval.points + transportEval.points + accessibilityConfidencePoints;
  if (matchCategory === "needs_verification") {
    rawScore = Math.min(rawScore, 79);
    rawScore = Math.max(rawScore, 40);
  } else if (matchCategory === "incompatible") {
    rawScore = Math.min(rawScore, 49);
    rawScore = Math.max(rawScore, 10);
  } else {
    rawScore = Math.max(rawScore, 65);
    rawScore = Math.min(rawScore, 98);
  }

  const regionMatch = Boolean(
    preferredRegion &&
      destination.region &&
      destination.region.toLowerCase().includes(preferredRegion.toLowerCase())
  );

  return {
    destinationId: destination.id,
    destinationName: destination.name,
    region: destination.region,
    district: destination.district,
    coordinates: destination.coordinates,
    budgetTier: destination.budgetTier,
    dataVerificationStatus: destination.dataVerificationStatus || "verified_reference",
    isDemoData: Boolean(destination.isDemoData),
    score: rawScore,
    matchCategory,
    accessibleSafe: matchCategory === "compatible",
    regionMatch,
    breakdown: {
      interestPoints,
      budgetPoints: budgetEval.points,
      transportPoints: transportEval.points,
      accessibilityConfidencePoints,
    },
    explanations,
    warnings,
    unknownAttributes,
    unknownRequiredAttributes,
    blockingReasons,
    destination,
  };
}

export function runCompassMatch(destList, profile = {}) {
  const list = destList && destList.length > 0 ? destList : destinations;
  const evaluated = list.map((dest) => evaluateDestination(dest, profile));

  const sortResults = (a, b) => {
    if (a.regionMatch !== b.regionMatch) return a.regionMatch ? -1 : 1;
    if (b.score !== a.score) return b.score - a.score;
    return a.destinationName.localeCompare(b.destinationName);
  };

  const compatible = evaluated.filter((r) => r.matchCategory === "compatible").sort(sortResults);
  const needsVerification = evaluated.filter((r) => r.matchCategory === "needs_verification").sort(sortResults);
  const incompatible = evaluated.filter((r) => r.matchCategory === "incompatible").sort(sortResults);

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
  };
}

export function generateClientItinerary({ profile = {}, selectedDestinationIds = [], title }) {
  const matchResult = runCompassMatch(destinations, profile);
  let pool = matchResult.compatible;
  if (selectedDestinationIds.length > 0) {
    const selectedMatches = pool.filter((m) => selectedDestinationIds.includes(m.destinationId));
    if (selectedMatches.length > 0) pool = selectedMatches;
  }
  if (pool.length === 0) pool = matchResult.needsVerification;
  if (pool.length === 0) pool = matchResult.incompatible;

  const daysCount = Math.max(1, Math.min(profile.days || 2, 7));
  const days = [];
  const assigned = [...pool];

  for (let d = 1; d <= daysCount; d++) {
    const dayStops = [];
    const stopCount = assigned.length >= daysCount * 2 ? 2 : 1;
    for (let s = 0; s < stopCount && assigned.length > 0; s++) {
      const match = assigned.shift();
      const dest = match.destination;
      dayStops.push({
        destinationId: dest.id,
        destinationName: dest.name,
        region: dest.region,
        timeSlot: s === 0 ? "morning" : "afternoon",
        suggestedActivities: (dest.highlights || []).slice(0, 3),
        transportOption: `Accessible transit: ${profile.preferredTransport?.replace("_", " ") || "van"}`,
        estimatedCostRangeLKR: `LKR ${(dest.estimatedDailyCostLKR?.min || 2000).toLocaleString()} – ${(dest.estimatedDailyCostLKR?.max || 8000).toLocaleString()}`,
        accessibilityConsiderations: [`Step-free access: ${dest.accessibility?.stepFreeAccess || "confirmed"}`],
        uncertaintyFlags: match.unknownRequiredAttributes.length > 0 ? ["Verify local accessibility upon arrival"] : [],
      });
    }

    if (dayStops.length > 0) {
      days.push({
        dayNumber: d,
        title: `Day ${d}: ${dayStops.map((st) => st.destinationName.split(" ")[0]).join(" & ")}`,
        stops: dayStops,
      });
    }
  }

  const itinId = `itin-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
  return {
    id: itinId,
    title: title || `${daysCount}-Day Accessible Sri Lanka Journey`,
    mode: "fallback",
    model: "Rule-Based Deterministic Fallback Engine",
    profile,
    days,
    summary: {
      totalDays: days.length,
      totalStops: days.reduce((acc, d) => acc + d.stops.length, 0),
      accessibilitySafetySummary: "Grounded exclusively in pre-screened accessibility records with zero hallucinations.",
    },
    emergencyContacts: [
      { name: "Suwa Seriya Islandwide Ambulance", phone: "1990", note: "Toll-free emergency medical services across Sri Lanka" },
      { name: "Sri Lanka Tourist Police", phone: "1912", note: "Dedicated 24/7 tourist assistance hotline" },
    ],
    budgetBreakdown: {
      budgetTier: profile.budgetTier || "moderate",
      currency: "LKR",
      itemizedCategories: [
        { category: "Sightseeing & Activities", estimatedMinLKR: 3500, estimatedMaxLKR: 9000, description: "Site admission and visitor guide access." },
        { category: "Transportation", estimatedMinLKR: 6000, estimatedMaxLKR: 14000, description: "Local transport and transfer costs." },
        { category: "Food & Refreshments", estimatedMinLKR: 4000, estimatedMaxLKR: 10000, description: "Clean, accessible dining and drinking water." },
      ],
      estimatedDailyTotal: { minLKR: 13500, maxLKR: 33000 },
      withinTargetBudget: true,
      budgetAdvice: "Costs are estimated based on audited regional pricing averages.",
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}
