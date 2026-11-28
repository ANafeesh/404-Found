// Shared domain constants strictly aligned with API_CONTRACT.md

export const ACCESSIBILITY_KEYS = [
  "stepFreeAccess",
  "wheelchairRestroom",
  "pavedLowGradientPaths",
  "sensoryQuietZones",
  "accessibleParkingDropoff",
  "tactileOrAudioGuides",
];

export const ACCESSIBILITY_META = {
  stepFreeAccess: {
    key: "stepFreeAccess",
    label: "Step-free / wheelchair entry",
    shortLabel: "Step-Free Entry",
    description: "Zero thresholds, level entrances, or compliant ramps at primary visitor zones.",
  },
  wheelchairRestroom: {
    key: "wheelchairRestroom",
    label: "Wheelchair-accessible restroom",
    shortLabel: "Accessible Restroom",
    description: "Wide-doorway, step-free washroom availability near primary access points.",
  },
  pavedLowGradientPaths: {
    key: "pavedLowGradientPaths",
    label: "Paved / low-gradient pathways",
    shortLabel: "Paved Low-Gradient Paths",
    description: "Firm, settled walkways avoiding deep sand, steep stairs, or loose gravel.",
  },
  sensoryQuietZones: {
    key: "sensoryQuietZones",
    label: "Sensory-quiet / low-crowd zones",
    shortLabel: "Sensory Quiet Zones",
    description: "Calm, lower-decibel spaces and predictable unhurried pacing.",
  },
  accessibleParkingDropoff: {
    key: "accessibleParkingDropoff",
    label: "Accessible parking / drop-off point",
    shortLabel: "Accessible Drop-Off",
    description: "Level curbside drop-off close to main entry points to minimize walking distance.",
  },
  tactileOrAudioGuides: {
    key: "tactileOrAudioGuides",
    label: "Tactile or audio visitor guides",
    shortLabel: "Tactile / Audio Guides",
    description: "Audio descriptions, tactile signage, or sensory-adapted visitor interpretation.",
  },
};

export const BUDGET_TIER_LABELS = {
  budget: "Economy Tier",
  moderate: "Moderate Tier",
  flexible: "Flexible Tier",
};

export const BUDGET_TIERS = [
  {
    value: "budget",
    label: "Budget",
    editorialTitle: "Essential Comfort",
    rangeLKR: "LKR 1,000 – 4,500 / day",
    description: "Public coastal promenades, open heritage precincts, local eateries, and short hops.",
    bullets: [
      "Open public waterfronts & temple grounds",
      "Local Sri Lankan rice-and-curry dining",
      "Economical regional transit & short-hop hires",
    ],
  },
  {
    value: "moderate",
    label: "Moderate",
    editorialTitle: "Heritage & Serenity",
    rangeLKR: "LKR 2,500 – 16,000 / day",
    badge: "Balanced",
    description: "Curated coastal resorts, UNESCO heritage parks, and reliable private transfers.",
    bullets: [
      "Resort day-use & step-free dining verandas",
      "Private vehicle or adapted van transfers",
      "UNESCO cultural park & lagoon excursions",
    ],
  },
  {
    value: "flexible",
    label: "Flexible",
    editorialTitle: "Full Island Access",
    rangeLKR: "LKR 13,000 – 32,000+ / day",
    description: "Includes DWC national park charters, reservoir boat safaris, and private guides.",
    bullets: [
      "Private safari & reservoir boat charters",
      "Dedicated full-day accessible driver & guide",
      "All park tariffs and tailored regional loops",
    ],
  },
];

export const TRANSPORT_MODES = [
  {
    value: "accessible_van",
    label: "Accessible Van",
    editorialTitle: "Ramp-Equipped Accessible Van",
    description: "Adapted AC van with hydraulic lift or low-incline ramp and level curbside drop-off.",
  },
  {
    value: "private_van",
    label: "Private Van",
    editorialTitle: "Private AC Van & Chauffeur",
    description: "Air-conditioned intercity vehicle suited for regional loops and park approaches.",
  },
  {
    value: "tuktuk",
    label: "Tuk-Tuk",
    editorialTitle: "Local Tuk-Tuk Hops",
    description: "Short-distance three-wheeler transfers around towns, forts, and coastal lanes.",
  },
  {
    value: "public",
    label: "Public Transit",
    editorialTitle: "Public Bus & Rail Network",
    description: "Provincial bus routes and scenic Sri Lanka Railways connections.",
  },
];

export const SERVICE_CATEGORIES = [
  { value: "accessible_transport", label: "Accessible Transport" },
  { value: "medical_pharmacy", label: "Medical & Hospitals" },
  { value: "restroom_reststop", label: "Restrooms & Rest Stops" },
  { value: "dining", label: "Accessible Dining" },
  { value: "guide_rental", label: "Guides & Mobility" },
];

export const INTEREST_OPTIONS = [
  { value: "beach", label: "Coastal & Beaches" },
  { value: "heritage", label: "Ancient Heritage" },
  { value: "culture", label: "Culture & Architecture" },
  { value: "wildlife", label: "Wildlife Sanctuaries" },
  { value: "nature", label: "Highlands & Nature" },
  { value: "lagoon", label: "Lagoons & Waterways" },
  { value: "spiritual", label: "Sacred & Spiritual" },
  { value: "relaxation", label: "Calm & Relaxation" },
  { value: "photography", label: "Scenic Photography" },
  { value: "adventure", label: "Soft Adventure" },
];

export const REGION_CARDS = [
  {
    value: "Eastern Province",
    title: "Eastern Coast & Lagoons",
    badge: "Apr – Sep Calm Sea",
    subtitle: "Pasikudah shallow reefs, Batticaloa Dutch Fort, Trincomalee, Deegavapi & Arugam Bay.",
    meta: "6 audited sites",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCqYUdeXj8_JzrV11Sp_Ef-qRypUZuO2msMpB6f9QA2iEtckVCh2uR4CXA2tS1Ijt-39JQhvTmD3zxDk_Th1Ljvl64CHNFiBSVlTFoM2vlCfVSihe_IQHN6Ufonp8KBP6SOcJU8mxPDT6Z1qyvgPvuTFeKLYmgEtxOProvY0VFt5XmRhgSxKvztr0pMRP4RWExoKuTD_tfl3FX8a3Xb8OkQGhCzf1Vywo3eiuq2Mac",
  },
  {
    value: "North Central Province",
    title: "Polonnaruwa Ancient Capital",
    badge: "UNESCO World Heritage",
    subtitle: "12th-century royal stone monuments across a flat park layout with drive-up access.",
    meta: "Flat archaeological loop",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBjupXcIuyiW_IrmJlH95thRhrXjvDrbRInlwUfccivjZex982jNQ9QXldQ0n3HAn-0_ZoqbHJZ6Ouct8vZcjwrjhuZhwbqUOxDGXPs6uZ9WKBsM5ODewqasWNhgdmMouZByJkLQlwz13IMGVtDmXi8Mn7AOj5hca_r-9ZSGnnigqwh5f3NbTIlJXwFNwDJLrtV4JDh3uNGjTDNUUVeEq7lrFY35gtSRFrI08Cjh0Q",
  },
  {
    value: "Uva Province",
    title: "Uva Tea Highlands & Ella",
    badge: "Cool Highland Air",
    subtitle: "Ella Gap overlooks, Nine Arch railway viaduct viewpoints, and hill-country cafés.",
    meta: "Roadside overlooks",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAfYn0A9H5fpqb3JSHGVZhizQG64Ca4_M8jRubgXvxVF60IppoiAy54zfpOUvKdLyY6CSy6JmgRrsqRYT5MtSkMNM6HHwIAKz9Ooo-XvVPaK88gPsb7EtVCFehTman_pci1bI0Z-5EH_iRa9civL3hYwudRim9HWo0vx6zoX6uFYMgz3x7qk3bNsVlENFWd-Wr8yXwUSKLNIBkR4lJZzPfqIkuElN8FDhGABBLterM",
  },
  {
    value: "Eastern-Uva Border",
    title: "Gal Oya & Inland Waters",
    badge: "Wilderness Sanctuary",
    subtitle: "Senanayake Samudraya reservoir islands and dry-zone elephant habitats.",
    meta: "Boat & 4x4 terrain",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuC0KHYM1BuEwX78AzedfKm1dTsmizAvIkccMZYy6avUXNpsPhFg0i0PG4mXZV2bL8f4pCJdFfBtlWdFrdBI0qupl4bl3KkBbAMOS_Movp5UVybwCnrX6tOVbXXEMjplrcuH3eAACrCO8OYVb3QM9Slu9JL8sa5LIQAZGOkml5Z4kjCkoGHofPn7grITT3ICoOluMO0TvDy4fhPpLii_ZP5bayw7MF82wU8pkjSe37c",
  },
];

export const DESTINATION_NAME_FALLBACKS = {
  "pasikudah-beach": "Pasikudah Beach & Coastal Promenade",
  "batticaloa-fort-lagoon": "Batticaloa Fort & Lagoon Waterfront",
  "deegavapi-stupa": "Deegavapi Raja Maha Viharaya Precinct",
  "arugam-bay-point": "Arugam Bay & Pottuvil Lagoon",
  "kumana-national-park": "Kumana National Park",
  "gal-oya-national-park": "Gal Oya National Park",
  "koneswaram-fort-frederick": "Fort Frederick & Koneswaram Headland",
  "pigeon-island-nilaveli": "Nilaveli Beach & Pigeon Island Marine Park",
  "polonnaruwa-ancient-city": "Ancient City of Polonnaruwa (UNESCO)",
  "ella-nine-arch-town": "Ella Town & Nine Arch Viewpoints",
};

// Authentic Stitch-curated Sri Lanka photography mapped to every destination ID
export const DESTINATION_IMAGES = {
  "pasikudah-beach": {
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuBg-P5v27YpKVwqH9yL3x_z5lTmVzT8NPM6x058_48N6pnDVmHsCCjhTa7p1nxNP8LsNvwQbzAYBeARtVjo5avIH0QKGsosGI3OxhXYi0u-GP6WCppgeK5sPXiv46XBV4Y-9XM_f4bHAazUZu48by5oZCw8bspo_VVZjAoe7TvTgHQbhbGiP0xCMQq01TD6upZdLChSC2Z30ikCJwnZVjMPE7kBNxajR1ei_TI4HsE",
    alt: "Pasikudah Bay shallow turquoise coastal shoreline framed by coconut palms in morning light",
    tag: "Calm Shallow Reef Basin",
  },
  "batticaloa-fort-lagoon": {
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuCwlNeEviHjtAAiXP6yPIosUr9xBefvOIOR87xcEA0UCWxOuvTaNmC2mIJKhZwgEw-8kl9-YSDizFqUPsq2JdQsz9C7wZXm84soYzlTeyTT2Lm5AM4aN1vElFDWDMF6S03x8mwN3e2MZmrnhVHzox77Fjd6g-nReYuXE-Kwz-iWvIDHeukuwOLivyQLTc0gRe6EcOrzK9aLRc1dCDfDclOQXalfE7GgUmCg7r6ne_s",
    alt: "Historic 17th-century coastal Dutch fort ramparts overlooking tranquil Sri Lankan lagoon waters",
    tag: "17th-Century Lagoon Bastion",
  },
  "deegavapi-stupa": {
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuBjupXcIuyiW_IrmJlH95thRhrXjvDrbRInlwUfccivjZex982jNQ9QXldQ0n3HAn-0_ZoqbHJZ6Ouct8vZcjwrjhuZhwbqUOxDGXPs6uZ9WKBsM5ODewqasWNhgdmMouZByJkLQlwz13IMGVtDmXi8Mn7AOj5hca_r-9ZSGnnigqwh5f3NbTIlJXwFNwDJLrtV4JDh3uNGjTDNUUVeEq7lrFY35gtSRFrI08Cjh0Q",
    alt: "Ancient sacred Sri Lankan heritage precinct surrounded by calm rural trees in golden sunlight",
    tag: "Sacred Pilgrimage Precinct",
  },
  "arugam-bay-point": {
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuCOxUQAhPxfVPrmCh2ES2oBrcaKu8hHbLwBvIMImrbGK_3g6qMsH7IAqHVh4T4Axh6G1uIAPZWKmHsK8e-TTavVosSaxkIOKLpxN1CX_2CnoSLJY_63xv7yjDAyLbExY8xMqMWT9-RZIAln-vu7fbLjoThAcjakzx6BLYaM8eWaMGpzgbye6yID26O8aQvEehFNa94o3vny5WtVNEU8frB-AmFxOjKOtXzd_XYrZwI",
    alt: "Arugam Bay golden curving shoreline and turquoise Indian Ocean surf under palm trees",
    tag: "Surf Bay & Mangrove Lagoon",
  },
  "kumana-national-park": {
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuAfYn0A9H5fpqb3JSHGVZhizQG64Ca4_M8jRubgXvxVF60IppoiAy54zfpOUvKdLyY6CSy6JmgRrsqRYT5MtSkMNM6HHwIAKz9Ooo-XvVPaK88gPsb7EtVCFehTman_pci1bI0Z-5EH_iRa9civL3hYwudRim9HWo0vx6zoX6uFYMgz3x7qk3bNsVlENFWd-Wr8yXwUSKLNIBkR4lJZzPfqIkuElN8FDhGABBLterM",
    alt: "Lush eastern Sri Lanka wildlife sanctuary wetlands and dry-zone forest canopy",
    tag: "Avian & Wildlife Sanctuary",
  },
  "gal-oya-national-park": {
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuC0KHYM1BuEwX78AzedfKm1dTsmizAvIkccMZYy6avUXNpsPhFg0i0PG4mXZV2bL8f4pCJdFfBtlWdFrdBI0qupl4bl3KkBbAMOS_Movp5UVybwCnrX6tOVbXXEMjplrcuH3eAACrCO8OYVb3QM9Slu9JL8sa5LIQAZGOkml5Z4kjCkoGHofPn7grITT3ICoOluMO0TvDy4fhPpLii_ZP5bayw7MF82wU8pkjSe37c",
    alt: "Senanayake Samudraya inland hills and serene forest wilderness in eastern Sri Lanka",
    tag: "Reservoir Boat Sanctuary",
  },
  "koneswaram-fort-frederick": {
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuBJE2MZEv4QjSjc1M3InHi6uY0q-LchZD4CKsOfdV6u6HO6U5JoC9EHnsBV0eaxEDcAL_STTWo7GNLw1EkgyfuYpoa6df1arflxWjO_QO9h5bKE4avJJD7b_oD7Wq7OmzDfpg19WS6BaSuk__FfuUzbpVuvkuduxDfRWiA2vofYNzm6nGIpgtL_phE-Ux30fSlOPsq0JHw3N9NO3UG10ZJbfP69bz-jwL3GhRTsH90",
    alt: "Coastal headland fort walls meeting Indian Ocean waves in warm golden sunset light",
    tag: "Swami Rock Headland Shrine",
  },
  "pigeon-island-nilaveli": {
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuCbW3ns8tKQId-4pUGkuSUJ2N3vjzPJPRPHEBjI_uExDQ5i7kJRQ7sO3TZB0NXopr854Tn_QfKLjfPYrJh1j-9u42FkvqW6zAgSfQLtPUiKcFrL1j_RSQ-lcJ2U3qs-fxr4hSNSMf6YVNkqhItpe6QgkIhRXNYF0syMTlxN3kl0INUcoCGzH59xjF8FhG4QCi-TARZmA4pWcz1LDSZZ_w84RJVVg0JYXa-cWzwCy20",
    alt: "Pigeon Island National Park coral sanctuary aquamarine waters and white sand off Nilaveli",
    tag: "Marine Coral Sanctuary",
  },
  "polonnaruwa-ancient-city": {
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuBATi8eNCobF0UfKkvuZ97b8gGHHZRVwEzNK8btgQtzb5Od-uEHBB3JkeB1vZPcx01kesKxgGzhVc1oEEjuRSR9umCO1yMcA8oFYyotFAqTxUMWS0OYF39IqW5O6FVSZrvQfOfomf64FsQrzilAIouFUxRaAo2Uru0El_-z7xqYbGQD94KemGjBct_TPX4eTob80IyTN7CcZZ6ZOzT4P53VXuGqsPhjaJawgRYHxcw",
    alt: "Ancient Sri Lankan royal stone monuments set amidst lush flat heritage parkland",
    tag: "UNESCO 12th-Century Capital",
  },
  "ella-nine-arch-town": {
    url: "https://lh3.googleusercontent.com/aida-public/AB6AXuAw60BBaGwFJHv1rvRDYCyuEQk98v1cJBlKl39zBkkfdBDFkF1SKMIZ7_WbgI4ylUcKOjbgtADtlqtTKBIEIXCLQNlKj_rgEdplQuWab5-bKF8IffDGTxb4-0HdhEKWrYal8_aACvhQPiu4CMzeAnFMjmKy9JSlv_XlvpO_uXsM-KneDvuI9wh2McHctqm0V9StCoHDekzVP5Pm50y8imy3r09WldhfBWvOT86dZxE",
    alt: "Nine Arch Bridge Demodara in Ella surrounded by emerald tea estates with blue highland train",
    tag: "Iconic Highland Viaduct",
  },
};

export function getDestinationImage(destinationId) {
  return (
    DESTINATION_IMAGES[destinationId] || {
      url: DESTINATION_IMAGES["pasikudah-beach"].url,
      alt: "Scenic Sri Lankan coastal and heritage landscape",
      tag: "Sri Lanka Destination",
    }
  );
}

// Inline SVG editorial fallback if any remote image fails to load
export function createFallbackImageDataUri(label = "CeylonCompass") {
  const safe = String(label).slice(0, 32).replace(/[<>&"]/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#163C3A"/>
        <stop offset="100%" stop-color="#287D78"/>
      </linearGradient>
    </defs>
    <rect width="800" height="500" fill="url(#g)"/>
    <circle cx="680" cy="110" r="140" fill="#a1f1ea" fill-opacity="0.12"/>
    <circle cx="140" cy="420" r="180" fill="#E8D8BF" fill-opacity="0.10"/>
    <text x="48" y="430" fill="#FAF8F3" font-family="Georgia, serif" font-size="30" font-weight="600">${safe}</text>
    <text x="48" y="462" fill="#a1f1ea" font-family="sans-serif" font-size="13" letter-spacing="2">CEYLONCOMPASS • SRI LANKA</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
