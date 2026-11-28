import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { createApp } from "../src/app.js";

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

describe("CeylonCompass REST API Verification", () => {
  it("GET /api/health returns service status and dataset counts", async () => {
    const { status, data } = await requestJson("/health");
    assert.equal(status, 200);
    assert.equal(data.ok, true);
    assert.equal(data.service, "ceyloncompass-api");
    assert.equal(data.dataset.destinationsCount, 10);
    assert.equal(data.dataset.servicesCount, 15);
  });

  it("GET /api/destinations returns full dataset and supports filtering", async () => {
    const all = await requestJson("/destinations");
    assert.equal(all.status, 200);
    assert.equal(all.data.count, 10);

    const eastern = await requestJson("/destinations?region=Eastern");
    assert.equal(eastern.status, 200);
    assert.ok(eastern.data.count >= 7);

    const budgetWildlife = await requestJson("/destinations?category=wildlife");
    assert.equal(budgetWildlife.status, 200);
    assert.ok(budgetWildlife.data.destinations.some((d) => d.id === "kumana-national-park"));

    const search = await requestJson("/destinations?q=Oluvil");
    assert.equal(search.status, 200);
    assert.equal(search.data.count, 1);
    assert.equal(search.data.destinations[0].id, "deegavapi-stupa");
  });

  it("GET /api/destinations/:id returns destination + nearby services, and 404 when missing", async () => {
    const detail = await requestJson("/destinations/pasikudah-beach");
    assert.equal(detail.status, 200);
    assert.equal(detail.data.destination.id, "pasikudah-beach");
    assert.ok(Array.isArray(detail.data.nearbyServices));
    assert.ok(detail.data.nearbyServices.length >= 1);

    const missing = await requestJson("/destinations/non-existent-place");
    assert.equal(missing.status, 404);
    assert.equal(missing.data.error, "NotFound");
  });

  it("GET /api/services supports destinationId, category, and accessibleOnly filters", async () => {
    const all = await requestJson("/services");
    assert.equal(all.status, 200);
    assert.equal(all.data.count, 15);

    const accessible = await requestJson("/services?accessibleOnly=true");
    assert.equal(accessible.status, 200);
    assert.ok(accessible.data.count >= 4);
    assert.ok(
      accessible.data.services.every((s) => s.accessibilityConfirmed === "confirmed")
    );

    const medical = await requestJson("/services?category=medical_pharmacy");
    assert.equal(medical.status, 200);
    assert.ok(medical.data.count >= 3);
  });

  it("POST /api/match handles empty preferences cleanly and normalizes scores 0-100", async () => {
    const { status, data } = await requestJson("/match", {
      method: "POST",
      body: JSON.stringify({}),
    });
    assert.equal(status, 200);
    assert.equal(data.summary.totalEvaluated, 10);
    assert.equal(data.summary.compatibleCount, 10);
    for (const item of data.compatible) {
      assert.ok(item.score >= 0 && item.score <= 100);
      assert.equal(item.matchCategory, "compatible");
    }
  });

  it("POST /api/match enforces hard accessibility blocking and separates unknown requirements", async () => {
    const { status, data } = await requestJson("/match", {
      method: "POST",
      body: JSON.stringify({
        days: 3,
        budgetTier: "flexible",
        interests: ["wildlife", "nature", "photography"],
        preferredTransport: "private_van",
        requiredAccessibility: ["stepFreeAccess", "wheelchairRestroom"],
      }),
    });
    assert.equal(status, 200);

    // Kumana matches all interests, budget, and private_van — MUST STILL be incompatible due to accessibility
    const kumana = data.incompatible.find(
      (d) => d.destinationId === "kumana-national-park"
    );
    assert.ok(kumana, "Kumana must be blocked as incompatible");
    assert.equal(kumana.accessibleSafe, false);
    assert.ok(kumana.blockingReasons.length >= 2);
    assert.ok(kumana.score > 50, "High non-accessibility suitability must never override accessibility gate");

    // Deegavapi & Arugam Bay have unknown accessibility — must go to needsVerification
    const deegavapi = data.needsVerification.find(
      (d) => d.destinationId === "deegavapi-stupa"
    );
    assert.ok(deegavapi, "Deegavapi should require verification when stepFreeAccess/wheelchairRestroom are unknown");
    assert.ok(deegavapi.unknownRequiredAttributes.includes("stepFreeAccess"));

    // Compatible destinations have all required accessibility confirmed
    assert.ok(data.compatible.length >= 3);
    assert.ok(data.compatible.every((c) => c.accessibleSafe === true));
  });

  it("POST /api/itineraries/generate (fallback), persistence CRUD, and Smart Trip Rescue work end-to-end", async () => {
    // 1. Generate initial 3-day trip with NO mobility requirements (includes Kumana/Arugam/Pasikudah)
    const genRes = await requestJson("/itineraries/generate", {
      method: "POST",
      body: JSON.stringify({
        title: "Eastern Sri Lanka Explorer",
        preferFallback: true,
        save: true,
        profile: {
          days: 3,
          budgetTier: "flexible",
          interests: ["wildlife", "beach", "heritage"],
          preferredTransport: "private_van",
          requiredAccessibility: [],
          preferredRegion: "Eastern Province",
        },
      }),
    });
    assert.equal(genRes.status, 201);
    assert.equal(genRes.data.mode, "fallback");
    assert.equal(genRes.data.saved, true);
    const createdId = genRes.data.itinerary.id;
    assert.ok(createdId);

    // 2. Verify persistence via GET /api/itineraries & GET /api/itineraries/:id
    const listRes = await requestJson("/itineraries");
    assert.equal(listRes.status, 200);
    assert.ok(listRes.data.itineraries.some((i) => i.id === createdId));

    const getRes = await requestJson(`/itineraries/${createdId}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.data.itinerary.title, "Eastern Sri Lanka Explorer");

    // 3. Trigger Smart Trip Rescue: sudden wheelchair requirement + budget reduction + 2 days
    const rescueRes = await requestJson(`/itineraries/${createdId}/rescue`, {
      method: "POST",
      body: JSON.stringify({
        preferFallback: true,
        reason: "Sudden ankle injury requiring step-free access, wheelchair restroom, and lower budget",
        updatedProfile: {
          days: 2,
          budgetTier: "budget",
          interests: ["heritage", "beach", "culture"],
          preferredTransport: "accessible_van",
          requiredAccessibility: ["stepFreeAccess", "wheelchairRestroom"],
          preferredRegion: "Eastern Province",
        },
      }),
    });
    assert.equal(rescueRes.status, 200);
    assert.equal(rescueRes.data.itinerary.days.length <= 2, true);
    assert.ok(rescueRes.data.rescueDiff.whatChanged.length >= 1);
    assert.ok(rescueRes.data.rescueDiff.whyChanged.length > 10);

    // Ensure no incompatible or unverified stops are inside rescued itinerary days
    const scheduledIds = rescueRes.data.itinerary.days.flatMap((d) =>
      d.stops.map((s) => s.destinationId)
    );
    assert.ok(!scheduledIds.includes("kumana-national-park"));
    assert.ok(!scheduledIds.includes("deegavapi-stupa"));
    assert.ok(rescueRes.data.itinerary.unverifiedAlternatives.length >= 1);

    // 4. Delete saved itinerary and verify removal
    const delRes = await requestJson(`/itineraries/${createdId}`, {
      method: "DELETE",
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.data.deleted, true);

    const afterDel = await requestJson(`/itineraries/${createdId}`);
    assert.equal(afterDel.status, 404);
  });

  it("POST /api/itineraries saves custom itinerary and rejects invalid payloads", async () => {
    const badMatch = await requestJson("/match", {
      method: "POST",
      body: JSON.stringify({
        days: 99,
        budgetTier: "ultra-luxury",
        requiredAccessibility: ["teleportation"],
      }),
    });
    assert.equal(badMatch.status, 400);
    assert.equal(badMatch.data.error, "ValidationError");

    const badRescue = await requestJson("/itineraries/missing-id/rescue", {
      method: "POST",
      body: JSON.stringify({}),
    });
    assert.equal(badRescue.status, 404);

    // Impossible accessibility requirement (tactileOrAudioGuides is unavailable/unknown everywhere) -> 422
    const impossible = await requestJson("/itineraries/generate", {
      method: "POST",
      body: JSON.stringify({
        preferFallback: true,
        profile: {
          days: 2,
          budgetTier: "moderate",
          interests: ["heritage"],
          preferredTransport: "tuktuk",
          requiredAccessibility: ["tactileOrAudioGuides"],
        },
      }),
    });
    assert.equal(impossible.status, 422);

    // Save valid itinerary explicitly via POST /api/itineraries
    const gen = await requestJson("/itineraries/generate", {
      method: "POST",
      body: JSON.stringify({
        preferFallback: true,
        save: false,
        profile: { days: 1, budgetTier: "budget", interests: ["heritage"] },
      }),
    });
    assert.equal(gen.status, 200);

    const saveRes = await requestJson("/itineraries", {
      method: "POST",
      body: JSON.stringify(gen.data.itinerary),
    });
    assert.equal(saveRes.status, 201);
    assert.equal(saveRes.data.saved, true);

    await requestJson(`/itineraries/${saveRes.data.itinerary.id}`, {
      method: "DELETE",
    });
  });
});
