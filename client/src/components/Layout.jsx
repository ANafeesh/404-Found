import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Bookmark, Menu, X } from "lucide-react";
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
      <rect width="36" height="36" rx="8" fill="#163C3A" />
      <circle cx="18" cy="18" r="11" stroke="#FAF8F3" strokeWidth="1.5" />
      <path d="M18 8.5L21.2 18L18 27.5L14.8 18L18 8.5Z" fill="#C46B48" />
      <path d="M18 8.5L21.2 18H14.8L18 8.5Z" fill="#a1f1ea" />
      <circle cx="18" cy="18" r="2" fill="#FAF8F3" />
    </svg>
  );
}

const NAV_ITEMS = [
  { to: "/", label: "Home", end: true },
  { to: "/discover", label: "Explore" },
  { to: "/planner", label: "Trip Planner" },
  { to: "/services", label: "Local Services" },
];

export function Layout({ children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { savedTrips, openDrawer } = useTrips();
  const location = useLocation();
  const latestTrip = savedTrips[0];
  const isItineraryRoute = location.pathname.startsWith("/itineraries/");

  // Close mobile menu automatically on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Skip to main content for keyboard accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:px-4 focus:py-2.5 focus:rounded-md focus:bg-primary focus:text-on-primary focus:text-label-lg"
      >
        Skip to main content
      </a>

      {/* Fixed Editorial Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-ivory/95 backdrop-blur-md border-b border-primary/10 no-print">
        <div className="h-[72px] max-w-[1360px] mx-auto px-margin-mobile md:px-margin flex items-center justify-between gap-4">
          {/* Left: Brand Lockup */}
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-md py-1 shrink-0"
          >
            <CompassBrandMark className="w-8 h-8 shrink-0" />
            <div className="flex flex-col">
              <span className="font-serif text-[20px] leading-none font-semibold text-primary-container tracking-tight">
                CeylonCompass
              </span>
              <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-[0.12em] text-on-surface-variant mt-1">
                Accessible Sri Lanka
              </span>
            </div>
          </Link>

          {/* Center Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "text-label-lg transition-colors py-1.5 border-b-2",
                    isActive
                      ? "text-primary font-semibold border-primary-container"
                      : "text-on-surface-variant hover:text-primary border-transparent"
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}

            {latestTrip ? (
              <Link
                to={`/itineraries/${latestTrip.id}`}
                aria-current={isItineraryRoute ? "page" : undefined}
                className={cn(
                  "text-label-lg transition-colors py-1.5 border-b-2",
                  isItineraryRoute
                    ? "text-primary font-semibold border-primary-container"
                    : "text-on-surface-variant hover:text-primary border-transparent"
                )}
              >
                Current Itinerary
              </Link>
            ) : (
              <button
                type="button"
                onClick={openDrawer}
                className={cn(
                  "text-label-lg transition-colors py-1.5 border-b-2",
                  isItineraryRoute
                    ? "text-primary font-semibold border-primary-container"
                    : "text-on-surface-variant hover:text-primary border-transparent"
                )}
              >
                Saved Trips
              </button>
            )}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Open saved trips (${savedTrips.length} saved)`}
              className="inline-flex items-center gap-2 h-11 px-3.5 rounded-md bg-surface-container-lowest border border-primary/15 text-primary hover:bg-surface-container-low transition-colors text-label-md"
            >
              <Bookmark className="w-4 h-4 text-secondary" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden sm:inline">Saved</span>
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded bg-surface-container text-primary text-[11px] font-bold tabular-nums">
                {savedTrips.length}
              </span>
            </button>

            <Link
              to="/planner"
              className="hidden sm:inline-flex items-center justify-center h-11 px-5 rounded-md bg-primary-container text-on-primary text-label-lg hover:bg-primary transition-colors"
            >
              Plan My Trip
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-primary-nav"
              className="lg:hidden flex items-center justify-center w-11 h-11 rounded-md text-primary hover:bg-surface-container transition-colors"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Panel */}
        {mobileMenuOpen && (
          <nav
            id="mobile-primary-nav"
            aria-label="Mobile navigation"
            className="lg:hidden bg-ivory border-t border-primary/10 px-margin-mobile py-4 space-y-1.5 shadow-editorial-md"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "block px-4 py-3 rounded-md text-label-lg transition-colors",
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
              className="w-full text-left px-4 py-3 rounded-md text-label-lg text-on-surface hover:bg-surface-container flex items-center justify-between"
            >
              <span>Saved Itineraries</span>
              <span className="px-2 py-0.5 rounded bg-surface-container-high text-primary text-label-md tabular-nums">
                {savedTrips.length}
              </span>
            </button>
            <div className="pt-2">
              <Link
                to="/planner"
                className="flex items-center justify-center w-full h-12 rounded-md bg-primary text-on-primary text-label-lg"
              >
                Plan My Trip
              </Link>
            </div>
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main id="main-content" className="w-full pt-[72px] flex-1">
        {children}
      </main>

      {/* Editorial Footer */}
      <footer className="w-full bg-ivory border-t border-primary/10 text-on-surface-variant pt-14 pb-10 no-print">
        <div className="max-w-[1360px] mx-auto px-margin-mobile md:px-margin">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-10">
            <div className="lg:col-span-5 space-y-3 pr-0 lg:pr-8">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <CompassBrandMark className="w-7 h-7" />
                <span className="font-serif text-headline-sm text-primary tracking-tight">
                  CeylonCompass
                </span>
              </Link>
              <p className="text-body-sm text-on-surface-variant leading-relaxed max-w-md">
                Explore Sri Lanka. Your Way. Field-grounded accessibility intelligence across Sri Lanka's eastern coast, ancient capitals, and hill country—separating confirmed facilities from unknown conditions before you travel.
              </p>
            </div>

            <div className="lg:col-span-3 space-y-2.5">
              <h2 className="text-label-caps uppercase tracking-widest text-primary">
                Regions Covered
              </h2>
              <ul className="space-y-2 text-body-sm">
                <li>
                  <Link
                    to="/discover?region=Eastern+Province"
                    className="hover:text-primary transition-colors"
                  >
                    Eastern Province (Pasikudah, Batticaloa, Trinco)
                  </Link>
                </li>
                <li>
                  <Link
                    to="/discover?region=North+Central+Province"
                    className="hover:text-primary transition-colors"
                  >
                    North Central (Polonnaruwa UNESCO)
                  </Link>
                </li>
                <li>
                  <Link
                    to="/discover?region=Uva+Province"
                    className="hover:text-primary transition-colors"
                  >
                    Uva Highlands (Ella &amp; Nine Arch)
                  </Link>
                </li>
                <li>
                  <Link
                    to="/discover?region=Eastern-Uva+Border"
                    className="hover:text-primary transition-colors"
                  >
                    Gal Oya &amp; Senanayake Samudraya
                  </Link>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-2 space-y-2.5">
              <h2 className="text-label-caps uppercase tracking-widest text-primary">
                Companion Tools
              </h2>
              <ul className="space-y-2 text-body-sm">
                <li>
                  <Link to="/discover" className="hover:text-primary transition-colors">
                    Destination Explorer
                  </Link>
                </li>
                <li>
                  <Link to="/planner" className="hover:text-primary transition-colors">
                    Trip Planner
                  </Link>
                </li>
                <li>
                  <Link to="/services" className="hover:text-primary transition-colors">
                    Local Services
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={openDrawer}
                    className="hover:text-primary transition-colors"
                  >
                    Saved Trips ({savedTrips.length})
                  </button>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-2 space-y-2.5">
              <h2 className="text-label-caps uppercase tracking-widest text-primary">
                Support Categories
              </h2>
              <ul className="space-y-2 text-body-sm">
                <li>
                  <Link
                    to="/services?category=accessible_transport"
                    className="hover:text-primary transition-colors"
                  >
                    Accessible Transfers
                  </Link>
                </li>
                <li>
                  <Link
                    to="/services?category=medical_pharmacy"
                    className="hover:text-primary transition-colors"
                  >
                    Public Hospitals
                  </Link>
                </li>
                <li>
                  <Link
                    to="/services?category=restroom_reststop"
                    className="hover:text-primary transition-colors"
                  >
                    Rest Stops
                  </Link>
                </li>
                <li>
                  <Link
                    to="/services?category=guide_rental"
                    className="hover:text-primary transition-colors"
                  >
                    Guides &amp; Assistance
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-primary/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-body-sm">
            <p className="text-on-surface-variant">
              © {new Date().getFullYear()} CeylonCompass · Unknown accessibility is never reported as confirmed.
            </p>
            <p className="text-label-md text-on-surface-variant tabular-nums">
              Sri Lanka Emergency Ambulance: <strong className="text-primary">1990 Suwa Seriya</strong> · Tourist Police: <strong className="text-primary">1912</strong>
            </p>
          </div>
        </div>
      </footer>

      <SavedTripsDrawer />
    </div>
  );
}
