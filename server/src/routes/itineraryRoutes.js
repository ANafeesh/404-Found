import crypto from "node:crypto";
import { Router } from "express";
import { HttpError } from "../middleware/errorHandler.js";
import {
  GenerateItineraryRequestSchema,
  ItinerarySchema,
  RescueItineraryRequestSchema,
} from "../schemas/index.js";
import { runCompassMatch } from "../services/compassMatch.js";
import { generateItineraryWithFallback } from "../services/geminiPlanner.js";
import { performSmartTripRescue } from "../services/rescueService.js";
import { getAllDestinations, getAllServices } from "../storage/dataStore.js";
import {
  deleteItinerary,
  getItineraryById,
  listItineraries,
  saveItinerary,
} from "../storage/itineraryRepo.js";

const router = Router();

router.post("/itineraries/generate", async (req, res, next) => {
  try {
    const payload = GenerateItineraryRequestSchema.parse(req.body ?? {});
    const [destinations, services] = await Promise.all([
      getAllDestinations(),
      getAllServices(),
    ]);

    const matchResult = runCompassMatch(destinations, payload.profile);
    const itinerary = await generateItineraryWithFallback({
      profile: payload.profile,
      matchResult,
      services,
      selectedDestinationIds: payload.selectedDestinationIds,
      title: payload.title,
      preferFallback: payload.preferFallback,
    });

    if (payload.save) {
      await saveItinerary(itinerary);
    }

    res.status(payload.save ? 201 : 200).json({
      itinerary,
      mode: itinerary.mode,
      saved: Boolean(payload.save),
      matchSummary: matchResult.summary,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/itineraries/:id/rescue", async (req, res, next) => {
  try {
    const existingItinerary = await getItineraryById(req.params.id);
    if (!existingItinerary) {
      throw new HttpError(404, `Saved itinerary not found: ${req.params.id}`);
    }

    const payload = RescueItineraryRequestSchema.parse(req.body ?? {});
    const [destinations, services] = await Promise.all([
      getAllDestinations(),
      getAllServices(),
    ]);

    const rescueOutcome = await performSmartTripRescue({
      existingItinerary,
      destinations,
      services,
      updatedProfile: payload.updatedProfile,
      reason: payload.reason,
      preferFallback: payload.preferFallback,
    });

    await saveItinerary(rescueOutcome.itinerary);

    res.json(rescueOutcome);
  } catch (err) {
    next(err);
  }
});

router.get("/itineraries", async (_req, res, next) => {
  try {
    const itineraries = await listItineraries();
    res.json({
      count: itineraries.length,
      itineraries,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/itineraries/:id", async (req, res, next) => {
  try {
    const itinerary = await getItineraryById(req.params.id);
    if (!itinerary) {
      throw new HttpError(404, `Saved itinerary not found: ${req.params.id}`);
    }
    res.json({ itinerary });
  } catch (err) {
    next(err);
  }
});

router.post("/itineraries", async (req, res, next) => {
  try {
    const now = new Date().toISOString();
    const candidate = {
      ...(req.body ?? {}),
      id: req.body?.id || `itin-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: req.body?.createdAt || now,
      updatedAt: now,
    };
    const validated = ItinerarySchema.parse(candidate);
    const saved = await saveItinerary(validated);
    res.status(201).json({
      saved: true,
      itinerary: saved,
    });
  } catch (err) {
    next(err);
  }
});

router.delete("/itineraries/:id", async (req, res, next) => {
  try {
    const deleted = await deleteItinerary(req.params.id);
    if (!deleted) {
      throw new HttpError(404, `Saved itinerary not found: ${req.params.id}`);
    }
    res.json({
      deleted: true,
      id: req.params.id,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
