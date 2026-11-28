import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// In serverless environments (like Vercel), the root directory is read-only.
// If process.env.VERCEL is set, fallback to os.tmpdir() for writable storage.
const isVercel = Boolean(process.env.VERCEL);
const DEFAULT_STORE_PATH = isVercel
  ? path.join(os.tmpdir(), "ceyloncompass-itineraries.json")
  : path.resolve(__dirname, "../../data/itineraries.json");

let writeQueue = Promise.resolve();

function enqueueWrite(task) {
  const run = writeQueue.then(task, task);
  writeQueue = run.catch(() => {});
  return run;
}

async function ensureStoreFile(storePath) {
  try {
    await fs.access(storePath);
  } catch {
    await fs.mkdir(path.dirname(storePath), { recursive: true });
    await fs.writeFile(
      storePath,
      JSON.stringify({ itineraries: [] }, null, 2),
      "utf-8"
    );
  }
}

async function readStore(storePath = DEFAULT_STORE_PATH) {
  await ensureStoreFile(storePath);
  const raw = await fs.readFile(storePath, "utf-8");
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed?.itineraries) ? parsed.itineraries : [];
}

async function writeStore(itineraries, storePath = DEFAULT_STORE_PATH) {
  await ensureStoreFile(storePath);
  const tempPath = `${storePath}.tmp`;
  await fs.writeFile(
    tempPath,
    JSON.stringify({ itineraries }, null, 2),
    "utf-8"
  );
  await fs.rename(tempPath, storePath);
}

export async function listItineraries(storePath = DEFAULT_STORE_PATH) {
  const list = await readStore(storePath);
  return list.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
}

export async function getItineraryById(id, storePath = DEFAULT_STORE_PATH) {
  const list = await readStore(storePath);
  return list.find((item) => item.id === id) || null;
}

export async function saveItinerary(itinerary, storePath = DEFAULT_STORE_PATH) {
  return enqueueWrite(async () => {
    const list = await readStore(storePath);
    const index = list.findIndex((item) => item.id === itinerary.id);
    if (index >= 0) {
      list[index] = itinerary;
    } else {
      list.unshift(itinerary);
    }
    await writeStore(list, storePath);
    return itinerary;
  });
}

export async function deleteItinerary(id, storePath = DEFAULT_STORE_PATH) {
  return enqueueWrite(async () => {
    const list = await readStore(storePath);
    const next = list.filter((item) => item.id !== id);
    if (next.length === list.length) {
      return false;
    }
    await writeStore(next, storePath);
    return true;
  });
}
