import { Router } from "express";
import { getAllServices } from "../storage/dataStore.js";

const router = Router();

router.get("/services", async (req, res, next) => {
  try {
    const { destinationId, category, region, accessibleOnly } = req.query;
    let list = await getAllServices();

    if (destinationId) {
      const target = String(destinationId).trim();
      list = list.filter((s) => s.destinationIds.includes(target));
    }
    if (category) {
      const target = String(category).trim().toLowerCase();
      list = list.filter((s) => s.category.toLowerCase() === target);
    }
    if (region) {
      const target = String(region).trim().toLowerCase();
      list = list.filter((s) => s.region.toLowerCase().includes(target));
    }
    if (String(accessibleOnly).toLowerCase() === "true") {
      list = list.filter((s) => s.accessibilityConfirmed === "confirmed");
    }

    res.json({
      count: list.length,
      services: list,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
