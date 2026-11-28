import { Router } from "express";
import { HttpError } from "../middleware/errorHandler.js";
import {
  getAllDestinations,
  getDestinationById,
  getServicesForDestination,
} from "../storage/dataStore.js";

const router = Router();

router.get("/destinations", async (req, res, next) => {
  try {
    const { region, category, budgetTier, transport, q } = req.query;
    let list = await getAllDestinations();

    if (region) {
      const target = String(region).trim().toLowerCase();
      list = list.filter((d) => d.region.toLowerCase().includes(target));
    }
    if (category) {
      const target = String(category).trim().toLowerCase();
      list = list.filter((d) =>
        d.categories.some((c) => c.toLowerCase().includes(target))
      );
    }
    if (budgetTier) {
      const target = String(budgetTier).trim().toLowerCase();
      list = list.filter((d) => d.budgetTier.toLowerCase() === target);
    }
    if (transport) {
      const target = String(transport).trim().toLowerCase();
      list = list.filter((d) =>
        d.transportAccess.some((t) => t.toLowerCase() === target)
      );
    }
    if (q) {
      const query = String(q).trim().toLowerCase();
      list = list.filter(
        (d) =>
          d.name.toLowerCase().includes(query) ||
          d.region.toLowerCase().includes(query) ||
          d.district.toLowerCase().includes(query) ||
          d.description.toLowerCase().includes(query) ||
          d.categories.some((c) => c.toLowerCase().includes(query))
      );
    }

    res.json({
      count: list.length,
      destinations: list,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/destinations/:id", async (req, res, next) => {
  try {
    const destination = await getDestinationById(req.params.id);
    if (!destination) {
      throw new HttpError(404, `Destination not found: ${req.params.id}`);
    }
    const nearbyServices = await getServicesForDestination(destination.id);
    res.json({
      destination,
      nearbyServices,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
