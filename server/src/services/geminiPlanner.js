import crypto from "node:crypto";
import { ApiError, GoogleGenAI } from "@google/genai";
import { z, ZodError } from "zod";
import { env } from "../config/env.js";
import {
  buildStopFromMatch,
  generateFallbackItinerary,
} from "./fallbackPlanner.js";

export const AiPlannerOutputSchema = z.object({
  title: z.string().min(1).max(150),
  overallExplanation: z.string().min(1),
  rescueSummary: z.string().min(1).optional(),
  days: z
    .array(
      z.object({
        dayNumber: z.number().int().min(1),
        regionFocus: z.string().min(1),
        theme: z.string().min(1),
        stops: z
          .array(
            z.object({
              destinationId: z.string().min(1),
              timeSlot: z.enum(["morning", "afternoon", "evening"]),
              suggestedActivities: z.array(z.string().min(1)).min(1),
              transportOption: z.string().min(1),
              explanation: z.string().min(1),
            })
          )
          .min(1),
      })
    )
    .min(1),
});

const AI_RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    title: {
      type: "string",
      description: "Concise trip title reflecting region and duration.",
    },
    overallExplanation: {
      type: "string",
      description:
        "Clear explanation of how the itinerary balances accessibility, budget, transport, and regional pacing.",
    },
    rescueSummary: {
      type: "string",
      description:
        "For Smart Trip Rescue only: concise summary of what changed and why.",
    },
    days: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        properties: {
          dayNumber: { type: "integer" },
          regionFocus: { type: "string" },
          theme: { type: "string" },
          stops: {
            type: "array",
            minItems: 1,
            items: {
              type: "object",
              properties: {
                destinationId: {
                  type: "string",
                  description:
                    "Exact destinationId from the provided compatibleCandidates list.",
                },
                timeSlot: {
                  type: "string",
                  enum: ["morning", "afternoon", "evening"],
                },
                suggestedActivities: {
                  type: "array",
                  minItems: 1,
                  items: { type: "string" },
                },
                transportOption: { type: "string" },
                explanation: { type: "string" },
              },
              required: [
                "destinationId",
                "timeSlot",
                "suggestedActivities",
                "transportOption",
                "explanation",
              ],
            },
          },
        },
        required: ["dayNumber", "regionFocus", "theme", "stops"],
      },
    },
  },
  required: ["title", "overallExplanation", "days"],
};

const SYSTEM_INSTRUCTION = `You are CeylonCompass, an accessibility-first Sri Lanka travel planner.
Rules you MUST follow strictly:
1. ONLY use destinationId values present in the provided compatibleCandidates array. NEVER invent destination IDs, places, coordinates, or service providers.
2. NEVER invent exact ticket prices, opening hours, bus/train timetables, phone numbers, or verified accessibility claims. Refer only to approximate budget tiers/ranges and confirmed/unknown statuses supplied in the input.
3. Group stops realistically by region and geographic proximity so travellers are not routed across distant provinces on the same day.
4. Respect the requested trip days (never exceed profile.days) and prioritize the traveller's budget, transport, and accessibility requirements.
5. Return ONLY valid JSON matching the required response schema.`;

export function classifyGeminiError(err) {
  if (!err) return "Unknown Gemini error";
  if (err.name === "TimeoutError" || String(err.message || "").includes("timed out")) {
    return err.message;
  }
  if (err instanceof ApiError || typeof err.status === "number") {
    const status = err.status;
    if (status === 429) return "Gemini rate limit exceeded (429)";
    if (status === 404) return `Gemini model unavailable (404)`;
    if (status === 401 || status === 403) return `Gemini authentication/permission failed (${status})`;
    if (status >= 500) return `Gemini service temporarily unavailable (${status})`;
    return `Gemini API error (${status}): ${err.message}`;
  }
  if (err instanceof SyntaxError) {
    return "Gemini returned malformed JSON";
  }
  if (err instanceof ZodError) {
    return "Gemini JSON failed Zod schema validation";
  }
  return err.message || "Gemini request failed";
}

function createGeminiClient(modelName, apiKey) {
  if (!apiKey) {
    return null;
  }
  const apiVersion =
    env.geminiApiVersion ||
    (String(modelName || "").includes("preview") ? "v1beta" : undefined);

  return new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: env.geminiTimeoutMs },
    ...(apiVersion ? { apiVersion } : {}),
  });
}

export function buildCompactCandidatesPayload(
  compatibleMatches,
  services = [],
  selectedDestinationIds = undefined
) {
  let pool = compatibleMatches;
  if (Array.isArray(selectedDestinationIds) && selectedDestinationIds.length > 0) {
    const selectedSet = new Set(selectedDestinationIds);
    const filtered = pool.filter((m) => selectedSet.has(m.destinationId));
    if (filtered.length > 0) pool = filtered;
  }

  return pool.map((m) => {
    const dest = m.destination;
    const nearbyServices = services
      .filter((s) => s.destinationIds.includes(dest.id))
      .map((s) => ({
        serviceId: s.id,
        name: s.name,
        category: s.category,
        accessibilityConfirmed: s.accessibilityConfirmed,
        verificationStatus: s.verificationStatus,
      }));

    const knownAccessibilityAttributes = {};
    for (const [k, v] of Object.entries(dest.accessibility || {})) {
      if (k !== "notes") {
        knownAccessibilityAttributes[k] = v;
      }
    }

    return {
      destinationId: m.destinationId,
      name: m.destinationName,
      region: m.region,
      district: m.district,
      categories: dest.categories,
      budgetTier: m.budgetTier,
      estimatedDailyCostLKR: dest.estimatedDailyCostLKR,
      recommendedDurationHours: dest.recommendedDurationHours,
      transportAccess: dest.transportAccess,
      highlights: dest.highlights,
      compassMatchScore: m.score,
      knownAccessibilityAttributes,
      accessibilityNotes: dest.accessibility?.notes || "",
      relevantLocalServices: nearbyServices,
      explanations: m.explanations,
    };
  });
}

export function hydrateValidatedAiItinerary({
  aiData,
  interactionId,
  modelUsed,
  profile,
  matchResult,
  services,
  selectedDestinationIds,
  title,
}) {
  const compatibleMap = new Map(
    (matchResult.compatible || []).map((m) => [m.destinationId, m])
  );

  // Enforce selectedDestinationIds subset if provided and valid
  let allowedMap = compatibleMap;
  if (Array.isArray(selectedDestinationIds) && selectedDestinationIds.length > 0) {
    const selectedCompatible = new Map(
      selectedDestinationIds
        .filter((id) => compatibleMap.has(id))
        .map((id) => [id, compatibleMap.get(id)])
    );
    if (selectedCompatible.size > 0) {
      allowedMap = selectedCompatible;
    }
  }

  const hydratedDays = [];
  for (const day of aiData.days.slice(0, profile.days)) {
    const hydratedStops = [];
    for (const stop of day.stops) {
      const matchItem = allowedMap.get(stop.destinationId);
      if (!matchItem) {
        throw new Error(
          `AI returned unauthorized or incompatible destinationId: ${stop.destinationId}`
        );
      }
      // Inject all factual destination data, accessibility, services, coordinates-free provenance from dataset
      const baseStop = buildStopFromMatch(matchItem, profile, services, stop.timeSlot);
      hydratedStops.push({
        ...baseStop,
        suggestedActivities: stop.suggestedActivities.slice(0, 4),
        transportOption: stop.transportOption,
        explanation: stop.explanation,
      });
    }
    hydratedDays.push({
      dayNumber: hydratedDays.length + 1,
      regionFocus: day.regionFocus,
      theme: day.theme,
      stops: hydratedStops,
    });
  }

  if (hydratedDays.length === 0) {
    throw new Error("AI itinerary contained zero valid days.");
  }

  const disclaimers = [
    "Approximate LKR cost ranges, accessibility statuses, and source links are injected directly from CeylonCompass dataset records.",
    "Verify current opening hours, transport schedules, and specific venue accessibility prior to travel.",
  ];

  if (Array.isArray(selectedDestinationIds) && selectedDestinationIds.length > 0) {
    const excluded = selectedDestinationIds.filter((id) => !compatibleMap.has(id));
    if (excluded.length > 0) {
      disclaimers.push(
        `Excluded selected destination(s) due to unavailable or unverified critical accessibility requirements: ${excluded.join(", ")}.`
      );
    }
  }

  const unverifiedAlternatives = (matchResult.needsVerification || [])
    .slice(0, 4)
    .map((item) => ({
      destinationId: item.destinationId,
      destinationName: item.destinationName,
      region: item.region,
      matchScore: item.score,
      unknownAttributes: item.unknownRequiredAttributes,
      warnings: item.warnings,
    }));

  const now = new Date().toISOString();
  return {
    id: `itin-${crypto.randomUUID().slice(0, 8)}`,
    title: title || aiData.title,
    createdAt: now,
    updatedAt: now,
    mode: "ai",
    modelUsed,
    interactionId,
    profileSnapshot: profile,
    days: hydratedDays,
    unverifiedAlternatives,
    overallExplanation: aiData.overallExplanation,
    rescueSummary: aiData.rescueSummary,
    disclaimers,
    rescueHistory: [],
  };
}

async function defaultCallGemini({ model, params, apiKey }) {
  const client = createGeminiClient(model, apiKey);
  if (!client) {
    throw new Error("GEMINI_API_KEY is not configured on server");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.geminiTimeoutMs);

  try {
    const interaction = await Promise.race([
      client.interactions.create(
        { ...params, model },
        { timeout: env.geminiTimeoutMs }
      ),
      new Promise((_, reject) => {
        controller.signal.addEventListener("abort", () => {
          const timeoutErr = new Error(
            `Gemini Interactions API timed out after ${env.geminiTimeoutMs}ms`
          );
          timeoutErr.name = "TimeoutError";
          reject(timeoutErr);
        });
      }),
    ]);
    return { interaction, modelUsed: model };
  } finally {
    clearTimeout(timer);
  }
}

async function callGeminiWithResilience(params, options = {}) {
  const apiKey =
    options.apiKeyOverride !== undefined ? options.apiKeyOverride : env.geminiApiKey;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on server");
  }

  const caller = options.geminiCaller || defaultCallGemini;
  const modelsToTry = [env.geminiModel];
  if (
    env.geminiSecondaryModel &&
    env.geminiSecondaryModel !== env.geminiModel
  ) {
    modelsToTry.push(env.geminiSecondaryModel);
  }

  let lastError;
  for (const modelName of modelsToTry) {
    try {
      return await caller({ model: modelName, params, apiKey });
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error("Gemini Interactions API call failed");
}

export async function generateItineraryWithFallback({
  profile,
  matchResult,
  services,
  selectedDestinationIds,
  title,
  preferFallback = false,
  apiKeyOverride = undefined,
  geminiCaller = undefined,
}) {
  if (!matchResult.compatible || matchResult.compatible.length === 0) {
    return generateFallbackItinerary({
      profile,
      matchResult,
      services,
      selectedDestinationIds,
      title,
      fallbackReason: "No compatible destinations available",
    });
  }

  const effectiveApiKey =
    apiKeyOverride !== undefined ? apiKeyOverride : env.geminiApiKey;

  if (preferFallback || !effectiveApiKey) {
    const reason = preferFallback
      ? "Fallback mode explicitly requested"
      : "GEMINI_API_KEY is not configured on server";
    return generateFallbackItinerary({
      profile,
      matchResult,
      services,
      selectedDestinationIds,
      title,
      fallbackReason: reason,
    });
  }

  const candidates = buildCompactCandidatesPayload(
    matchResult.compatible,
    services,
    selectedDestinationIds
  );

  const promptInput = JSON.stringify(
    {
      task: "Organize the approved Sri Lankan destinations into a realistic day-by-day itinerary.",
      travellerProfile: profile,
      compatibleCandidates: candidates,
      unverifiedAlternativesCount: (matchResult.needsVerification || []).length,
    },
    null,
    2
  );

  try {
    const { interaction, modelUsed } = await callGeminiWithResilience(
      {
        system_instruction: SYSTEM_INSTRUCTION,
        input: promptInput,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: AI_RESPONSE_JSON_SCHEMA,
        },
        store: false,
      },
      { apiKeyOverride: effectiveApiKey, geminiCaller }
    );

    const rawText = interaction?.output_text;
    if (!rawText) {
      throw new Error("Gemini returned empty output_text");
    }

    const parsedJson = JSON.parse(rawText);
    const validatedAi = AiPlannerOutputSchema.parse(parsedJson);

    return hydrateValidatedAiItinerary({
      aiData: validatedAi,
      interactionId: interaction.id,
      modelUsed,
      profile,
      matchResult,
      services,
      selectedDestinationIds,
      title,
    });
  } catch (err) {
    return generateFallbackItinerary({
      profile,
      matchResult,
      services,
      selectedDestinationIds,
      title,
      fallbackReason: `Gemini fallback triggered: ${classifyGeminiError(err)}`,
    });
  }
}

export async function rescueItineraryWithGemini({
  existingItinerary,
  updatedProfile,
  matchResult,
  services,
  reason,
  blockedPreviousStops = [],
  apiKeyOverride = undefined,
  geminiCaller = undefined,
}) {
  const effectiveApiKey =
    apiKeyOverride !== undefined ? apiKeyOverride : env.geminiApiKey;
  if (!effectiveApiKey) {
    throw new Error("GEMINI_API_KEY is not configured on server");
  }

  const candidates = buildCompactCandidatesPayload(matchResult.compatible, services);
  if (candidates.length === 0) {
    throw new Error("No compatible candidates after re-evaluation");
  }

  // Fresh, self-contained interaction for reliability during Smart Trip Rescue
  const rescueInput = JSON.stringify(
    {
      task: "Smart Trip Rescue: adapt the existing itinerary for changed traveller constraints. Provide a concise rescueSummary explaining what changed and why.",
      changeReason: reason,
      previousItinerarySummary: {
        title: existingItinerary.title,
        previousProfile: existingItinerary.profileSnapshot,
        days: existingItinerary.days.map((d) => ({
          dayNumber: d.dayNumber,
          stops: d.stops.map((s) => s.destinationId),
        })),
      },
      removedOrBlockedStops: blockedPreviousStops,
      updatedProfile,
      compatibleCandidates: candidates,
    },
    null,
    2
  );

  const { interaction, modelUsed } = await callGeminiWithResilience(
    {
      system_instruction: SYSTEM_INSTRUCTION,
      input: rescueInput,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: AI_RESPONSE_JSON_SCHEMA,
      },
      store: false,
    },
    { apiKeyOverride: effectiveApiKey, geminiCaller }
  );

  const rawText = interaction?.output_text;
  if (!rawText) {
    throw new Error("Gemini rescue returned empty output_text");
  }

  const validatedAi = AiPlannerOutputSchema.parse(JSON.parse(rawText));
  return hydrateValidatedAiItinerary({
    aiData: validatedAi,
    interactionId: interaction.id,
    modelUsed,
    profile: updatedProfile,
    matchResult,
    services,
    title: existingItinerary.title,
  });
}
