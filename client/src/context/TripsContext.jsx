import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

const PROFILE_STORAGE_KEY = "ceyloncompass_traveller_profile";

export const DEFAULT_TRAVELLER_PROFILE = {
  days: 3,
  budgetTier: "moderate",
  interests: ["beach", "heritage"],
  preferredTransport: "accessible_van",
  requiredAccessibility: ["stepFreeAccess"],
  preferredRegion: "",
};

function loadStoredProfile() {
  try {
    const raw = window.sessionStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_TRAVELLER_PROFILE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_TRAVELLER_PROFILE,
      ...(parsed && typeof parsed === "object" ? parsed : {}),
    };
  } catch {
    return DEFAULT_TRAVELLER_PROFILE;
  }
}

const TripsContext = createContext(null);

export function TripsProvider({ children }) {
  const [savedTrips, setSavedTrips] = useState([]);
  const [loadingTrips, setLoadingTrips] = useState(true);
  const [tripsError, setTripsError] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedDestinationIds, setSelectedDestinationIds] = useState([]);
  const [travellerProfile, setTravellerProfile] = useState(loadStoredProfile);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        PROFILE_STORAGE_KEY,
        JSON.stringify(travellerProfile)
      );
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, [travellerProfile]);

  const updateTravellerProfile = useCallback((patchOrUpdater) => {
    setTravellerProfile((prev) => {
      const next =
        typeof patchOrUpdater === "function"
          ? patchOrUpdater(prev)
          : { ...prev, ...patchOrUpdater };
      return next;
    });
  }, []);

  const resetTravellerProfile = useCallback(() => {
    setTravellerProfile(DEFAULT_TRAVELLER_PROFILE);
  }, []);

  const refreshTrips = useCallback(async () => {
    setLoadingTrips(true);
    setTripsError(null);
    try {
      const res = await api.listItineraries();
      setSavedTrips(res.itineraries || []);
    } catch (err) {
      setTripsError(err.message || "Could not load saved trips.");
    } finally {
      setLoadingTrips(false);
    }
  }, []);

  useEffect(() => {
    refreshTrips();
  }, [refreshTrips]);

  const removeTrip = useCallback(async (id) => {
    await api.deleteItinerary(id);
    setSavedTrips((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const upsertSavedTrip = useCallback((itinerary) => {
    if (!itinerary?.id) return;
    setSavedTrips((prev) => {
      const exists = prev.some((t) => t.id === itinerary.id);
      if (exists) {
        return prev.map((t) => (t.id === itinerary.id ? itinerary : t));
      }
      return [itinerary, ...prev];
    });
  }, []);

  const toggleSelectedDestination = useCallback((id) => {
    setSelectedDestinationIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const clearSelectedDestinations = useCallback(() => {
    setSelectedDestinationIds([]);
  }, []);

  return (
    <TripsContext.Provider
      value={{
        savedTrips,
        loadingTrips,
        tripsError,
        refreshTrips,
        removeTrip,
        upsertSavedTrip,
        isDrawerOpen,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        selectedDestinationIds,
        setSelectedDestinationIds,
        toggleSelectedDestination,
        clearSelectedDestinations,
        travellerProfile,
        setTravellerProfile,
        updateTravellerProfile,
        resetTravellerProfile,
      }}
    >
      {children}
    </TripsContext.Provider>
  );
}

export function useTrips() {
  const ctx = useContext(TripsContext);
  if (!ctx) {
    throw new Error("useTrips must be used within a TripsProvider");
  }
  return ctx;
}
