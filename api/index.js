import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";

import destinationRoutes from "../server/src/routes/destinationRoutes.js";
import healthRoutes from "../server/src/routes/healthRoutes.js";
import itineraryRoutes from "../server/src/routes/itineraryRoutes.js";
import matchRoutes from "../server/src/routes/matchRoutes.js";
import serviceRoutes from "../server/src/routes/serviceRoutes.js";
import { errorHandler, notFoundHandler } from "../server/src/middleware/errorHandler.js";

const app = express();

app.use(
  cors({
    origin: "*",
  })
);
app.use(express.json({ limit: "1mb" }));

// Route handlers
app.use("/api", healthRoutes);
app.use("/api", destinationRoutes);
app.use("/api", serviceRoutes);
app.use("/api", matchRoutes);
app.use("/api", itineraryRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
