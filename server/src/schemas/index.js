import { z } from "zod";

export const FACILITY_STATUS_VALUES = ["confirmed", "unavailable", "unknown"];
export const FacilityStatusSchema = z.enum(FACILITY_STATUS_VALUES);

export const BUDGET_TIER_VALUES = ["budget", "moderate", "flexible"];
export const BudgetTierSchema = z.enum(BUDGET_TIER_VALUES);

export const TRANSPORT_MODE_VALUES = [
  "public",
  "tuktuk",
  "private_van",
  "accessible_van",
];
export const TransportModeSchema = z.enum(TRANSPORT_MODE_VALUES);

export const ACCESSIBILITY_KEYS = [
  "stepFreeAccess",
  "wheelchairRestroom",
  "pavedLowGradientPaths",
  "sensoryQuietZones",
  "accessibleParkingDropoff",
  "tactileOrAudioGuides",
];
export const AccessibilityKeySchema = z.enum(ACCESSIBILITY_KEYS);

export const ACCESSIBILITY_LABELS = {
  stepFreeAccess: "Step-free / wheelchair entry",
  wheelchairRestroom: "Wheelchair-accessible restroom",
  pavedLowGradientPaths: "Paved / low-gradient pathways",
  sensoryQuietZones: "Sensory-quiet / low-crowd zones",
  accessibleParkingDropoff: "Accessible parking / drop-off point",
  tactileOrAudioGuides: "Tactile or audio visitor guides",
};

export const TravellerProfileSchema = z.object({
  days: z.coerce.number().int().min(1).max(7).default(2),
  budgetTier: BudgetTierSchema.default("moderate"),
  interests: z.array(z.string().trim().min(1)).default([]),
  preferredTransport: TransportModeSchema.default("tuktuk"),
  requiredAccessibility: z.array(AccessibilityKeySchema).default([]),
  preferredRegion: z.string().trim().optional(),
});

export const MatchRequestSchema = TravellerProfileSchema;

export const GenerateItineraryRequestSchema = z.object({
  profile: TravellerProfileSchema,
  selectedDestinationIds: z.array(z.string().trim().min(1)).optional(),
  title: z.string().trim().min(1).max(120).optional(),
  preferFallback: z.boolean().optional().default(false),
  save: z.boolean().optional().default(false),
});

export const RescueItineraryRequestSchema = z.object({
  updatedProfile: TravellerProfileSchema,
  reason: z.string().trim().min(3).max(400),
  preferFallback: z.boolean().optional().default(false),
});

export const ItineraryStopSchema = z.object({
  destinationId: z.string().min(1),
  destinationName: z.string().min(1),
  region: z.string().min(1),
  timeSlot: z.enum(["morning", "afternoon", "evening"]),
  suggestedActivities: z.array(z.string().min(1)).min(1),
  transportOption: z.string().min(1),
  estimatedCostRangeLKR: z.string().min(1),
  accessibilityConsiderations: z.array(z.string()),
  uncertaintyFlags: z.array(z.string()),
  explanation: z.string().min(1),
  nearbyServiceIds: z.array(z.string()).default([]),
  dataVerificationStatus: z.string().min(1),
  sources: z.array(z.object({ label: z.string(), url: z.string() })).default([]),
});

export const ItineraryDaySchema = z.object({
  dayNumber: z.number().int().min(1),
  regionFocus: z.string().min(1),
  theme: z.string().min(1),
  stops: z.array(ItineraryStopSchema).min(1),
});

export const RescueHistoryEntrySchema = z.object({
  timestamp: z.string(),
  reason: z.string(),
  mode: z.enum(["ai", "fallback"]),
  whatChanged: z.array(z.string()),
  whyChanged: z.string(),
  removedDestinationIds: z.array(z.string()),
  addedDestinationIds: z.array(z.string()),
  keptDestinationIds: z.array(z.string()),
});

export const ItinerarySchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).max(150),
  createdAt: z.string(),
  updatedAt: z.string(),
  mode: z.enum(["ai", "fallback"]),
  modelUsed: z.string().optional(),
  fallbackReason: z.string().optional(),
  interactionId: z.string().optional(),
  profileSnapshot: TravellerProfileSchema,
  days: z.array(ItineraryDaySchema).min(1),
  unverifiedAlternatives: z
    .array(
      z.object({
        destinationId: z.string(),
        destinationName: z.string(),
        region: z.string(),
        matchScore: z.number(),
        unknownAttributes: z.array(z.string()),
        warnings: z.array(z.string()),
      })
    )
    .default([]),
  overallExplanation: z.string().min(1),
  disclaimers: z.array(z.string()).default([]),
  rescueHistory: z.array(RescueHistoryEntrySchema).default([]),
});
