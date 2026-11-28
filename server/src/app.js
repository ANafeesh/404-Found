import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import destinationRoutes from "./routes/destinationRoutes.js";
import healthRoutes from "./routes/healthRoutes.js";
import itineraryRoutes from "./routes/itineraryRoutes.js";
import matchRoutes from "./routes/matchRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: env.corsOrigin === "*" ? true : env.corsOrigin.split(",").map((s) => s.trim()),
    })
  );
  app.use(express.json({ limit: "1mb" }));

  app.use("/api", healthRoutes);
  app.use("/api", destinationRoutes);
  app.use("/api", serviceRoutes);
  app.use("/api", matchRoutes);
  app.use("/api", itineraryRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
