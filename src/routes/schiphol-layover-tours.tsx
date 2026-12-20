import { createFileRoute } from "@tanstack/react-router";
import { LandingPage, faqJsonLd, type LandingFaq } from "@/components/site/LandingPage";
import { SITE_URL, BRAND_NAME } from "@/config/site";

const URL = `${SITE_URL}/schiphol-layover-tours`;

const FAQS: LandingFaq[] = [
  { q: "How long does my layover need to be?", a: "At least 6 hours between landing and departure for a short tour. With 8 hours or more you can comfortably see Zaanse Schans windmills or the Amsterdam canals." },
  { q: "What if my flight is late?", a: "We track your flight and wait. If the delay leaves too little time, we shorten the route so you are never at risk of missing your connection." },
  { q: "Where do you take us back to?", a: "To the Schiphol departures hall, at least 2 hours before an EU flight and 3 hours before an intercontinental one." },
];

export const Route = createFileRoute("/schiphol-layover-tours")({
  head: () => ({
    meta: [
      { title: `Schiphol Layover Tours: Private Driver from the Airport | ${BRAND_NAME}` },
      { name: "description", content: "Long layover at Schiphol? A private driver meets you at arrivals, shows you windmills, canals or Haarlem, and brings you back in time for your flight. One price per group." },
      { property: "og:title", content: "Schiphol Layover Tours: Private Driver from the Airport" },
      { property: "og:description", content: "Long layover at Schiphol? A private driver meets you at arrivals, shows you windmills, canals or Haarlem, and brings you back in time for your flight. One price per group." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: `${SITE_URL}/photos/zaanse-schans.jpg` },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: URL },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify(faqJsonLd(FAQS)) },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
            { "@type": "ListItem", position: 2, name: "Schiphol layover", item: URL },
          ],
        }),
      },
    ],
  }),
  component: () => (
    <LandingPage
      id="lp_layover"
      eyebrow="Schiphol layover"
      h1="Private Schiphol Layover Tours"
      intro="Six hours or more between flights? Your driver meets you at Schiphol arrivals with a name sign, takes you to see the real Holland, and has you back at departures with time to spare. No trains, no queues, no stress about the clock."
      whatsappMessage="Hi! I have a layover at Schiphol and would like a private tour. My arrival and departure times are:"
      heroImage="/photos/zaanse-schans.jpg"
      bullets={["Meet at Schiphol arrivals", "Back with 2+ hours to spare", "Windmills, canals or Haarlem", "One price for 1\u20136 guests"]}
      filterTours={(t) => /layover|schiphol|zaanse|haarlem|windmill/i.test(`${t.title} ${t.category} ${t.tagline}`)}
      toursHeading="Tours that fit a layover"
      toursSubheading="Pick a short tour; we plan the timing around your flights. Prices are per group."
      sections={[
        { title: "How it works", body: "Send us your arrival and departure times. We check passport control and travel time, then suggest a route. Your driver tracks your flight, waits at arrivals and keeps an eye on the clock all day." },
        { title: "Do I need a visa?", body: "To leave the airport you need to be allowed into the Schengen area. Check your own nationality's rules before booking. Luggage can stay checked through to your final destination, or in the car." },
      ]}
      faqs={FAQS}
    />
  ),
});
