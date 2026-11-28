import crypto from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { env } from "../config/env.js";
import {
  buildStopFromMatch,
  generateFallbackItinerary,
} from "./fallbackPlanner.js";

const AiPlannerOutputSchema = z.object({
  title: z.string().min(1).max(150),
  overallExplanation: z.string().min(1),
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
        "Clear explanation of how the trip balances accessibility, budget, transport, and regional pacing.",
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
                    "Exact destinationId from the provided compatible candidates list.",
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
1. ONLY use destinationId values present in the provided compatibleCandidates array. NEVER invent destinations or IDs.
2. NEVER invent exact ticket prices, opening hours, bus/train timetables, phone numbers, or verified accessibility claims.
3. Group stops realistically by region and proximity so travellers are not sent across Sri Lanka in one day.
4. Keep days <= the requested trip days and match the requested budget, transport, and accessibility priorities.
5. Return ONLY valid JSON matching the response schema.`;

function createGeminiClient(modelName) {
  if (!env.geminiApiKey) {
    return null;
  }
  const apiVersion =
    env.geminiApiVersion ||
    (String(modelName || "").includes("preview") ? "v1beta" : undefined);
  return new GoogleGenAI({
    apiKey: env.geminiApiKey,
    ...(apiVersion ? { apiVersion } : {}),
  });
}

function buildCompactCandidatesPayload(compatibleMatches, selectedDestinationIds) {
  let pool = compatibleMatches;
  if (Array.isArray(selectedDestinationIds) && selectedDestinationIds.length > 0) {
    const selectedSet = new Set(selectedDestinationIds);
    const filtered = pool.filter((m) => selectedSet.has(m.destinationId));
    if (filtered.length > 0) pool = filtered;
  }

  return pool.map((m) => ({
    destinationId: m.destinationId,
    name: m.destinationName,
    region: m.region,
    district: m.district,
    coordinates: m.coordinates,
    budgetTier: m.budgetTier,
    estimatedDailyCostLKR: m.destination.estimatedDailyCostLKR,
    transportAccess: m.destination.transportAccess,
    highlights: m.destination.highlights,
    compassMatchScore: m.score,
    accessibilityNotes: m.destination.accessibility.notes,
    explanations: m.explanations,
  }));
}

function hydrateValidatedAiItinerary({
  aiData,
  interactionId,
  profile,
  matchResult,
  services,
  selectedDestinationIds,
  title,
}) {
  const compatibleMap = new Map(
    (matchResult.compatible || []).map((m) => [m.destinationId, m])
  );

  const hydratedDays = [];
  for (const day of aiData.days.slice(0, profile.days)) {
    const hydratedStops = [];
    for (const stop of day.stops) {
      const matchItem = compatibleMap.get(stop.destinationId);
      if (!matchItem) {
        throw new Error(
          `AI returned unauthorized or incompatible destinationId: ${stop.destinationId}`
        );
      }
      // Build authoritative base stop from verified dataset, then blend safe AI narrative fields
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
    "Approximate LKR cost ranges and dataset provenance are attached directly from verified CeylonCompass records.",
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
    interactionId,
    profileSnapshot: profile,
    days: hydratedDays,
    unverifiedAlternatives,
    overallExplanation: aiData.overallExplanation,
    disclaimers,
    rescueHistory: [],
  };
}

async function callGeminiWithTimeout(params) {
  const modelsToTry = [env.geminiModel];
  if (
    env.geminiSecondaryModel &&
    env.geminiSecondaryModel !== env.geminiModel
  ) {
    modelsToTry.push(env.geminiSecondaryModel);
  }

  let lastError;
  for (const modelName of modelsToTry) {
    const client = createGeminiClient(modelName);
    if (!client) {
      throw new Error("GEMINI_API_KEY is not configured");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.geminiTimeoutMs);

    try {
      const interaction = await Promise.race([
        client.interactions.create({ ...params, model: modelName }),
        new Promise((_, reject) => {
          controller.signal.addEventListener("abort", () => {
            reject(
              new Error(
                `Gemini Interactions API timed out after ${env.geminiTimeoutMs}ms`
              )
            );
          });
        }),
      ]);
      return interaction;
    } catch (err) {
      lastError = err;
    } finally {
      clearTimeout(timer);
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
}) {
  // Check if any compatible destinations exist before calling Gemini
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

  if (preferFallback || !env.geminiApiKey) {
    const reason = preferFallback
      ? "Fallback mode explicitly requested"
      : "GEMINI_API_KEY not configured on server";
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
    selectedDestinationIds
  );

  const promptInput = JSON.stringify(
    {
      task: "Generate a structured accessible Sri Lanka itinerary.",
      travellerProfile: profile,
      compatibleCandidates: candidates,
    },
    null,
    2
  );

  try {
    const interaction = await callGeminiWithTimeout({
      model: env.geminiModel,
      system_instruction: SYSTEM_INSTRUCTION,
      input: promptInput,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: AI_RESPONSE_JSON_SCHEMA,
      },
      store: true,
    });

    const rawText = interaction?.output_text;
    if (!rawText) {
      throw new Error("Gemini returned empty output_text");
    }

    const parsedJson = JSON.parse(rawText);
    const validatedAi = AiPlannerOutputSchema.parse(parsedJson);

    return hydrateValidatedAiItinerary({
      aiData: validatedAi,
      interactionId: interaction.id,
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
      fallbackReason: `Gemini fallback triggered: ${err.message}`,
    });
  }
}

export async function rescueItineraryWithGemini({
  existingItinerary,
  updatedProfile,
  matchResult,
  services,
  reason,
}) {
  if (!env.geminiApiKey) {
    throw new Error("GEMINI_API_KEY not configured");
  }

  const candidates = buildCompactCandidatesPayload(matchResult.compatible);
  if (candidates.length === 0) {
    throw new Error("No compatible candidates after re-evaluation");
  }

  const rescueInput = JSON.stringify(
    {
      task: "Adapt the previous itinerary for changed traveller constraints (Smart Trip Rescue).",
      changeReason: reason,
      previousItinerarySummary: {
        title: existingItinerary.title,
        days: existingItinerary.days.map((d) => ({
          dayNumber: d.dayNumber,
          stops: d.stops.map((s) => s.destinationId),
        })),
      },
      updatedProfile,
      compatibleCandidates: candidates,
    },
    null,
    2
  );

  const requestParams = {
    model: env.geminiModel,
    system_instruction: SYSTEM_INSTRUCTION,
    input: rescueInput,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: AI_RESPONSE_JSON_SCHEMA,
    },
    store: true,
  };

  let interaction;
  if (existingItinerary.interactionId) {
    try {
      interaction = await callGeminiWithTimeout({
        ...requestParams,
        previous_interaction_id: existingItinerary.interactionId,
      });
    } catch {
      // Retry without previous_interaction_id if interaction expired or crossed sessions
      interaction = await callGeminiWithTimeout(requestParams);
    }
  } else {
    interaction = await callGeminiWithTimeout(requestParams);
  }

  const rawText = interaction?.output_text;
  if (!rawText) {
    throw new Error("Gemini rescue returned empty output_text");
  }

  const validatedAi = AiPlannerOutputSchema.parse(JSON.parse(rawText));
  return hydrateValidatedAiItinerary({
    aiData: validatedAi,
    interactionId: interaction.id,
    profile: updatedProfile,
    matchResult,
    services,
    title: existingItinerary.title,
  });
}
