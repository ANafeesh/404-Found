import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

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
