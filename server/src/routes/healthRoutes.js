import { Router } from "express";
import { env } from "../config/env.js";
import { getAllDestinations, getAllServices } from "../storage/dataStore.js";

const router = Router();

router.get("/health", async (_req, res, next) => {
  try {
    const [destinations, services] = await Promise.all([
      getAllDestinations(),
      getAllServices(),
    ]);
    res.json({
      ok: true,
      service: "ceyloncompass-api",
      tagline: "Explore Sri Lanka. Your Way.",
      geminiConfigured: Boolean(env.geminiApiKey),
      geminiModel: env.geminiModel,
      dataset: {
        destinationsCount: destinations.length,
        servicesCount: services.length,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
