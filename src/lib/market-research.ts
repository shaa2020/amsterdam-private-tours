/**
 * Competitor price research for the admin "Price comparison" page.
 *
 * Snapshot of public listings, gathered 21 December 2026. Prices are copied as
 * the listing showed them (currency and unit included): OTA listings often
 * quote per person or "from" prices, so they are not always like for like.
 * Our own prices are read live from the tours table, not from this file.
 */

export const RESEARCHED_ON = "21 December 2026";

export type Competitor = {
  name: string;
  /** What kind of business it is, in a few words. */
  kind: string;
  price: string;
  /** What the price covers, as the listing says it. */
  note: string;
  url: string;
};

export type Verdict = "raise" | "good" | "watch" | "lower";

export type TourComparison = {
  /** Slug of our tour in the tours table. */
  slug: string;
  label: string;
  length: string;
  competitors: Competitor[];
  /** Typical market range for a private group, in euros, as we read the listings. */
  marketLow: number;
  marketHigh: number;
  verdict: Verdict;
  advice: string;
  /** A price we suggest trying, in euros, or null to keep the current one. */
  suggested: number | null;
};

export const TOURS: TourComparison[] = [
  {
    slug: "zaanse-schans-windmills-private",
    label: "Zaanse Schans windmills",
    length: "4–6 h",
    competitors: [
      { name: "Ride Holland", kind: "Driver only, waits on site", price: "€190 (1–4) · €230 (5–8)", note: "4 h, driver waits 3 h", url: "https://rideholland.com/en/tours/zaanse-schans-day-trip-from-amsterdam/" },
      { name: "Mike's Green Tours", kind: "Driver-guide", price: "€240 (3 h) – €520 (8 h)", note: "Per group, up to 4", url: "https://www.mikegreentours.com/" },
      { name: "GetYourGuide (private listings)", kind: "Marketplace", price: "from $260", note: "5 h private, windmills & Volendam", url: "https://www.getyourguide.com/amsterdam-l36/shore-excursions-tc156/" },
      { name: "Amsterdam Experiences", kind: "Luxury driver-guide", price: "from €1,210", note: "8 h, luxury car", url: "https://amsterdamexperiences.nl/amsterdam-cruise-port-shore-excursions/" },
    ],
    marketLow: 190,
    marketHigh: 520,
    verdict: "watch",
    advice:
      "You sit above driver-only services (€190) but include a driver-guide. Add a short 3-hour “Windmills express” at about €229 to win price shoppers, and keep the 6-hour version at €329.",
    suggested: null,
  },
  {
    slug: "windmills-volendam-marken-day",
    label: "Windmills, Volendam & Marken",
    length: "6–8 h",
    competitors: [
      { name: "Ride Holland", kind: "Driver only", price: "€470 (1–4) · €570 (5–8)", note: "Full day, ferry and entries extra", url: "https://rideholland.com/en/tours/zaanse-schans-volendam-marken-day-trip/" },
      { name: "volendam.org (listed operator)", kind: "Private car & driver", price: "from €350", note: "Per group", url: "https://volendam.org/en/attractions/zaanse-schans-marken-tour" },
      { name: "GetYourGuide", kind: "Marketplace", price: "$575 per group", note: "Up to 4, free cancellation 24 h", url: "https://www.getyourguide.com/zaandam-l1157/from-amsterdam-zaanse-schans-volendam-marken-private-tour-t1016138/" },
      { name: "Tripadvisor (private excursion)", kind: "Marketplace", price: "$1,400.96", note: "Per group up to 4", url: "https://www.tripadvisor.com/AttractionProductReview-g188590-d28537390-Private_tour_to_Zaanse_Schans_Edam_Volendam_and_Marken-Amsterdam_North_Holland_Pro.html" },
    ],
    marketLow: 350,
    marketHigh: 575,
    verdict: "raise",
    advice:
      "You are below Ride Holland (driver only, €470) while including a guide. This is your best-value tour: raise it to €479–499 without losing your edge.",
    suggested: 489,
  },
  {
    slug: "keukenhof-tulip-fields-private",
    label: "Keukenhof & tulip fields",
    length: "5–8 h",
    competitors: [
      { name: "Fixed-price transfer firms", kind: "Driver only", price: "€295 (4 h, 1–3) · €375–425 (5 h)", note: "Tickets not included", url: "https://privatetransfersholland.com/tours/keukenhof-tour-from-amsterdam/" },
      { name: "Booking platform listing", kind: "Driver + host", price: "from €340.99", note: "Includes skip-the-line Keukenhof tickets", url: "https://www.cooldestinations.com/activity/amsterdam/skip-the-line-keukenhof-gardens-sighseeing-tour-from-amsterdam/?language=sv" },
      { name: "Tripadvisor", kind: "Marketplace", price: "from $540", note: "Tickets (€21 pp) not included", url: "https://www.tripadvisor.com/AttractionProductReview-g188590-d14974775-Keukenhof_2027_Private_Tour_from_Amsterdam-Amsterdam_North_Holland_Province.html" },
      { name: "Premium operator", kind: "Driver-guide", price: "from €980", note: "Per booking, about 6 h", url: "https://amsterdamexperiences.nl/tour/keukenhof/" },
    ],
    marketLow: 295,
    marketHigh: 540,
    verdict: "watch",
    advice:
      "Fair price, but some rivals include Keukenhof tickets. Offer a “tickets included” option (about +€21 per guest) so guests skip the queue and you look complete.",
    suggested: null,
  },
  {
    slug: "giethoorn-private-day-trip",
    label: "Giethoorn",
    length: "Full day",
    competitors: [
      { name: "Ride Holland", kind: "Driver only", price: "from €440 per vehicle", note: "6.5 h minivan, up to 8", url: "https://rideholland.com/en/tours/" },
      { name: "Amstelcab", kind: "Hourly chauffeur", price: "€80–100 per hour (~€520 for 8 h)", note: "Per car", url: "https://www.amstelcab.nl/giethoorn-day-trip-driver" },
      { name: "Tripadvisor (private minivan)", kind: "Marketplace", price: "from $572.11", note: "Per group up to 8", url: "https://www.tripadvisor.com/AttractionProductReview-g188590-d27493168-Private_Minivan_Day_Trip_to_Giethoorn_from_Amsterdam-Amsterdam_North_Holland_Provi.html" },
    ],
    marketLow: 440,
    marketHigh: 575,
    verdict: "lower",
    advice:
      "You are €75–200 above the market. Bring it to €569, or keep €649 and include a private boat ride (the thing every guest does there).",
    suggested: 569,
  },
  {
    slug: "delft-the-hague-private-day-trip",
    label: "Delft & The Hague",
    length: "8 h",
    competitors: [
      { name: "Daytrip", kind: "Driver only", price: "US$433 (1–3)", note: "Kinderdijk & Delft, transport only", url: "https://daytrip.com/en/day-trips/from-amsterdam/kinderdijk-delft" },
      { name: "AAA Trip Canvas", kind: "Private minivan", price: "from $1,115.83", note: "8 h, up to 6, V-Class", url: "https://www.aaa.com/tripcanvas/thing-to-do/private-tours-to-kinderdijk-delft-the-hague-from-amsterdam-8h-132155P3" },
      { name: "Amsterdam Experiences", kind: "Luxury driver-guide", price: "from €1,210", note: "8 h, museum tickets included", url: "https://amsterdamexperiences.nl/private-tours-in-holland-and-the-netherlands/" },
    ],
    marketLow: 400,
    marketHigh: 1210,
    verdict: "good",
    advice: "Well placed: far below guided rivals, a little above transport-only. Keep €595.",
    suggested: null,
  },
  {
    slug: "kinderdijk-rotterdam-private-day-trip",
    label: "Kinderdijk & Rotterdam",
    length: "8–9 h",
    competitors: [
      { name: "Daytrip", kind: "Driver only", price: "US$433 (1–3)", note: "Kinderdijk & Delft, transport only", url: "https://daytrip.com/en/day-trips/from-amsterdam/kinderdijk-delft" },
      { name: "Ride Holland (Rotterdam port)", kind: "Driver only", price: "€629 (1–4) · €720 (5–8)", note: "Kinderdijk & Delft from the cruise port", url: "https://rideholland.com/en/tours/cruise-shore-excursion-rotterdam/" },
      { name: "AAA Trip Canvas", kind: "Driver-guide", price: "from $226.93", note: "Per person, tickets and boat included", url: "https://www.aaa.com/tripcanvas/thing-to-do/explore-kinderdijk-delft-and-the-hague-day-tour-from-amsterdam-8718P45" },
    ],
    marketLow: 430,
    marketHigh: 720,
    verdict: "good",
    advice: "Competitive. Mention the Kinderdijk boat and windmill tickets clearly (pay on site) so guests compare fairly.",
    suggested: null,
  },
  {
    slug: "bruges-private-day-trip-from-amsterdam",
    label: "Bruges",
    length: "12–13 h",
    competitors: [
      { name: "Viator (private roundtrip)", kind: "Marketplace", price: "from $549", note: "Price varies by group size", url: "https://www.viator.com/tours/Amsterdam/Private-Sightseeing-Day-Trip-to-Bruges-From-Amsterdam/d525-67032P220" },
      { name: "AAA Trip Canvas", kind: "Custom private", price: "from $609", note: "12 h", url: "https://www.aaa.com/tripcanvas/thing-to-do/bruges-private-custom-tour-from-amsterdam-10916P9" },
      { name: "Dutch Tours and Transfers", kind: "Private", price: "from $720.95", note: "10 h", url: "https://www.viator.com/Amsterdam/Bruges/day-trips-d525-d4836" },
      { name: "With official Bruges guide", kind: "Driver + guide", price: "$1,341", note: "12 h, 3 h guide in Bruges", url: "https://www.aaa.com/tripcanvas/thing-to-do/full-day-private-tour-from-amsterdam-to-bruges-with-hotel-pick-up-8647P758" },
    ],
    marketLow: 550,
    marketHigh: 1340,
    verdict: "watch",
    advice:
      "You are mid-to-high against transport-style listings (from ~$550). Fine for 12–13 h with a driver-guide; add an optional Ghent stop to stand out.",
    suggested: null,
  },
  {
    slug: "cologne-christmas-markets-day-trip",
    label: "Cologne Christmas markets",
    length: "11 h",
    competitors: [
      { name: "Luxury Business Transfers", kind: "Private chauffeur", price: "$1,038 per adult", note: "10 h", url: "https://www.expedia.com/things-to-do/private-day-trip-to-cologne.a48958642.activity-details" },
      { name: "Kölsch market private tour", kind: "Private", price: "from US$2,466", note: "Per traveller, with Düsseldorf stop", url: "https://www.pelago.com/en/activity/pbyeeup37-private-tour-to-kolsch-christmas-market-in-germany-amsterdam" },
      { name: "Small-group minivan", kind: "Shared", price: "€159 per adult", note: "Not private", url: "https://www.aaa.com/tripcanvas/thing-to-do/day-tour-to-cologne-from-amsterdam-39989P9" },
    ],
    marketLow: 1000,
    marketHigh: 2500,
    verdict: "raise",
    advice:
      "The cheapest fully private option we found. December demand is high: €899 is still far below the next private offer.",
    suggested: 899,
  },
  {
    slug: "amsterdam-highlights-by-car",
    label: "Amsterdam highlights by car",
    length: "3–4 h",
    competitors: [
      { name: "Welcome Pickups", kind: "Chauffeur ride", price: "€209", note: "3 h, 1–4 people", url: "https://traveler.welcomepickups.com/en/amsterdam/sightseeing_rides/private-amsterdam-2-hour-city-ride-with-airport-pickup" },
      { name: "Musement", kind: "Luxury car", price: "from $304", note: "3 h, Mercedes", url: "https://www.musement.com/us/amsterdam/luxury-private-amsterdam-city-tour-by-car-217282/" },
      { name: "AAA Trip Canvas", kind: "Private minivan", price: "from $480.59", note: "3–4 h, car for 4", url: "https://ww2.aaa.com/tripcanvas/thing-to-do/private-minivan-sightseeing-tour-in-amsterdam-311609P7" },
    ],
    marketLow: 209,
    marketHigh: 480,
    verdict: "good",
    advice: "Right in the middle of the market. Keep €249.",
    suggested: null,
  },
  {
    slug: "amsterdam-cruise-shore-excursion",
    label: "Cruise shore excursion",
    length: "4–6 h",
    competitors: [
      { name: "Ride Holland", kind: "Driver only", price: "€190 / €230 (Zaanse Schans) · €270 / €350 (Volendam)", note: "Per van, back 1 h before all-aboard", url: "https://rideholland.com/en/tours/cruise-shore-excursion-ijmuiden-amsterdam/" },
      { name: "Mike's Green Tours", kind: "Driver-guide", price: "€240 (3 h) – €520 (8 h)", note: "Up to 4, cruise terminal pick-up", url: "https://www.mikegreentours.com/" },
      { name: "GetYourGuide / Viator", kind: "Marketplace", price: "from $260", note: "5 h private", url: "https://www.getyourguide.com/amsterdam-l36/shore-excursions-tc156/" },
    ],
    marketLow: 240,
    marketHigh: 520,
    verdict: "watch",
    advice:
      "Above the budget offers. Win on trust: promise “back at the ship 1 hour before all-aboard, or we pay your way to the next port”, as cruise guests fear missing the ship most.",
    suggested: null,
  },
  {
    slug: "schiphol-layover-private-tour",
    label: "Schiphol layover",
    length: "5–7 h",
    competitors: [
      { name: "Tripadvisor (tulips & windmills)", kind: "Marketplace", price: "£497.68 / $615–669", note: "Per group up to 8", url: "https://www.tripadvisor.com/AttractionProductReview-g1840814-d32853912-Private_Tulip_Windmill_Layover_Tour_from_Schiphol_Airport-Schiphol_Haarlemmermeer.html" },
      { name: "Zaanse Schans from airport", kind: "Marketplace", price: "$176–224 per adult", note: "About 3 h", url: "https://www.tripadvisor.com/AttractionProductReview-g1840814-d12720227-Zaanse_Schans_Windmills_Private_Tour_from_Amsterdam_Airport-Schiphol_Haarlemmerme.html" },
    ],
    marketLow: 450,
    marketHigh: 620,
    verdict: "raise",
    advice: "You are well below similar layover tours (£498–$669 per group). Try €429.",
    suggested: 429,
  },
  {
    slug: "schiphol-airport-transfer",
    label: "Airport transfer",
    length: "30–45 min",
    competitors: [
      { name: "Welcome Pickups", kind: "Transfer", price: "from €52", note: "Sedan, up to 4", url: "https://www.welcomepickups.com/amsterdam/airport-transfer/" },
      { name: "Airport Transfer Portal", kind: "Transfer", price: "from €65", note: "To city centre", url: "https://www.airporttransferportal.com/zh/transfer/ams-to-amsterdam-city-center" },
      { name: "Transfeero", kind: "Transfer", price: "€190.46", note: "12-seat Sprinter", url: "https://www.transfeero.com/en/amsterdam-airport-schiphol-transfers-ams/" },
    ],
    marketLow: 52,
    marketHigh: 80,
    verdict: "lower",
    advice:
      "€95 is high for 1–4 guests: transfer firms start at €52–65. Use €69 for the car and keep €95 for the van (5–6). Transfers bring guests who then book day tours.",
    suggested: 69,
  },
];

export type FeatureRow = {
  feature: string;
  us: string;
  driverOnly: string;
  marketplace: string;
  premium: string;
  /** Who does best on this line. */
  edge: "us" | "them" | "even";
};

/** Columns: us · driver-only firms (Ride Holland, Amstelcab) · marketplace listings (GetYourGuide, Viator, Tripadvisor) · premium driver-guides (Amsterdam Experiences). */
export const FEATURES: FeatureRow[] = [
  { feature: "Price for the whole group, not per person", us: "Yes", driverOnly: "Yes", marketplace: "Often per person", premium: "Yes", edge: "even" },
  { feature: "Driver also guides you", us: "Yes", driverOnly: "No, driver waits", marketplace: "Varies", premium: "Yes, licensed guide", edge: "us" },
  { feature: "Hotel pick-up", us: "Yes", driverOnly: "Yes", marketplace: "Usually", premium: "Yes", edge: "even" },
  { feature: "Group size", us: "1–6", driverOnly: "Up to 8", marketplace: "Often 1–4", premium: "Up to 6–7", edge: "them" },
  { feature: "Free cancellation up to 24 h", us: "Yes", driverOnly: "Not stated", marketplace: "Yes", premium: "Not stated", edge: "even" },
  { feature: "Book and confirm online at once", us: "Yes", driverOnly: "Yes", marketplace: "Yes", premium: "On request", edge: "even" },
  { feature: "Entry tickets included", us: "No", driverOnly: "No", marketplace: "Some listings", premium: "Often", edge: "them" },
  { feature: "Guest reviews", us: "None yet", driverOnly: "Some", marketplace: "Hundreds to thousands", premium: "Many", edge: "them" },
  { feature: "Phone / WhatsApp on the website", us: "Not yet", driverOnly: "Yes", marketplace: "Through the platform", premium: "Yes", edge: "them" },
  { feature: "Cruise terminal pick-up", us: "Yes", driverOnly: "Yes", marketplace: "Some", premium: "Yes", edge: "even" },
  { feature: "Child seats", us: "Yes, on request", driverOnly: "Not stated", marketplace: "Varies", premium: "Not stated", edge: "us" },
  { feature: "Languages", us: "English", driverOnly: "Several (e.g. Arabic)", marketplace: "Several", premium: "Several", edge: "them" },
  { feature: "Multi-day / Europe packages", us: "No", driverOnly: "Yes (7-day Europe)", marketplace: "Rare", premium: "Yes", edge: "them" },
  { feature: "Hourly “driver at disposal” rate", us: "No", driverOnly: "€65–100 per hour", marketplace: "Rare", premium: "Yes", edge: "them" },
];

export const STRENGTHS = [
  "A driver who also guides, at prices close to driver-only firms.",
  "One clear price for 1–6 guests, shown up front, with no per-person surprises.",
  "Free cancellation up to 24 h, instant online booking and no platform fees when guests book direct.",
  "Your Cologne, layover and Volendam prices are well below comparable private offers.",
];

export type Action = { title: string; why: string; how: string; impact: "High" | "Medium" | "Low" };

export const ACTIONS: Action[] = [
  {
    title: "Get your first 10–20 reviews",
    why: "The biggest gap: marketplace rivals show hundreds of reviews; you show none. Most guests won't book a private driver without them.",
    how: "List 3–4 tours on GetYourGuide and Viator for the first months, and ask every guest for a Google review (the site already emails them).",
    impact: "High",
  },
  {
    title: "Show a phone and WhatsApp number",
    why: "Every direct competitor shows one. Private-tour guests want to ask a question before paying.",
    how: "Admin → Settings → Contact. The WhatsApp button and the business card QR code then appear.",
    impact: "High",
  },
  {
    title: "Fix four prices",
    why: "Two tours are above the market and three leave money on the table.",
    how: "Giethoorn €649 → €569 · Airport transfer €95 → €69 (car) · Volendam & Marken €449 → €489 · Layover €349 → €429 · Cologne €799 → €899.",
    impact: "High",
  },
  {
    title: "Add a 3-hour “Windmills express”",
    why: "Driver-only firms win price shoppers with a €190–240 half day.",
    how: "New option on the Zaanse Schans tour: 3 h, about €229.",
    impact: "Medium",
  },
  {
    title: "Offer “tickets included” options",
    why: "Some rivals include Keukenhof and windmill tickets: it reads as better value and no queues.",
    how: "Add an extra at checkout: Keukenhof ticket about €21 per guest.",
    impact: "Medium",
  },
  {
    title: "Take groups of 7–8",
    why: "Driver-only firms take up to 8; families and friend groups of 7–8 can't book you.",
    how: "Only if you can get an 8-seat van; otherwise point them to a custom quote.",
    impact: "Low",
  },
  {
    title: "Hourly driver and multi-day packages",
    why: "Rivals sell “driver at disposal” (€65–100 per hour) and 2–7 day trips.",
    how: "Add an hourly rate to Custom tours and one 2-day package (e.g. Amsterdam → Bruges → Paris drop-off).",
    impact: "Low",
  },
];
