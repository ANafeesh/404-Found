import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  Accessibility,
  Bookmark,
  Compass,
  Menu,
  ShieldCheck,
  X,
} from "lucide-react";
import { useTrips } from "@/context/TripsContext";
import { SavedTripsDrawer } from "./SavedTripsDrawer";
import { cn } from "@/lib/utils";

function CompassBrandMark({ className = "w-8 h-8" }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="#163C3A" />
      <circle cx="18" cy="18" r="11" stroke="#FAF8F3" strokeWidth="1.6" />
      <path d="M18 8.5L21.2 18L18 27.5L14.8 18L18 8.5Z" fill="#C46B48" />
      <path d="M18 8.5L21.2 18H14.8L18 8.5Z" fill="#a1f1ea" />
      <circle cx="18" cy="18" r="2.2" fill="#FAF8F3" />
    </svg>
  );
}

const NAV_ITEMS = [
  { to: "/", label: "Home", end: true },
  { to: "/discover", label: "Destination Explorer" },
  { to: "/planner", label: "AI Trip Planner" },
  { to: "/services", label: "Local Services" },
];

export function Layout({ children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { savedTrips, openDrawer } = useTrips();
  const location = useLocation();
  const latestTrip = savedTrips[0];
  const isItineraryRoute = location.pathname.startsWith("/itineraries/");

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Skip to main content for keyboard accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-primary focus:text-on-primary focus:text-label-lg"
      >
        Skip to main content
      </a>

      {/* Fixed Stitch Editorial Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-ivory/95 backdrop-blur-md border-b border-primary/10 shadow-[0_1px_8px_rgba(0,0,0,0.04)] no-print">
        <div className="h-20 max-w-[1360px] mx-auto px-margin-mobile md:px-margin flex items-center justify-between gap-4">
          {/* Left: Brand + Accessibility First pill */}
          <div className="flex items-center gap-5 shrink-0">
            <Link
              to="/"
              className="flex items-center gap-2.5 group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
            >
              <CompassBrandMark className="w-8 h-8 shrink-0 transition-transform duration-300 group-hover:scale-105" />
              <span className="font-serif text-headline-sm text-primary-container tracking-tight">
                CeylonCompass
              </span>
            </Link>

            <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary-container/40 text-on-secondary-container border border-secondary/20">
              <ShieldCheck className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
              <span className="text-label-caps uppercase">Accessibility First</span>
            </div>
          </div>

          {/* Center Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-6"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "text-label-lg transition-colors py-1",
                    isActive
                      ? "text-primary font-bold border-b-2 border-primary-container pb-1"
                      : "text-on-surface-variant hover:text-on-surface"
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}

            {latestTrip ? (
              <Link
                to={`/itineraries/${latestTrip.id}`}
                className={cn(
                  "text-label-lg transition-colors py-1",
                  isItineraryRoute
                    ? "text-primary font-bold border-b-2 border-primary-container pb-1"
                    : "text-on-surface-variant hover:text-on-surface"
                )}
              >
                My Itinerary
              </Link>
            ) : (
              <button
                type="button"
                onClick={openDrawer}
                className={cn(
                  "text-label-lg transition-colors py-1",
                  isItineraryRoute
                    ? "text-primary font-bold border-b-2 border-primary-container pb-1"
                    : "text-on-surface-variant hover:text-on-surface"
                )}
              >
                My Itinerary
              </button>
            )}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Open Saved Trips (${savedTrips.length})`}
              className="inline-flex items-center gap-2 h-11 px-3.5 rounded-lg bg-surface-container-lowest border border-primary/15 text-primary hover:bg-surface-container-low transition-colors text-label-md"
            >
              <Bookmark className="w-4 h-4 text-secondary" strokeWidth={1.75} />
              <span className="hidden sm:inline">Saved Trips</span>
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-bold tabular-nums">
                {savedTrips.length}
              </span>
            </button>

            <Link
              to="/planner"
              className="hidden sm:inline-flex items-center justify-center gap-2 h-12 px-5 rounded-lg bg-primary-container text-on-primary text-label-lg hover:bg-primary transition-colors shadow-sm"
            >
              <Compass className="w-4 h-4 text-secondary-fixed" strokeWidth={1.75} />
              <span>Plan My Trip</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden flex items-center justify-center w-11 h-11 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" strokeWidth={1.75} />
              ) : (
                <Menu className="w-5 h-5" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Panel */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-ivory border-t border-primary/10 px-margin-mobile py-4 space-y-2 shadow-editorial-md">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "block px-4 py-3 rounded-lg text-label-lg transition-colors",
                    isActive
                      ? "bg-primary-container text-on-primary"
                      : "text-on-surface hover:bg-surface-container"
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openDrawer();
              }}
              className="w-full text-left px-4 py-3 rounded-lg text-label-lg text-on-surface hover:bg-surface-container flex items-center justify-between"
            >
              <span>Saved Trips &amp; My Itinerary</span>
              <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-label-md tabular-nums">
                {savedTrips.length}
              </span>
            </button>
            <Link
              to="/planner"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full text-center py-3 rounded-lg bg-primary text-on-primary text-label-lg"
            >
              Plan My Trip
            </Link>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main id="main-content" className="w-full pt-20 flex-1">
        {children}
      </main>

      {/* Editorial Footer faithful to Stitch */}
      <footer className="w-full bg-ivory border-t border-primary/10 text-on-surface-variant pt-space-xl pb-space-lg no-print">
        <div className="max-w-[1360px] mx-auto px-margin-mobile md:px-margin">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-space-xl pb-space-xl">
            <div className="lg:col-span-2 space-y-4 pr-0 lg:pr-6">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <CompassBrandMark className="w-7 h-7" />
                <span className="font-serif text-headline-sm text-primary tracking-tight">
                  CeylonCompass
                </span>
              </Link>
              <p className="text-body-sm text-on-surface-variant leading-relaxed max-w-sm">
                Explore Sri Lanka. Your Way. An editorial, accessibility-first travel companion pairing deterministic CompassMatch filtering with transparent verification data.
              </p>
              <div className="flex items-center gap-2 text-on-secondary-container">
                <Accessibility className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span className="text-label-md">
                  Honest physical, sensory &amp; transit status — never presenting unknown data as confirmed.
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-serif text-headline-sm text-primary">
                Regional Guides
              </h3>
              <ul className="space-y-2 text-body-sm">
                <li>
                  <Link
                    to="/discover?region=Eastern+Province"
                    className="hover:text-primary transition-colors"
                  >
                    Eastern Province
                  </Link>
                </li>
                <li>
                  <Link
                    to="/discover?region=North+Central+Province"
                    className="hover:text-primary transition-colors"
                  >
                    Polonnaruwa Heritage
                  </Link>
                </li>
                <li>
                  <Link
                    to="/discover?region=Uva+Province"
                    className="hover:text-primary transition-colors"
                  >
                    Uva Highlands (Ella)
                  </Link>
                </li>
                <li>
                  <Link
                    to="/discover?region=Eastern-Uva+Border"
                    className="hover:text-primary transition-colors"
                  >
                    Gal Oya Reserve
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="font-serif text-headline-sm text-primary">
                Plan &amp; Navigate
              </h3>
              <ul className="space-y-2 text-body-sm">
                <li>
                  <Link to="/discover" className="hover:text-primary transition-colors">
                    CompassMatch Explorer
                  </Link>
                </li>
                <li>
                  <Link to="/planner" className="hover:text-primary transition-colors">
                    AI Trip Planner
                  </Link>
                </li>
                <li>
                  <Link to="/services" className="hover:text-primary transition-colors">
                    Local Support Directory
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={openDrawer}
                    className="hover:text-primary transition-colors"
                  >
                    Saved Itineraries
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="font-serif text-headline-sm text-primary">
                Local Services
              </h3>
              <ul className="space-y-2 text-body-sm">
                <li>
                  <Link
                    to="/services?category=accessible_transport"
                    className="hover:text-primary transition-colors"
                  >
                    Accessible Transport
                  </Link>
                </li>
                <li>
                  <Link
                    to="/services?category=medical_pharmacy"
                    className="hover:text-primary transition-colors"
                  >
                    Medical &amp; Hospitals
                  </Link>
                </li>
                <li>
                  <Link
                    to="/services?category=restroom_reststop"
                    className="hover:text-primary transition-colors"
                  >
                    Restrooms &amp; Rest Stops
                  </Link>
                </li>
                <li>
                  <Link
                    to="/services?category=guide_rental"
                    className="hover:text-primary transition-colors"
                  >
                    Guides &amp; Mobility Support
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-primary/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-body-sm">
            <p>
              © {new Date().getFullYear()} CeylonCompass. Built for accessible, dignified travel across Sri Lanka.
            </p>
            <p className="text-label-md text-outline">
              Emergency Ambulance (Sri Lanka): <strong className="text-primary">1990 Suwa Seriya</strong> • Tourist Police: <strong className="text-primary">1912</strong>
            </p>
          </div>
        </div>
      </footer>

      <SavedTripsDrawer />
    </div>
  );
}
