import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Plus,
  Printer,
  Trash2,
  Wallet,
} from "lucide-react";
import { useTrips } from "@/context/TripsContext";
import { formatDestinationName, formatShortDate, formatTransportShort } from "@/lib/utils";
import { BUDGET_TIER_LABELS } from "@/lib/constants";

export function MyTripsPage() {
  const { savedTrips, removeTrip } = useTrips();
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  const handleDelete = (tripId, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (deleteConfirmId === tripId) {
      removeTrip(tripId);
      setDeleteConfirmId(null);
    } else {
      setDeleteConfirmId(tripId);
    }
  };

  return (
    <div className="flex flex-col w-full min-h-[calc(100vh-72px)] bg-surface">
      {/* Header Section */}
      <section className="w-full bg-ivory border-b border-primary/10 px-margin-mobile md:px-margin py-10 lg:py-12">
        <div className="max-w-[1360px] mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <span className="text-label-caps uppercase tracking-widest text-secondary font-bold">
              Saved Itineraries
            </span>
            <h1 className="font-serif text-display-md-mobile md:text-display-md text-primary tracking-tight">
              My Trips
            </h1>
            <p className="text-body-lg text-on-surface-variant leading-relaxed">
              View, adjust, and print all your personalized Sri Lanka itineraries in one place.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-lg bg-surface-container-lowest border border-border-subtle tabular-nums text-center">
              <span className="text-label-caps uppercase text-on-surface-variant block">
                Total Saved
              </span>
              <span className="font-serif text-headline-sm text-primary font-bold">
                {savedTrips.length} {savedTrips.length === 1 ? "trip" : "trips"}
              </span>
            </div>

            <Link
              to="/planner"
              className="inline-flex items-center gap-2 h-12 px-5 rounded-md bg-primary text-on-primary text-label-lg hover:bg-primary-hover transition-colors font-semibold shadow-sm"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Plan a New Trip</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Trips Content */}
      <section className="w-full max-w-[1360px] mx-auto px-margin-mobile md:px-margin py-10 lg:py-12 flex-1">
        {savedTrips.length === 0 ? (
          <div className="p-12 sm:p-16 text-center bg-surface-container-lowest rounded-xl border border-border-subtle space-y-4 max-w-xl mx-auto shadow-sm">
            <div className="w-14 h-14 rounded-full bg-soft-sage flex items-center justify-center text-primary mx-auto">
              <Bookmark className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-serif text-headline-sm text-primary">
                No saved trips yet
              </h2>
              <p className="text-body-md text-on-surface-variant">
                You haven&apos;t saved any trip plans yet. Start with our Trip Planner or explore Sri Lanka&apos;s verified destinations.
              </p>
            </div>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/planner"
                className="h-11 px-5 rounded-md bg-primary text-on-primary text-label-lg hover:bg-primary-hover transition-colors font-semibold shadow-sm inline-flex items-center gap-2"
              >
                <span>Plan My Trip</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/discover"
                className="h-11 px-5 rounded-md bg-ivory text-primary border border-primary/20 text-label-lg hover:bg-surface-container transition-colors inline-flex items-center"
              >
                Explore Places
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedTrips.map((trip) => {
              const daysCount = trip.days?.length || 1;
              const totalStops = (trip.days || []).reduce(
                (sum, d) => sum + (d.stops?.length || 0),
                0
              );
              const stopNames = [];
              (trip.days || []).forEach((d) => {
                (d.stops || []).forEach((s) => {
                  if (s.destinationName && !stopNames.includes(s.destinationName)) {
                    stopNames.push(s.destinationName);
                  }
                });
              });

              const isConfirmingDelete = deleteConfirmId === trip.id;

              return (
                <article
                  key={trip.id}
                  className="bg-surface-container-lowest rounded-xl border border-border-subtle hover:border-primary/30 transition-all p-6 flex flex-col justify-between gap-5 shadow-sm"
                >
                  <div className="space-y-3.5">
                    {/* Header Row */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-soft-sage text-primary text-[11px] font-bold uppercase tracking-wider">
                        {trip.mode === "fallback" ? "Standard Plan" : "Suggested Plan"}
                      </span>

                      <span className="text-[12px] text-on-surface-variant flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {trip.updatedAt ? formatShortDate(trip.updatedAt) : "Saved"}
                      </span>
                    </div>

                    {/* Trip Title */}
                    <div>
                      <Link
                        to={`/itineraries/${trip.id}`}
                        state={{ itinerary: trip, saved: true }}
                        className="group"
                      >
                        <h2 className="font-serif text-[20px] font-semibold text-primary group-hover:text-secondary transition-colors leading-snug">
                          {trip.title || "Custom Sri Lanka Journey"}
                        </h2>
                      </Link>
                      <p className="text-[13px] text-on-surface-variant line-clamp-2 mt-1">
                        {trip.overallExplanation || "Personalized route through Sri Lanka."}
                      </p>
                    </div>

                    {/* Metadata Strip */}
                    <div className="flex flex-wrap items-center gap-3 text-[12px] text-on-surface pt-1 border-t border-border-subtle">
                      <span className="inline-flex items-center gap-1 font-semibold text-primary">
                        <Calendar className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                        {daysCount} {daysCount === 1 ? "day" : "days"} · {totalStops} {totalStops === 1 ? "stop" : "stops"}
                      </span>

                      <span className="inline-flex items-center gap-1 text-on-surface-variant">
                        <Wallet className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                        {BUDGET_TIER_LABELS[trip.profileSnapshot?.budgetTier] || "Moderate"}
                      </span>

                      {trip.profileSnapshot?.preferredTransport && (
                        <span className="text-on-surface-variant">
                          · {formatTransportShort(trip.profileSnapshot.preferredTransport)}
                        </span>
                      )}
                    </div>

                    {/* Stops Preview */}
                    {stopNames.length > 0 && (
                      <div className="space-y-1.5 pt-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant block">
                          Included Stops:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {stopNames.slice(0, 3).map((name) => (
                            <span
                              key={name}
                              className="px-2 py-0.5 rounded bg-ivory border border-border-subtle text-[11px] text-on-surface font-medium truncate max-w-[200px]"
                            >
                              {name}
                            </span>
                          ))}
                          {stopNames.length > 3 && (
                            <span className="px-1.5 py-0.5 rounded bg-surface-container text-[11px] text-on-surface-variant font-medium">
                              +{stopNames.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions Row */}
                  <div className="pt-4 border-t border-border-subtle flex items-center justify-between gap-2">
                    <Link
                      to={`/itineraries/${trip.id}`}
                      state={{ itinerary: trip, saved: true }}
                      className="inline-flex items-center gap-1.5 h-10 px-4 rounded-md bg-primary text-on-primary text-label-md hover:bg-primary-hover transition-colors font-semibold"
                    >
                      <span>View Trip</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>

                    <div className="flex items-center gap-1">
                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1 bg-[#FEE2E2] p-1 rounded-md">
                          <button
                            type="button"
                            onClick={(e) => handleDelete(trip.id, e)}
                            className="px-2.5 py-1 text-[11px] font-bold text-error bg-white rounded border border-error/30 hover:bg-error hover:text-white transition-colors"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setDeleteConfirmId(null);
                            }}
                            className="px-1.5 py-1 text-[11px] text-on-surface-variant hover:text-primary"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => handleDelete(trip.id, e)}
                          title="Remove saved trip"
                          aria-label={`Remove saved trip ${trip.title || trip.id}`}
                          className="p-2 rounded-md text-on-surface-variant hover:text-error hover:bg-[#FEE2E2] transition-colors"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
