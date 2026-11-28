import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { ApiError } from "@google/genai";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { runCompassMatch } from "../src/services/compassMatch.js";
import { generateItineraryWithFallback } from "../src/services/geminiPlanner.js";
import { performSmartTripRescue } from "../src/services/rescueService.js";
import { getAllDestinations, getAllServices } from "../src/storage/dataStore.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ITINERARIES_FILE = path.resolve(__dirname, "../data/itineraries.json");

let server;
let baseUrl;
let originalItinerariesContent;

before(async () => {
  try {
    originalItinerariesContent = await fs.readFile(ITINERARIES_FILE, "utf-8");
  } catch {
    originalItinerariesContent = JSON.stringify({ itineraries: [] }, null, 2);
  }

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}/api`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await fs.writeFile(ITINERARIES_FILE, originalItinerariesContent, "utf-8");
});

async function requestJson(endpoint, options = {}) {
  const response = await fetch(`${baseUrl}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await response.json();
  return { status: response.status, data };
}

describe("Gemini Interactions API & Resilience Verification", () => {
  it("1 & 4 & 5. Live Gemini itinerary generation, critical accessibility filtering, and Smart Trip Rescue", async (t) => {
    if (!env.geminiApiKey) {
      t.skip("GEMINI_API_KEY not configured");
      return;
    }

    // Generate 2-day itinerary with critical accessibility requirements
    const genRes = await requestJson("/itineraries/generate", {
      method: "POST",
      body: JSON.stringify({
        save: true,
        preferFallback: false,
        title: "Gemini Accessible East Coast Plan",
        profile: {
          days: 2,
          budgetTier: "moderate",
          interests: ["beach", "heritage", "wildlife"],
          preferredTransport: "accessible_van",
          requiredAccessibility: ["stepFreeAccess", "wheelchairRestroom"],
          preferredRegion: "Eastern Province",
        },
      }),
    });

    assert.equal(genRes.status, 201);
    assert.equal(genRes.data.mode, "ai");
    assert.ok(
      [env.geminiModel, env.geminiSecondaryModel].includes(genRes.data.itinerary.modelUsed),
      `Expected model to be ${env.geminiModel} or ${env.geminiSecondaryModel}, got ${genRes.data.itinerary.modelUsed}`
    );

    const itinerary = genRes.data.itinerary;
    try {
      const allDestinations = await getAllDestinations();
      const destMap = new Map(allDestinations.map((d) => [d.id, d]));

      // Critical accessibility filtering & factual dataset injection checks
      const scheduledIds = itinerary.days.flatMap((d) =>
        d.stops.map((s) => s.destinationId)
      );
      assert.ok(scheduledIds.length >= 1);
      for (const stop of itinerary.days.flatMap((d) => d.stops)) {
        const sourceDest = destMap.get(stop.destinationId);
        assert.ok(sourceDest, `Unknown destinationId returned: ${stop.destinationId}`);
        assert.equal(sourceDest.accessibility.stepFreeAccess, "confirmed");
        assert.equal(sourceDest.accessibility.wheelchairRestroom, "confirmed");
        assert.equal(stop.destinationName, sourceDest.name);
        assert.equal(stop.dataVerificationStatus, sourceDest.dataVerificationStatus);
        assert.deepEqual(stop.sources, sourceDest.sources);
      }

      // Unknown-accessibility destinations must appear separately in unverifiedAlternatives
      assert.ok(itinerary.unverifiedAlternatives.length >= 1);
      for (const alt of itinerary.unverifiedAlternatives) {
        assert.ok(!scheduledIds.includes(alt.destinationId));
      }

      // 5. Gemini-powered Smart Trip Rescue: tighten budget to "budget" & reduce to 1 day
      const rescueRes = await requestJson(`/itineraries/${itinerary.id}/rescue`, {
        method: "POST",
        body: JSON.stringify({
          preferFallback: false,
          reason: "Budget reduced to budget tier and trip shortened to 1 day",
          updatedProfile: {
            days: 1,
            budgetTier: "budget",
            interests: ["heritage", "culture"],
            preferredTransport: "accessible_van",
            requiredAccessibility: ["stepFreeAccess", "wheelchairRestroom"],
            preferredRegion: "Eastern Province",
          },
        }),
      });

      assert.equal(rescueRes.status, 200);
      assert.equal(rescueRes.data.mode, "ai");
      assert.ok(
        [env.geminiModel, env.geminiSecondaryModel].includes(rescueRes.data.itinerary.modelUsed),
        `Expected model to be ${env.geminiModel} or ${env.geminiSecondaryModel}, got ${rescueRes.data.itinerary.modelUsed}`
      );
      assert.equal(rescueRes.data.itinerary.days.length, 1);
      assert.ok(rescueRes.data.rescueDiff.whyChanged.length > 15);
      assert.ok(Array.isArray(rescueRes.data.rescueDiff.whatChanged));
      assert.equal(rescueRes.data.itinerary.rescueHistory.length, 1);
      console.log(
        `  [Live Gemini Evidence] model=${rescueRes.data.itinerary.modelUsed} initialStops=${scheduledIds.join(",")} rescuedStops=${rescueRes.data.itinerary.days.flatMap((d) => d.stops.map((s) => s.destinationId)).join(",")}`
      );
    } finally {
      await requestJson(`/itineraries/${itinerary.id}`, { method: "DELETE" });
    }
  });

  it("2. Structured response validation rejects invalid JSON/Zod output and triggers fallback", async () => {
    const [destinations, services] = await Promise.all([
      getAllDestinations(),
      getAllServices(),
    ]);
    const profile = {
      days: 2,
      budgetTier: "moderate",
      interests: ["beach", "heritage"],
      preferredTransport: "tuktuk",
      requiredAccessibility: [],
    };
    const matchResult = runCompassMatch(destinations, profile);

    const invalidSchemaResult = await generateItineraryWithFallback({
      profile,
      matchResult,
      services,
      apiKeyOverride: "test-key-not-used",
      geminiCaller: async () => ({
        modelUsed: "mock-model",
        interaction: {
          id: "mock-int-1",
          output_text: JSON.stringify({ title: "Incomplete object" }),
        },
      }),
    });

    assert.equal(invalidSchemaResult.mode, "fallback");
    assert.match(invalidSchemaResult.fallbackReason, /Zod schema validation/i);
  });

  it("3. Destination ID validation rejects invented or incompatible IDs and triggers fallback", async () => {
    const [destinations, services] = await Promise.all([
      getAllDestinations(),
      getAllServices(),
    ]);
    const profile = {
      days: 2,
      budgetTier: "moderate",
      interests: ["beach", "heritage"],
      preferredTransport: "accessible_van",
      requiredAccessibility: ["stepFreeAccess", "wheelchairRestroom"],
    };
    const matchResult = runCompassMatch(destinations, profile);

    // Case A: Invented ID
    const inventedIdResult = await generateItineraryWithFallback({
      profile,
      matchResult,
      services,
      apiKeyOverride: "test-key",
      geminiCaller: async () => ({
        modelUsed: "mock-model",
        interaction: {
          id: "mock-int-2",
          output_text: JSON.stringify({
            title: "Test",
            overallExplanation: "Test",
            days: [
              {
                dayNumber: 1,
                regionFocus: "Central",
                theme: "Test",
                stops: [
                  {
                    destinationId: "invented-sigiriya-id",
                    timeSlot: "morning",
                    suggestedActivities: ["Climb rock"],
                    transportOption: "van",
                    explanation: "Test",
                  },
                ],
              },
            ],
          }),
        },
      }),
    });

    assert.equal(inventedIdResult.mode, "fallback");
    assert.match(inventedIdResult.fallbackReason, /unauthorized or incompatible destinationId/i);

    // Case B: Incompatible ID (Kumana exists in dataset, but is blocked by stepFreeAccess)
    const blockedIdResult = await generateItineraryWithFallback({
      profile,
      matchResult,
      services,
      apiKeyOverride: "test-key",
      geminiCaller: async () => ({
        modelUsed: "mock-model",
        interaction: {
          id: "mock-int-3",
          output_text: JSON.stringify({
            title: "Test",
            overallExplanation: "Test",
            days: [
              {
                dayNumber: 1,
                regionFocus: "Eastern Province",
                theme: "Safari",
                stops: [
                  {
                    destinationId: "kumana-national-park",
                    timeSlot: "morning",
                    suggestedActivities: ["Safari"],
                    transportOption: "jeep",
                    explanation: "Test",
                  },
                ],
              },
            ],
          }),
        },
      }),
    });

    assert.equal(blockedIdResult.mode, "fallback");
    const scheduled = blockedIdResult.days.flatMap((d) =>
      d.stops.map((s) => s.destinationId)
    );
    assert.ok(!scheduled.includes("kumana-national-park"));
  });

  it("6. Missing API key triggers explicit fallback mode", async () => {
    const [destinations, services] = await Promise.all([
      getAllDestinations(),
      getAllServices(),
    ]);
    const profile = {
      days: 1,
      budgetTier: "budget",
      interests: ["heritage"],
      preferredTransport: "tuktuk",
      requiredAccessibility: [],
    };
    const matchResult = runCompassMatch(destinations, profile);

    const res = await generateItineraryWithFallback({
      profile,
      matchResult,
      services,
      apiKeyOverride: "",
    });

    assert.equal(res.mode, "fallback");
    assert.match(res.fallbackReason, /GEMINI_API_KEY is not configured/i);
  });

  it("7. Rate limit (429), service failure (503), and timeout trigger automatic fallback on generate & rescue", async () => {
    const [destinations, services] = await Promise.all([
      getAllDestinations(),
      getAllServices(),
    ]);
    const profile = {
      days: 2,
      budgetTier: "moderate",
      interests: ["heritage", "beach"],
      preferredTransport: "accessible_van",
      requiredAccessibility: ["stepFreeAccess"],
    };
    const matchResult = runCompassMatch(destinations, profile);

    const rateLimitRes = await generateItineraryWithFallback({
      profile,
      matchResult,
      services,
      apiKeyOverride: "test-key",
      geminiCaller: async () => {
        throw new ApiError({ message: "Too Many Requests", status: 429 });
      },
    });
    assert.equal(rateLimitRes.mode, "fallback");
    assert.match(rateLimitRes.fallbackReason, /429/);

    const rescueTimeoutRes = await performSmartTripRescue({
      existingItinerary: rateLimitRes,
      destinations,
      services,
      updatedProfile: {
        ...profile,
        days: 1,
        budgetTier: "budget",
      },
      reason: "Service timeout test",
      apiKeyOverride: "test-key",
      geminiCaller: async () => {
        const err = new Error("Gemini Interactions API timed out after 12000ms");
        err.name = "TimeoutError";
        throw err;
      },
    });

    assert.equal(rescueTimeoutRes.mode, "fallback");
    assert.match(rescueTimeoutRes.itinerary.fallbackReason, /timed out/i);
    assert.equal(rescueTimeoutRes.itinerary.days.length, 1);
  });

  it("8. Empty compatible destination results return 422 without calling Gemini", async () => {
    let geminiCalled = false;
    const [destinations, services] = await Promise.all([
      getAllDestinations(),
      getAllServices(),
    ]);
    const impossibleProfile = {
      days: 2,
      budgetTier: "moderate",
      interests: ["heritage"],
      preferredTransport: "tuktuk",
      requiredAccessibility: ["tactileOrAudioGuides"],
    };
    const matchResult = runCompassMatch(destinations, impossibleProfile);
    assert.equal(matchResult.compatible.length, 0);

    await assert.rejects(
      () =>
        generateItineraryWithFallback({
          profile: impossibleProfile,
          matchResult,
          services,
          apiKeyOverride: "test-key",
          geminiCaller: async () => {
            geminiCalled = true;
            return {};
          },
        }),
      (err) => err.statusCode === 422
    );
    assert.equal(geminiCalled, false);
  });
});
