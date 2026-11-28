import {
  ACCESSIBILITY_KEYS,
  ACCESSIBILITY_LABELS,
  BUDGET_TIER_VALUES,
} from "../schemas/index.js";

function normalizeText(value) {
  return String(value || "").trim().toLowerCase();
}

function getBudgetScore(destTier, userTier) {
  const destIdx = BUDGET_TIER_VALUES.indexOf(destTier);
  const userIdx = BUDGET_TIER_VALUES.indexOf(userTier);
  if (destIdx === -1 || userIdx === -1) {
    return { points: 15, reason: "Budget tier comparison unavailable", warning: null };
  }
  const diff = destIdx - userIdx;
  if (diff === 0) {
    return {
      points: 25,
      reason: `Matches your ${userTier} budget tier`,
      warning: null,
    };
  }
  if (diff < 0) {
    return {
      points: 23,
      reason: `Fits comfortably within your ${userTier} budget (${destTier} tier)`,
      warning: null,
    };
  }
  if (diff === 1) {
    return {
      points: 10,
      reason: `Costs slightly above your ${userTier} budget (${destTier} tier)`,
      warning: `Approximate costs fall in the ${destTier} tier, above your ${userTier} preference`,
    };
  }
  return {
    points: 2,
    reason: `Exceeds your ${userTier} budget (${destTier} tier)`,
    warning: `Estimated expenses are in the ${destTier} tier, significantly above ${userTier}`,
  };
}

function getTransportScore(destTransport, preferredTransport) {
  if (destTransport.includes(preferredTransport)) {
    return {
      points: 20,
      reason: `Accessible via your preferred transport (${preferredTransport.replace("_", " ")})`,
      warning: null,
    };
  }
  if (preferredTransport === "accessible_van" && destTransport.includes("private_van")) {
    return {
      points: 8,
      reason: "Private van access available, but dedicated accessible van ramp clearance is not confirmed",
      warning: "Dedicated accessible van access is unconfirmed; verify vehicle drop-off space locally",
    };
  }
  if (destTransport.length > 0) {
    return {
      points: 6,
      reason: `Preferred ${preferredTransport.replace("_", " ")} unavailable; alternatives: ${destTransport.join(", ")}`,
      warning: `Your preferred transport (${preferredTransport.replace("_", " ")}) is not listed for this destination`,
    };
  }
  return {
    points: 0,
    reason: "No matching transport options listed",
    warning: "Transport availability is unverified",
  };
}

export function evaluateDestination(destination, profile) {
  const required = profile.requiredAccessibility || [];
  const blockingReasons = [];
  const warnings = [];
  const unknownRequiredAttributes = [];
  const unknownAttributes = [];
  const explanations = [];

  for (const key of ACCESSIBILITY_KEYS) {
    const status = destination.accessibility?.[key] || "unknown";
    if (status === "unknown") {
      unknownAttributes.push(key);
    }
  }

  // Phase 1: Hard accessibility gate (non-overridable)
  for (const reqKey of required) {
    const status = destination.accessibility?.[reqKey] || "unknown";
    const label = ACCESSIBILITY_LABELS[reqKey] || reqKey;
    if (status === "unavailable") {
      blockingReasons.push(`Unavailable required facility: ${label}`);
    } else if (status === "unknown") {
      unknownRequiredAttributes.push(reqKey);
      warnings.push(`Required facility status is unknown: ${label}`);
    } else {
      explanations.push(`Confirmed required facility: ${label}`);
    }
  }

  let matchCategory = "compatible";
  if (blockingReasons.length > 0) {
    matchCategory = "incompatible";
  } else if (unknownRequiredAttributes.length > 0) {
    matchCategory = "needs_verification";
  }

  // Phase 2: Weighted suitability (35 + 25 + 20 + 20 = 100)
  // 1. Interest overlap (35 pts)
  const normalizedInterests = (profile.interests || []).map(normalizeText).filter(Boolean);
  const destCategories = (destination.categories || []).map(normalizeText);
  let interestPoints = 25; // Neutral baseline when no interests specified
  if (normalizedInterests.length > 0) {
    const matched = normalizedInterests.filter((interest) =>
      destCategories.some((cat) => cat.includes(interest) || interest.includes(cat))
    );
    interestPoints = Math.round((matched.length / normalizedInterests.length) * 35);
    if (matched.length > 0) {
      explanations.push(`Matches ${matched.length}/${normalizedInterests.length} interests (${matched.join(", ")})`);
    } else {
      warnings.push("No direct overlap with your selected interest tags");
    }
  } else {
    explanations.push("No specific interests selected — neutral baseline interest score applied");
  }

  // 2. Budget suitability (25 pts)
  const budgetEval = getBudgetScore(destination.budgetTier, profile.budgetTier);
  explanations.push(budgetEval.reason);
  if (budgetEval.warning) warnings.push(budgetEval.warning);

  // 3. Transport suitability (20 pts)
  const transportEval = getTransportScore(
    destination.transportAccess || [],
    profile.preferredTransport
  );
  explanations.push(transportEval.reason);
  if (transportEval.warning) warnings.push(transportEval.warning);

  // 4. Accessibility & data confidence (20 pts)
  const confirmedCount = ACCESSIBILITY_KEYS.filter(
    (k) => destination.accessibility?.[k] === "confirmed"
  ).length;
  const facilityConfidence = Math.round((confirmedCount / ACCESSIBILITY_KEYS.length) * 14);
  let verificationPoints = 4;
  if (destination.dataVerificationStatus === "verified_reference") {
    verificationPoints = 6;
  } else if (destination.dataVerificationStatus === "simulated_demo") {
    verificationPoints = 5;
    warnings.push("Simulated demo accessibility scenario — verify real-world conditions before travel");
  } else {
    verificationPoints = 3;
  }
  const unknownPenalty = unknownRequiredAttributes.length * 4;
  const accessibilityConfidencePoints = Math.max(
    0,
    Math.min(20, facilityConfidence + verificationPoints - unknownPenalty)
  );

  if (unknownAttributes.length > 0) {
    explanations.push(
      `${confirmedCount}/${ACCESSIBILITY_KEYS.length} accessibility attributes confirmed; ${unknownAttributes.length} marked unknown`
    );
  } else {
    explanations.push(`All ${ACCESSIBILITY_KEYS.length} accessibility attributes documented`);
  }

  // Region preference note (tie-breaker, does not inflate score beyond 100)
  const regionMatch =
    Boolean(profile.preferredRegion) &&
    normalizeText(destination.region).includes(normalizeText(profile.preferredRegion));
  if (regionMatch) {
    explanations.push(`Located in preferred region (${destination.region})`);
  }

  const rawScore =
    interestPoints +
    budgetEval.points +
    transportEval.points +
    accessibilityConfidencePoints;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  if (matchCategory === "incompatible") {
    warnings.unshift(
      "Blocked by critical accessibility requirements — suitability score does not override accessibility safety."
    );
  }

  return {
    destinationId: destination.id,
    destinationName: destination.name,
    region: destination.region,
    district: destination.district,
    coordinates: destination.coordinates,
    budgetTier: destination.budgetTier,
    dataVerificationStatus: destination.dataVerificationStatus,
    isDemoData: Boolean(destination.isDemoData),
    score,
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

export function runCompassMatch(destinations, profile) {
  const evaluated = destinations.map((dest) => evaluateDestination(dest, profile));

  const sortResults = (a, b) => {
    if (a.regionMatch !== b.regionMatch) return a.regionMatch ? -1 : 1;
    if (b.score !== a.score) return b.score - a.score;
    return a.destinationName.localeCompare(b.destinationName);
  };

  const compatible = evaluated
    .filter((r) => r.matchCategory === "compatible")
    .sort(sortResults);
  const needsVerification = evaluated
    .filter((r) => r.matchCategory === "needs_verification")
    .sort(sortResults);
  const incompatible = evaluated
    .filter((r) => r.matchCategory === "incompatible")
    .sort(sortResults);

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
