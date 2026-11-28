import { runCompassMatch } from "./compassMatch.js";
import { generateFallbackItinerary } from "./fallbackPlanner.js";
import {
  classifyGeminiError,
  rescueItineraryWithGemini,
} from "./geminiPlanner.js";

function extractStopIds(itinerary) {
  const ids = [];
  for (const day of itinerary.days || []) {
    for (const stop of day.stops || []) {
      ids.push(stop.destinationId);
    }
  }
  return ids;
}

function buildRescueExplanation({
  existingItinerary,
  updatedItinerary,
  updatedProfile,
  matchResult,
  reason,
}) {
  const oldIds = extractStopIds(existingItinerary);
  const newIds = extractStopIds(updatedItinerary);

  const oldSet = new Set(oldIds);
  const newSet = new Set(newIds);

  const removedDestinationIds = oldIds.filter((id) => !newSet.has(id));
  const addedDestinationIds = newIds.filter((id) => !oldSet.has(id));
  const keptDestinationIds = newIds.filter((id) => oldSet.has(id));

  const incompatibleMap = new Map(
    (matchResult.incompatible || []).map((m) => [m.destinationId, m])
  );
  const needsVerifMap = new Map(
    (matchResult.needsVerification || []).map((m) => [m.destinationId, m])
  );
  const compatibleMap = new Map(
    (matchResult.compatible || []).map((m) => [m.destinationId, m])
  );

  const whatChanged = [];

  for (const removedId of removedDestinationIds) {
    const inc = incompatibleMap.get(removedId);
    const ver = needsVerifMap.get(removedId);
    if (inc) {
      whatChanged.push(
        `Removed ${inc.destinationName}: ${inc.blockingReasons.join("; ")}.`
      );
    } else if (ver) {
      whatChanged.push(
        `Removed ${ver.destinationName} from automatic stops: required facility status is unknown (${ver.unknownRequiredAttributes.join(", ")}).`
      );
    } else {
      whatChanged.push(
        `Removed ${removedId} to fit updated trip duration (${updatedProfile.days} day(s)), budget (${updatedProfile.budgetTier}), or regional pacing.`
      );
    }
  }

  for (const addedId of addedDestinationIds) {
    const comp = compatibleMap.get(addedId);
    if (comp) {
      whatChanged.push(
        `Added ${comp.destinationName} (CompassMatch score ${comp.score}/100, ${comp.region}).`
      );
    }
  }

  if (existingItinerary.profileSnapshot?.days !== updatedProfile.days) {
    whatChanged.push(
      `Adjusted itinerary duration from ${existingItinerary.profileSnapshot?.days} day(s) to ${updatedProfile.days} day(s).`
    );
  }
  if (existingItinerary.profileSnapshot?.budgetTier !== updatedProfile.budgetTier) {
    whatChanged.push(
      `Updated budget target from ${existingItinerary.profileSnapshot?.budgetTier} to ${updatedProfile.budgetTier}.`
    );
  }
  if (
    existingItinerary.profileSnapshot?.preferredTransport !==
    updatedProfile.preferredTransport
  ) {
    whatChanged.push(
      `Updated preferred transport from ${existingItinerary.profileSnapshot?.preferredTransport} to ${updatedProfile.preferredTransport}.`
    );
  }

  if (whatChanged.length === 0) {
    whatChanged.push(
      "Re-verified all existing stops against updated preferences; existing destinations remain compatible."
    );
  }

  const deterministicWhy = `Smart Trip Rescue re-evaluated all destinations for "${reason}". ${
    removedDestinationIds.length > 0
      ? `${removedDestinationIds.length} stop(s) were removed due to updated accessibility, budget, transport, or duration constraints.`
      : "Existing compatible stops were preserved."
  } ${
    addedDestinationIds.length > 0
      ? `${addedDestinationIds.length} suitable alternative(s) were added.`
      : ""
  }`.trim();

  const whyChanged =
    updatedItinerary.mode === "ai" && updatedItinerary.rescueSummary
      ? `${updatedItinerary.rescueSummary} (${deterministicWhy})`
      : deterministicWhy;

  return {
    timestamp: new Date().toISOString(),
    reason,
    mode: updatedItinerary.mode,
    whatChanged,
    whyChanged,
    removedDestinationIds,
    addedDestinationIds,
    keptDestinationIds,
  };
}

export async function performSmartTripRescue({
  existingItinerary,
  destinations,
  services,
  updatedProfile,
  reason,
  preferFallback = false,
  apiKeyOverride = undefined,
  geminiCaller = undefined,
}) {
  const matchResult = runCompassMatch(destinations, updatedProfile);

  if (!matchResult.compatible || matchResult.compatible.length === 0) {
    const err = new Error(
      "Smart Trip Rescue could not find any fully confirmed compatible destinations for the updated accessibility constraints."
    );
    err.statusCode = 422;
    err.details = {
      needsVerification: matchResult.needsVerification.map((m) => ({
        destinationId: m.destinationId,
        destinationName: m.destinationName,
        unknownRequiredAttributes: m.unknownRequiredAttributes,
      })),
      incompatibleCount: matchResult.incompatible.length,
    };
    throw err;
  }

  const oldIds = extractStopIds(existingItinerary);
  const compatibleIds = new Set(matchResult.compatible.map((c) => c.destinationId));
  const survivingOldIds = oldIds.filter((id) => compatibleIds.has(id));

  const blockedPreviousStops = [];
  for (const oldId of oldIds) {
    const inc = matchResult.incompatible.find((m) => m.destinationId === oldId);
    const ver = matchResult.needsVerification.find((m) => m.destinationId === oldId);
    if (inc) {
      blockedPreviousStops.push({
        destinationId: oldId,
        status: "incompatible",
        reasons: inc.blockingReasons,
      });
    } else if (ver) {
      blockedPreviousStops.push({
        destinationId: oldId,
        status: "needs_verification",
        reasons: ver.warnings,
      });
    }
  }

  let rescuedPlan;
  if (!preferFallback) {
    try {
      rescuedPlan = await rescueItineraryWithGemini({
        existingItinerary,
        updatedProfile,
        matchResult,
        services,
        reason,
        blockedPreviousStops,
        apiKeyOverride,
        geminiCaller,
      });
    } catch (aiErr) {
      rescuedPlan = buildDeterministicRescuePlan({
        existingItinerary,
        updatedProfile,
        matchResult,
        services,
        survivingOldIds,
        fallbackReason: `Gemini rescue fallback triggered: ${classifyGeminiError(aiErr)}`,
      });
    }
  } else {
    rescuedPlan = buildDeterministicRescuePlan({
      existingItinerary,
      updatedProfile,
      matchResult,
      services,
      survivingOldIds,
      fallbackReason: "Rule-based deterministic rescue selected",
    });
  }

  const rescueEntry = buildRescueExplanation({
    existingItinerary,
    updatedItinerary: rescuedPlan,
    updatedProfile,
    matchResult,
    reason,
  });

  const { rescueSummary: _discarded, ...cleanRescuedPlan } = rescuedPlan;

  const mergedItinerary = {
    ...cleanRescuedPlan,
    id: existingItinerary.id,
    createdAt: existingItinerary.createdAt,
    updatedAt: new Date().toISOString(),
    title: existingItinerary.title,
    rescueHistory: [...(existingItinerary.rescueHistory || []), rescueEntry],
  };

  return {
    itinerary: mergedItinerary,
    rescueDiff: rescueEntry,
    mode: mergedItinerary.mode,
    matchSummary: matchResult.summary,
  };
}

function buildDeterministicRescuePlan({
  existingItinerary,
  updatedProfile,
  matchResult,
  services,
  survivingOldIds,
  fallbackReason,
}) {
  const targetStopCount = Math.min(
    matchResult.compatible.length,
    Math.max(updatedProfile.days, updatedProfile.days * 2)
  );

  const prioritizedIds = [];
  for (const oldId of survivingOldIds) {
    const match = matchResult.compatible.find((c) => c.destinationId === oldId);
    if (match && match.breakdown.budgetPoints >= 20 && prioritizedIds.length < targetStopCount) {
      prioritizedIds.push(oldId);
    }
  }

  for (const candidate of matchResult.compatible) {
    if (!prioritizedIds.includes(candidate.destinationId) && prioritizedIds.length < targetStopCount) {
      prioritizedIds.push(candidate.destinationId);
    }
  }

  return generateFallbackItinerary({
    profile: updatedProfile,
    matchResult,
    services,
    selectedDestinationIds: prioritizedIds,
    title: existingItinerary.title,
    fallbackReason,
  });
}
