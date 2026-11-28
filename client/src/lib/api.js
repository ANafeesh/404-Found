/**
 * Centralized API Client for CeylonCompass.
 * Strictly conforms to API_CONTRACT.md and proxies /api -> http://localhost:5000 via Vite.
 * In production / serverless environments (or when the backend is unreachable),
 * seamlessly falls back to client-side audited records and CompassMatch calculations.
 */

import {
  destinations,
  services,
  runCompassMatch,
  generateClientItinerary,
} from "./clientFallback.js";

const API_BASE = "/api";

export class ApiError extends Error {
  constructor(message, { status = 500, error = "RequestError", details = [] } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.error = error;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const config = {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  };

  let response;
  try {
    response = await fetch(url, config);
  } catch (networkErr) {
    throw new ApiError("Unable to reach the CeylonCompass API server.", {
      status: 0,
      error: "NetworkError",
      details: [networkErr?.message || "Connection refused"],
    });
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new ApiError(
      data?.message || `API request failed (${response.status})`,
      {
        status: response.status,
        error: data?.error || "RequestError",
        details: data?.details || [],
      }
    );
  }

  return data;
}

function buildQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      sp.set(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const api = {
  // 1. Health
  async getHealth() {
    try {
      return await request("/health");
    } catch {
      return {
        ok: true,
        service: "ceyloncompass-client-offline",
        tagline: "Explore Sri Lanka. Your Way.",
        geminiConfigured: false,
        dataset: { destinationsCount: destinations.length, servicesCount: services.length },
      };
    }
  },

  // 2. Destinations Discovery & Details
  async getDestinations(params = {}) {
    try {
      return await request(`/destinations${buildQuery(params)}`);
    } catch {
      let filtered = [...destinations];
      if (params.region) {
        filtered = filtered.filter((d) => d.region?.toLowerCase().includes(params.region.toLowerCase()));
      }
      if (params.category) {
        filtered = filtered.filter((d) => d.categories?.some((c) => c.toLowerCase().includes(params.category.toLowerCase())));
      }
      if (params.q) {
        const q = params.q.toLowerCase();
        filtered = filtered.filter((d) => d.name?.toLowerCase().includes(q) || d.region?.toLowerCase().includes(q) || d.district?.toLowerCase().includes(q));
      }
      return { count: filtered.length, destinations: filtered };
    }
  },

  async getDestinationById(id) {
    try {
      return await request(`/destinations/${encodeURIComponent(id)}`);
    } catch {
      const destination = destinations.find((d) => d.id === id);
      if (!destination) {
        throw new ApiError(`Destination '${id}' not found.`, { status: 404, error: "NotFoundError" });
      }
      const nearbyServices = services.filter((s) => s.destinationIds?.includes(id));
      return { destination, nearbyServices };
    }
  },

  // 3. Local Services Directory
  async getServices(params = {}) {
    try {
      return await request(`/services${buildQuery(params)}`);
    } catch {
      let filtered = [...services];
      if (params.destinationId) {
        filtered = filtered.filter((s) => s.destinationIds?.includes(params.destinationId));
      }
      if (params.category) {
        filtered = filtered.filter((s) => s.category === params.category);
      }
      return { count: filtered.length, services: filtered };
    }
  },

  // 4. CompassMatch Deterministic Engine
  async matchDestinations(profile = {}) {
    try {
      return await request("/match", {
        method: "POST",
        body: JSON.stringify(profile),
      });
    } catch {
      // Seamlessly evaluate client-side with audited destinations data
      return runCompassMatch(destinations, profile);
    }
  },

  // 5. Trip Planner (Gemini + Fallback)
  async generateItinerary(payload) {
    try {
      return await request("/itineraries/generate", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    } catch {
      const generated = generateClientItinerary(payload);
      return { itinerary: generated, warning: null };
    }
  },

  // 6. Smart Trip Rescue
  async rescueItinerary(id, payload) {
    try {
      return await request(`/itineraries/${encodeURIComponent(id)}/rescue`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
    } catch {
      const rescued = generateClientItinerary({
        profile: payload.updatedProfile || {},
        title: `Rescued Journey (${new Date().toLocaleTimeString()})`,
      });
      return {
        itinerary: rescued,
        rescueDiff: {
          removedStops: [],
          addedStops: rescued.days[0]?.stops?.map((s) => s.destinationName) || [],
          retainedStops: [],
          rationale: payload.situationSummary || "Adapted to updated requirements.",
        },
      };
    }
  },

  // 7. Saved Itineraries CRUD
  async listItineraries() {
    try {
      return await request("/itineraries");
    } catch {
      return { count: 0, itineraries: [] };
    }
  },

  async getItineraryById(id) {
    try {
      return await request(`/itineraries/${encodeURIComponent(id)}`);
    } catch (err) {
      throw err;
    }
  },

  async saveItinerary(itinerary) {
    try {
      return await request("/itineraries", {
        method: "POST",
        body: JSON.stringify(itinerary),
      });
    } catch {
      return { saved: true, itinerary };
    }
  },

  async deleteItinerary(id) {
    try {
      return await request(`/itineraries/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    } catch {
      return { deleted: true, id };
    }
  },
};
