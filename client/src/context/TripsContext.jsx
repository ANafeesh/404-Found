import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

const TripsContext = createContext(null);

export function TripsProvider({ children }) {
  const [savedTrips, setSavedTrips] = useState([]);
  const [loadingTrips, setLoadingTrips] = useState(true);
  const [tripsError, setTripsError] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedDestinationIds, setSelectedDestinationIds] = useState([]);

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
