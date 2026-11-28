import { Router } from "express";
import { MatchRequestSchema } from "../schemas/index.js";
import { runCompassMatch } from "../services/compassMatch.js";
import { getAllDestinations } from "../storage/dataStore.js";

const router = Router();

router.post("/match", async (req, res, next) => {
  try {
    const profile = MatchRequestSchema.parse(req.body ?? {});
    const destinations = await getAllDestinations();
    const result = runCompassMatch(destinations, profile);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
