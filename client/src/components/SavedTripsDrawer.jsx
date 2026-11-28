import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bookmark, Loader2, Trash2, X } from "lucide-react";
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
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
        onClick={closeDrawer}
      />

      <aside className="relative z-10 w-full max-w-md bg-surface-container-lowest h-full shadow-editorial-lg border-l border-primary/15 flex flex-col">
        <div className="px-6 py-5 bg-ivory border-b border-primary/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Bookmark className="w-5 h-5 text-secondary shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <div>
              <h2
                id="saved-trips-drawer-title"
                className="font-serif text-headline-sm text-primary"
              >
                My Trips
              </h2>
              <p className="text-label-md text-on-surface-variant tabular-nums" aria-live="polite">
                {savedTrips.length} {savedTrips.length === 1 ? "saved trip" : "saved trips"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close saved trips panel"
            className="w-11 h-11 rounded-md flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-3.5">
          {deleteError && (
            <div role="alert" className="p-3 rounded-md bg-[#FDECE9] border border-error/25 text-[#8C1818] text-body-sm">
              {deleteError}
            </div>
          )}

          {loadingTrips ? (
            <div className="py-12 flex flex-col items-center justify-center text-on-surface-variant gap-3" role="status">
              <Loader2 className="w-6 h-6 animate-spin text-secondary" aria-hidden="true" />
              <p className="text-body-sm">Loading your trips…</p>
            </div>
          ) : tripsError ? (
            <div role="alert" className="p-4 rounded-lg bg-[#FDECE9] border border-error/25 text-[#8C1818] text-body-sm space-y-2">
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
            <div className="py-12 px-5 text-center rounded-lg bg-ivory border border-primary/10 space-y-3">
              <h3 className="font-serif text-headline-sm text-primary">
                No saved trips yet
              </h3>
              <p className="text-body-sm text-on-surface-variant leading-relaxed">
                Plan a trip with your preferences and save it here to view anytime or adjust as your plans change.
              </p>
              <Link
                to="/planner"
                onClick={closeDrawer}
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-md bg-primary-container text-on-primary text-label-lg hover:bg-primary transition-colors"
              >
                <span>Plan My Trip</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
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
                  className="p-4 rounded-lg bg-ivory border border-primary/12 hover:border-lagoon/45 transition-colors space-y-2.5"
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
                          {deletingId === trip.id ? "Deleting…" : "Confirm"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingId(null)}
                          className="px-2 py-1 rounded bg-surface-container text-on-surface text-[11px] font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmingId(trip.id)}
                        aria-label={`Delete ${trip.title}`}
                        className="p-2 rounded text-on-surface-variant hover:text-error hover:bg-error-container/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <div>
                    <Link
                      to={`/itineraries/${trip.id}`}
                      onClick={closeDrawer}
                      className="font-serif text-[19px] font-semibold text-primary hover:text-secondary transition-colors block leading-snug"
                    >
                      {trip.title}
                    </Link>
                    <p className="mt-1 text-label-md text-on-surface-variant tabular-nums">
                      {trip.days?.length || trip.profileSnapshot?.days || 1} days · {totalStops} stops
                      {trip.updatedAt ? ` · Updated ${formatShortDate(trip.updatedAt)}` : ""}
                    </p>
                  </div>

                  {trip.rescueHistory?.length > 0 && (
                    <p className="text-[12px] text-[#9E4E2E] font-semibold">
                      Adjusted Trip ({trip.rescueHistory.length}×)
                    </p>
                  )}

                  <div className="pt-2 border-t border-primary/10 flex items-center justify-between">
                    <span className="text-label-caps uppercase text-on-surface-variant">
                      {trip.profileSnapshot?.budgetTier
                        ? (trip.profileSnapshot.budgetTier.toLowerCase().includes("budget")
                            ? trip.profileSnapshot.budgetTier
                            : `${trip.profileSnapshot.budgetTier} budget`)
                        : "Trip plan"}
                    </span>
                    <Link
                      to={`/itineraries/${trip.id}`}
                      onClick={closeDrawer}
                      className="inline-flex items-center gap-1 text-label-md text-secondary hover:text-primary font-semibold"
                    >
                      <span>View Trip</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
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
            className="w-full h-12 rounded-md bg-primary-container text-on-primary text-label-lg hover:bg-primary transition-colors flex items-center justify-center gap-2"
          >
            <span>Plan a New Trip</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </aside>
    </div>
  );
}
