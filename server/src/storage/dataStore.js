import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, "../../data");

let destinationsCache = null;
let servicesCache = null;

async function readJsonFile(filename) {
  const filePath = path.join(DATA_DIR, filename);
  const raw = await fs.readFile(filePath, "utf-8");
  return JSON.parse(raw);
}

export async function getAllDestinations() {
  if (!destinationsCache) {
    destinationsCache = await readJsonFile("destinations.json");
  }
  return destinationsCache;
}

export async function getDestinationById(id) {
  const destinations = await getAllDestinations();
  return destinations.find((d) => d.id === id) || null;
}

export async function getAllServices() {
  if (!servicesCache) {
    servicesCache = await readJsonFile("services.json");
  }
  return servicesCache;
}

export async function getServicesForDestination(destinationId) {
  const services = await getAllServices();
  return services.filter((s) => s.destinationIds.includes(destinationId));
}

export function clearDataCache() {
  destinationsCache = null;
  servicesCache = null;
}
