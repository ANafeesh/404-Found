import { useEffect } from "react";
import { BrowserRouter, Link, Route, Routes, useLocation } from "react-router-dom";
import { TripsProvider } from "@/context/TripsContext";
import { Layout } from "@/components/Layout";
import { HomePage } from "@/pages/HomePage";
import { DiscoverPage } from "@/pages/DiscoverPage";
import { DestinationDetailPage } from "@/pages/DestinationDetailPage";
import { PlannerPage } from "@/pages/PlannerPage";
import { ItineraryPage } from "@/pages/ItineraryPage";
import { ServicesPage } from "@/pages/ServicesPage";
import { MyTripsPage } from "@/pages/MyTripsPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-margin-mobile py-24 text-center space-y-4">
      <span className="text-label-caps uppercase text-secondary tracking-widest">
        404 • Route Not Found
      </span>
      <h1 className="font-serif text-display-md text-primary">
        We couldn't chart that destination
      </h1>
      <p className="text-body-md text-on-surface-variant">
        Return to the CeylonCompass home page or explore verified destinations across Sri Lanka.
      </p>
      <div className="pt-2 flex items-center justify-center gap-3">
        <Link
          to="/"
          className="h-11 px-5 rounded-lg bg-primary-container text-on-primary text-label-lg inline-flex items-center"
        >
          Back to Home
        </Link>
        <Link
          to="/discover"
          className="h-11 px-5 rounded-lg bg-surface-container-lowest border border-primary/20 text-primary text-label-lg inline-flex items-center"
        >
          Explore Destinations
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <TripsProvider>
        <ScrollToTop />
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/discover" element={<DiscoverPage />} />
            <Route path="/destinations/:id" element={<DestinationDetailPage />} />
            <Route path="/planner" element={<PlannerPage />} />
            <Route path="/trips" element={<MyTripsPage />} />
            <Route path="/my-trips" element={<MyTripsPage />} />
            <Route path="/itineraries/:id" element={<ItineraryPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Layout>
      </TripsProvider>
    </BrowserRouter>
  );
}
