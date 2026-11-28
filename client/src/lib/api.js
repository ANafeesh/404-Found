/**
 * Centralized API Client for CeylonCompass.
 * Strictly conforms to API_CONTRACT.md and proxies /api -> http://localhost:5000 via Vite.
 */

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
    return request("/health");
  },

  // 2. Destinations Discovery & Details
  async getDestinations(params = {}) {
    return request(`/destinations${buildQuery(params)}`);
  },

  async getDestinationById(id) {
    return request(`/destinations/${encodeURIComponent(id)}`);
  },

  // 3. Local Services Directory
  async getServices(params = {}) {
    return request(`/services${buildQuery(params)}`);
  },

  // 4. CompassMatch Deterministic Engine
  async matchDestinations(profile = {}) {
    return request("/match", {
      method: "POST",
      body: JSON.stringify(profile),
    });
  },

  // 5. Trip Planner (Gemini + Fallback)
  async generateItinerary(payload) {
    return request("/itineraries/generate", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  // 6. Smart Trip Rescue
  async rescueItinerary(id, payload) {
    return request(`/itineraries/${encodeURIComponent(id)}/rescue`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  // 7. Saved Itineraries CRUD
  async listItineraries() {
    return request("/itineraries");
  },

  async getItineraryById(id) {
    return request(`/itineraries/${encodeURIComponent(id)}`);
  },

  async saveItinerary(itinerary) {
    return request("/itineraries", {
      method: "POST",
      body: JSON.stringify(itinerary),
    });
  },

  async deleteItinerary(id) {
    return request(`/itineraries/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
