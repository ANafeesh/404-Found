import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { DESTINATION_NAME_FALLBACKS } from "./constants";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatLKR(amount) {
  if (typeof amount !== "number" || Number.isNaN(amount)) return "—";
  return `LKR ${amount.toLocaleString("en-US")}`;
}

export function formatCostRange(costObj) {
  if (!costObj) return "Estimate unavailable";
  if (typeof costObj === "string") return costObj;
  const { min, max } = costObj;
  if (typeof min === "number" && typeof max === "number") {
    return `${formatLKR(min)} – ${max.toLocaleString("en-US")}`;
  }
  return "Approximate local pricing";
}

export function formatShortDate(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function capitalize(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

const TRANSPORT_READABLE = {
  accessible_van: "Ramp-equipped accessible van with level drop-off",
  private_van: "Private air-conditioned van & licensed driver",
  tuktuk: "Local three-wheeler (tuk-tuk) short-hop transfer",
  public: "Public regional bus & Sri Lanka Railways network",
};

const TRANSPORT_SHORT = {
  accessible_van: "Accessible Van",
  private_van: "Private Van",
  tuktuk: "Tuk-Tuk",
  public: "Public Transit",
};

export function formatTransportOption(raw) {
  if (!raw) return "Verify local transfer option before arrival";
  const trimmed = String(raw).trim();
  const key = trimmed.toLowerCase();
  if (TRANSPORT_READABLE[key]) return TRANSPORT_READABLE[key];
  // Replace inline snake_case tokens if returned inside a phrase
  return trimmed
    .replace(/\baccessible_van\b/gi, "accessible van")
    .replace(/\bprivate_van\b/gi, "private van")
    .replace(/\btuktuk\b/gi, "tuk-tuk");
}

export function formatTransportShort(raw) {
  if (!raw) return "Local Transit";
  const key = String(raw).trim().toLowerCase();
  return TRANSPORT_SHORT[key] || capitalize(key.replace(/_/g, " "));
}

export function formatDestinationName(id, customMap = {}) {
  if (!id) return "";
  if (customMap[id]) return customMap[id];
  if (DESTINATION_NAME_FALLBACKS[id]) return DESTINATION_NAME_FALLBACKS[id];
  return String(id)
    .split("-")
    .map((w) => capitalize(w))
    .join(" ");
}

/**
 * Separates combined "AI summary (Smart Trip Rescue re-evaluated...)" strings
 * into a clean primary summary and optional audit note.
 */
export function splitRescueWhyChanged(whyChanged) {
  if (!whyChanged) return { summary: "", auditNote: "" };
  const idx = whyChanged.indexOf(" (Smart Trip Rescue re-evaluated");
  if (idx > 0 && whyChanged.endsWith(")")) {
    return {
      summary: whyChanged.slice(0, idx).trim(),
      auditNote: whyChanged.slice(idx + 2, -1).trim(),
    };
  }
  return { summary: whyChanged, auditNote: "" };
}
