import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root .env first, then fallback to cwd .env if present
const rootEnvPath = path.resolve(__dirname, "../../../.env");
dotenv.config({ path: rootEnvPath });
dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  corsOrigin: process.env.CORS_ORIGIN || "*",
  geminiApiKey: (process.env.GEMINI_API_KEY || "").trim(),
  geminiModel: (process.env.GEMINI_MODEL || "gemini-3-flash-preview").trim(),
  geminiSecondaryModel: (process.env.GEMINI_SECONDARY_MODEL || "gemini-3.5-flash-lite").trim(),
  geminiApiVersion: (process.env.GEMINI_API_VERSION || "").trim(),
  geminiTimeoutMs: Number(process.env.GEMINI_TIMEOUT_MS) || 15000,
  nodeEnv: process.env.NODE_ENV || "development",
};
