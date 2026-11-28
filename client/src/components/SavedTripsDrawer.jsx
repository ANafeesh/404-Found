import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bookmark,
  Calendar,
  Compass,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import { useTrips } from "@/context/TripsContext";
import { PlannerModeBadge } from "./StatusBadge";
import { formatShortDate } from "@/lib/utils";

export function SavedTripsDrawer() {
  const {
    savedTrips,
    loadingTrips,
    tripsError,
    refreshTrips,
    removeTrip,
    isDrawerOpen,
    closeDrawer,
  } = useTrips();
  const [deletingId, setDeletingId] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  useEffect(() => {
    if (!isDrawerOpen) return;
    setConfirmingId(null);
    setDeleteError(null);
    const onKeyDown = (e) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  const handleDelete = async (id) => {
    setDeletingId(id);
    setDeleteError(null);
    try {
      await removeTrip(id);
      setConfirmingId(null);
    } catch (err) {
      setDeleteError(err.message || "Could not delete saved trip.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saved-trips-drawer-title"
    >
      {/* Warm dim scrim matching DESIGN.md Level 3 */}
      <div
        className="fixed inset-0 bg-[#163C3A]/45 backdrop-blur-[2px] transition-opacity"
        onClick={closeDrawer}
      />

      <aside className="relative z-10 w-full max-w-md bg-surface-container-lowest h-full shadow-editorial-lg border-l border-primary/15 flex flex-col">
        <div className="px-6 py-5 bg-ivory border-b border-primary/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-primary-container text-on-primary flex items-center justify-center">
              <Bookmark className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <div>
              <h2
                id="saved-trips-drawer-title"
                className="font-serif text-headline-sm text-primary"
              >
                Saved Trips
              </h2>
              <p className="text-label-md text-on-surface-variant tabular-nums">
                {savedTrips.length} {savedTrips.length === 1 ? "itinerary" : "itineraries"} stored
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close Saved Trips"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {deleteError && (
            <div className="p-3 rounded-lg bg-error-container/40 border border-error/20 text-on-error-container text-body-sm">
              {deleteError}
            </div>
          )}
          {loadingTrips ? (
            <div className="py-12 flex flex-col items-center justify-center text-on-surface-variant gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-secondary" />
              <p className="text-body-sm">Loading your saved itineraries...</p>
            </div>
          ) : tripsError ? (
            <div className="p-4 rounded-xl bg-error-container/40 border border-error/20 text-on-error-container text-body-sm space-y-2">
              <p>{tripsError}</p>
              <button
                type="button"
                onClick={refreshTrips}
                className="text-label-md underline font-semibold"
              >
                Retry
              </button>
            </div>
          ) : savedTrips.length === 0 ? (
            <div className="py-12 px-4 text-center rounded-xl bg-ivory border border-primary/10 space-y-3">
              <div className="w-12 h-12 rounded-full bg-surface-container mx-auto flex items-center justify-center text-secondary">
                <Compass className="w-6 h-6" strokeWidth={1.75} />
              </div>
              <h3 className="font-serif text-headline-sm text-primary">
                No saved journeys yet
              </h3>
              <p className="text-body-sm text-on-surface-variant">
                Build a tailored itinerary with CompassMatch and save it here for Smart Trip Rescue and offline reference.
              </p>
              <Link
                to="/planner"
                onClick={closeDrawer}
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-primary-container text-on-primary text-label-lg hover:bg-primary transition-colors"
              >
                <span>Open Trip Planner</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            savedTrips.map((trip) => {
              const totalStops = (trip.days || []).reduce(
                (acc, day) => acc + (day.stops?.length || 0),
                0
              );
              return (
                <article
                  key={trip.id}
                  className="p-4 rounded-xl bg-ivory border border-primary/10 hover:border-lagoon/40 transition-all space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <PlannerModeBadge mode={trip.mode} />
                    {confirmingId === trip.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDelete(trip.id)}
                          disabled={deletingId === trip.id}
                          className="px-2.5 py-1 rounded bg-error text-white text-[11px] font-bold hover:opacity-90 disabled:opacity-60"
                        >
                          {deletingId === trip.id ? "Deleting..." : "Confirm Delete"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingId(null)}
                          className="px-2 py-1 rounded bg-surface-container text-on-surface-variant text-[11px] font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmingId(trip.id)}
                        aria-label={`Delete ${trip.title}`}
                        className="p-1.5 rounded-md text-outline hover:text-error hover:bg-error-container/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    )}
                  </div>

                  <div>
                    <Link
                      to={`/itineraries/${trip.id}`}
                      onClick={closeDrawer}
                      className="font-serif text-headline-sm text-primary hover:text-secondary transition-colors block leading-snug"
                    >
                      {trip.title}
                    </Link>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-label-md text-on-surface-variant tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-secondary" />
                        {trip.days?.length || trip.profileSnapshot?.days || 1} Days • {totalStops} Stops
                      </span>
                      {trip.updatedAt && (
                        <span>Updated {formatShortDate(trip.updatedAt)}</span>
                      )}
                    </div>
                  </div>

                  {trip.rescueHistory?.length > 0 && (
                    <p className="text-[12px] text-terracotta font-semibold">
                      Smart Trip Rescue applied ({trip.rescueHistory.length}×)
                    </p>
                  )}

                  <div className="pt-2 border-t border-primary/10 flex items-center justify-between">
                    <span className="text-label-caps uppercase text-outline">
                      {trip.profileSnapshot?.budgetTier || "moderate"} tier
                    </span>
                    <Link
                      to={`/itineraries/${trip.id}`}
                      onClick={closeDrawer}
                      className="inline-flex items-center gap-1 text-label-md text-secondary hover:text-primary font-semibold"
                    >
                      <span>View Itinerary</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <div className="p-5 bg-ivory border-t border-primary/10">
          <Link
            to="/planner"
            onClick={closeDrawer}
            className="w-full h-12 rounded-lg bg-primary-container text-on-primary text-label-lg hover:bg-primary transition-colors flex items-center justify-center gap-2"
          >
            <Compass className="w-4 h-4 text-secondary-fixed" />
            <span>Plan a New Sri Lanka Journey</span>
          </Link>
        </div>
      </aside>
    </div>
  );
}
