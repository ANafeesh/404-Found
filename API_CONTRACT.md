# CeylonCompass — Frontend/Backend API Contract

> **Tagline:** Explore Sri Lanka. Your Way.  
> **Base URL (Local Dev):** `http://localhost:5000/api` (recommended Vite proxy `/api` → `http://localhost:5000`)

---

## Shared Enums & Value Types

- **`FacilityStatus`**: `"confirmed" | "unavailable" | "unknown"`
- **`BudgetTier`**: `"budget" | "moderate" | "flexible"`
- **`TransportMode`**: `"public" | "tuktuk" | "private_van" | "accessible_van"`
- **`AccessibilityKey`**:
  - `"stepFreeAccess"` — Step-free / wheelchair entry
  - `"wheelchairRestroom"` — Wheelchair-accessible restroom
  - `"pavedLowGradientPaths"` — Paved / low-gradient pathways
  - `"sensoryQuietZones"` — Sensory-quiet / low-crowd zones
  - `"accessibleParkingDropoff"` — Accessible parking / drop-off point
  - `"tactileOrAudioGuides"` — Tactile or audio visitor guides
- **`MatchCategory`**: `"compatible" | "needs_verification" | "incompatible"`
- **`DataVerificationStatus`**: `"verified_reference" | "partially_verified" | "simulated_demo"`
- **`PlannerMode`**: `"ai" | "fallback"`

> **UI Honesty Rule:** Always visually distinguish `"confirmed"`, `"unavailable"`, and `"unknown"` facility badges, and show a clear **"Demo Scenario"** pill when `isDemoData === true` or `dataVerificationStatus === "simulated_demo"`. When `itinerary.mode === "fallback"`, display a banner noting rule-based deterministic generation.

---

## 1. Health Check

### `GET /api/health`

**Response `200 OK`:**
```json
{
  "ok": true,
  "service": "ceyloncompass-api",
  "tagline": "Explore Sri Lanka. Your Way.",
  "geminiConfigured": true,
  "geminiModel": "gemini-3-flash-preview",
  "dataset": {
    "destinationsCount": 10,
    "servicesCount": 15
  },
  "timestamp": "2026-11-28T05:00:00.000Z"
}
```

---

## 2. Destinations Discovery & Details

### `GET /api/destinations`

**Optional Query Params:**
- `region` (substring match, e.g. `Eastern`)
- `category` (substring match, e.g. `beach`, `heritage`, `wildlife`)
- `budgetTier` (`budget` | `moderate` | `flexible`)
- `transport` (`public` | `tuktuk` | `private_van` | `accessible_van`)
- `q` (keyword search across name, region, district, description, categories)

**Response `200 OK`:**
```json
{
  "count": 10,
  "destinations": [
    {
      "id": "pasikudah-beach",
      "name": "Pasikudah Beach & Coastal Promenade",
      "region": "Eastern Province",
      "district": "Batticaloa",
      "coordinates": { "lat": 7.9283, "lng": 81.5617 },
      "description": "A crescent-shaped shallow bay on Sri Lanka's east coast...",
      "categories": ["beach", "relaxation", "coastal", "family"],
      "budgetTier": "moderate",
      "estimatedDailyCostLKR": {
        "min": 2500,
        "max": 9500,
        "note": "Approximate local food, tuk-tuk, and optional resort day-use range; public beach access is free."
      },
      "recommendedDurationHours": 4,
      "transportAccess": ["public", "tuktuk", "private_van", "accessible_van"],
      "highlights": ["Calm shallow bay suitable for gentle wading"],
      "accessibility": {
        "stepFreeAccess": "confirmed",
        "wheelchairRestroom": "confirmed",
        "pavedLowGradientPaths": "confirmed",
        "sensoryQuietZones": "confirmed",
        "accessibleParkingDropoff": "confirmed",
        "tactileOrAudioGuides": "unknown",
        "notes": "Demo scenario: models step-free coastal resort promenade access..."
      },
      "nearbyServiceIds": ["svc-pasikudah-van", "svc-batticaloa-hospital", "svc-pasikudah-reststop"],
      "sources": [
        { "label": "Sri Lanka Tourism Development Authority (SLTDA)", "url": "https://www.srilanka.travel/" }
      ],
      "dataVerificationStatus": "simulated_demo",
      "isDemoData": true
    }
  ]
}
```

### `GET /api/destinations/:id`

**Response `200 OK`:**
```json
{
  "destination": { "...": "Destination object" },
  "nearbyServices": [
    {
      "id": "svc-pasikudah-van",
      "name": "East Coast Accessible Van Transfer (Demo)",
      "category": "accessible_transport",
      "destinationIds": ["pasikudah-beach", "batticaloa-fort-lagoon", "polonnaruwa-ancient-city"],
      "region": "Eastern Province",
      "accessibilityConfirmed": "confirmed",
      "accessibilityNotes": "Simulated demo service...",
      "contactInfo": "Demo record — confirm availability with licensed local tour operators",
      "estimatedCostNote": "Approximate private charter pricing varies by distance",
      "verificationStatus": "simulated_demo",
      "isDemoData": true
    }
  ]
}
```
**Error `404 Not Found`:** `{ "error": "NotFound", "message": "Destination not found: <id>" }`

---

## 3. Local Services Directory

### `GET /api/services`

**Optional Query Params:**
- `destinationId` (exact ID match)
- `category` (`accessible_transport` | `medical_pharmacy` | `restroom_reststop` | `dining` | `guide_rental`)
- `region` (substring match)
- `accessibleOnly` (`"true"` returns only services where `accessibilityConfirmed === "confirmed"`)

**Response `200 OK`:**
```json
{
  "count": 15,
  "services": [ "...LocalService[]" ]
}
```

---

## 4. CompassMatch Deterministic Engine

### `POST /api/match`

**Request Body (`TravellerProfile`):**
```json
{
  "days": 3,
  "budgetTier": "moderate",
  "interests": ["heritage", "beach"],
  "preferredTransport": "accessible_van",
  "requiredAccessibility": ["stepFreeAccess", "wheelchairRestroom"],
  "preferredRegion": "Eastern Province"
}
```
*(All fields optional with sensible defaults; empty `{}` returns normalized baseline scores.)*

**Response `200 OK`:**
```json
{
  "profile": { "...": "Normalized TravellerProfile" },
  "summary": {
    "totalEvaluated": 10,
    "compatibleCount": 3,
    "needsVerificationCount": 3,
    "incompatibleCount": 4
  },
  "compatible": [
    {
      "destinationId": "pasikudah-beach",
      "destinationName": "Pasikudah Beach & Coastal Promenade",
      "region": "Eastern Province",
      "district": "Batticaloa",
      "coordinates": { "lat": 7.9283, "lng": 81.5617 },
      "budgetTier": "moderate",
      "dataVerificationStatus": "simulated_demo",
      "isDemoData": true,
      "score": 81,
      "matchCategory": "compatible",
      "accessibleSafe": true,
      "regionMatch": true,
      "breakdown": {
        "interestPoints": 18,
        "budgetPoints": 25,
        "transportPoints": 20,
        "accessibilityConfidencePoints": 18
      },
      "explanations": [
        "Confirmed required facility: Step-free / wheelchair entry",
        "Confirmed required facility: Wheelchair-accessible restroom"
      ],
      "warnings": [
        "Simulated demo accessibility scenario — verify real-world conditions before travel"
      ],
      "unknownAttributes": ["tactileOrAudioGuides"],
      "unknownRequiredAttributes": [],
      "blockingReasons": [],
      "destination": { "...": "Full Destination object" }
    }
  ],
  "needsVerification": [ "...MatchResult[] (required facility is 'unknown')" ],
  "incompatible": [ "...MatchResult[] (required facility is 'unavailable' — blocked regardless of score)" ]
}
```

---

## 5. Trip Planner (Gemini Interactions API + Fallback)

### `POST /api/itineraries/generate`

**Request Body:**
```json
{
  "profile": {
    "days": 2,
    "budgetTier": "moderate",
    "interests": ["beach", "heritage"],
    "preferredTransport": "accessible_van",
    "requiredAccessibility": ["stepFreeAccess", "wheelchairRestroom"],
    "preferredRegion": "Eastern Province"
  },
  "selectedDestinationIds": ["pasikudah-beach", "batticaloa-fort-lagoon"],
  "title": "Accessible East Coast Escape",
  "preferFallback": false,
  "save": true
}
```

**Response `200 OK` (or `201 Created` when `save: true`):**
```json
{
  "itinerary": {
    "id": "itin-a1b2c3d4",
    "title": "Accessible East Coast Escape",
    "createdAt": "2026-11-28T05:00:00.000Z",
    "updatedAt": "2026-11-28T05:00:00.000Z",
    "mode": "ai",
    "interactionId": "int_...",
    "profileSnapshot": { "...": "TravellerProfile" },
    "days": [
      {
        "dayNumber": 1,
        "regionFocus": "Eastern Province",
        "theme": "Accessible Coastal & Lagoon Heritage",
        "stops": [
          {
            "destinationId": "pasikudah-beach",
            "destinationName": "Pasikudah Beach & Coastal Promenade",
            "region": "Eastern Province",
            "timeSlot": "morning",
            "suggestedActivities": ["Calm shallow bay suitable for gentle wading"],
            "transportOption": "Accessible van transfer along flat coastal highway",
            "estimatedCostRangeLKR": "LKR 2,500 – 9,500 (approximate)",
            "accessibilityConsiderations": ["Step-free / wheelchair entry: confirmed"],
            "uncertaintyFlags": ["Simulated demo scenario — confirm real-world accessibility before travel"],
            "explanation": "Selected for confirmed step-free coastal access and proximity to Batticaloa.",
            "nearbyServiceIds": ["svc-pasikudah-van", "svc-batticaloa-hospital", "svc-pasikudah-reststop"],
            "dataVerificationStatus": "simulated_demo",
            "sources": [{ "label": "Sri Lanka Tourism Development Authority (SLTDA)", "url": "https://www.srilanka.travel/" }]
          }
        ]
      }
    ],
    "unverifiedAlternatives": [
      {
        "destinationId": "deegavapi-stupa",
        "destinationName": "Deegavapi Raja Maha Viharaya Precinct",
        "region": "Eastern Province",
        "matchScore": 64,
        "unknownAttributes": ["stepFreeAccess", "wheelchairRestroom"],
        "warnings": ["Required facility status is unknown: Step-free / wheelchair entry"]
      }
    ],
    "overallExplanation": "Balanced East Coast itinerary prioritizing confirmed step-free access...",
    "disclaimers": ["Approximate LKR cost ranges and dataset provenance are attached directly..."],
    "rescueHistory": []
  },
  "mode": "ai",
  "saved": true,
  "matchSummary": {
    "totalEvaluated": 10,
    "compatibleCount": 3,
    "needsVerificationCount": 3,
    "incompatibleCount": 4
  }
}
```
**Error `422 Unprocessable Entity`:** Returned when zero destinations satisfy all required accessibility constraints.

---

## 6. Smart Trip Rescue

### `POST /api/itineraries/:id/rescue`

*(Requires itinerary `:id` to be saved via `save: true` or `POST /api/itineraries`.)*

**Request Body:**
```json
{
  "reason": "Suddenly need step-free wheelchair access and reduced budget",
  "preferFallback": false,
  "updatedProfile": {
    "days": 2,
    "budgetTier": "budget",
    "interests": ["heritage", "culture"],
    "preferredTransport": "accessible_van",
    "requiredAccessibility": ["stepFreeAccess", "wheelchairRestroom"],
    "preferredRegion": "Eastern Province"
  }
}
```

**Response `200 OK`:**
```json
{
  "itinerary": { "...": "Updated & persisted Itinerary with appended rescueHistory" },
  "rescueDiff": {
    "timestamp": "2026-11-28T05:05:00.000Z",
    "reason": "Suddenly need step-free wheelchair access and reduced budget",
    "mode": "ai",
    "whatChanged": [
      "Removed Kumana National Park: Unavailable required facility: Step-free / wheelchair entry; Unavailable required facility: Wheelchair-accessible restroom.",
      "Added Batticaloa Fort & Lagoon Waterfront (CompassMatch score 89/100, Eastern Province)."
    ],
    "whyChanged": "Smart Trip Rescue re-evaluated all destinations...",
    "removedDestinationIds": ["kumana-national-park"],
    "addedDestinationIds": ["batticaloa-fort-lagoon"],
    "keptDestinationIds": ["pasikudah-beach"]
  },
  "mode": "ai",
  "matchSummary": { "...": "Updated CompassMatch summary" }
}
```

---

## 7. Saved Itineraries CRUD

- **`GET /api/itineraries`** → `200 OK` `{ "count": number, "itineraries": Itinerary[] }`
- **`GET /api/itineraries/:id`** → `200 OK` `{ "itinerary": Itinerary }` | `404 Not Found`
- **`POST /api/itineraries`** → Accepts `Itinerary` JSON (`id` optional; generated if omitted) → `201 Created` `{ "saved": true, "itinerary": Itinerary }`
- **`DELETE /api/itineraries/:id`** → `200 OK` `{ "deleted": true, "id": string }` | `404 Not Found`

---

## Error Format (Centralized)

All `4xx`/`5xx` errors return consistent JSON:
```json
{
  "error": "ValidationError | NotFound | InvalidJSON | RequestError | InternalServerError",
  "message": "Human-readable explanation",
  "details": []
}
```
