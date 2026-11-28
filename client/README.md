
# CeylonCompass Client (Frontend)

React + Vite + Tailwind CSS frontend implementing the approved Google Stitch design system for **CeylonCompass — Explore Sri Lanka. Your Way.**

## Getting Started

1. Start the backend API server (from repo root):
   ```bash
   npm run dev:server
   ```
   The API listens on `http://localhost:5000`.

2. Start the React frontend (from `client/`):
   ```bash
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`. All `/api` requests are proxied to `http://localhost:5000` via [vite.config.js](./vite.config.js).

## Routes Implemented

- `/` — Editorial Homepage with quick CompassMatch launcher, featured destinations, regional corridors, and verification methodology.
- `/discover` — Destination Explorer with search, regional/category/budget/transport/accessibility filters, synchronized topological Sri Lanka SVG map, and three separate CompassMatch groups (**Recommended Matches**, **Needs Verification**, **Incompatible**).
- `/destinations/:id` — Destination Audit Dossier with 6-attribute accessibility status matrix (icon + text + color), highlights, transport access, LKR cost ranges, official sources, and nearby services.
- `/planner` — Multi-section Trip Planner with live reactive CompassMatch preview vector and inline Saved Trips panel.
- `/itineraries/:id` — Day-by-day Itinerary Timeline with AI/rule-based generation status banner, Save Trip, Print Guide, and interactive **Smart Trip Rescue** slide-over with **What Changed & Why** visual comparison.
- `/services` — Searchable Local Services Directory with category/region/accessible-only filters and explicit **Demo Scenario** vs **Official Reference** badges.
