import { createFileRoute } from "@tanstack/react-router";
import { LandingPage, faqJsonLd, type LandingFaq } from "@/components/site/LandingPage";
import { SITE_URL, BRAND_NAME } from "@/config/site";

const URL = `${SITE_URL}/volendam-marken-private-tours`;

const FAQS: LandingFaq[] = [
  {
    q: "How long is the trip?",
    a: "Allow about 4 hours for Volendam and Marken, or a full day if you add Zaanse Schans or Edam.",
  },
  {
    q: "Is the ferry between Volendam and Marken included?",
    a: "We drive you across the causeway, so you do not need the ferry. If you would like to take the Marken Express ferry one way, tickets are bought on the day and we meet you on the other side.",
  },
  {
    q: "Do you pick up from Amsterdam hotels?",
    a: "Yes, hotel or apartment pick-up in central Amsterdam is included on day trips.",
  },
];

export const Route = createFileRoute("/volendam-marken-private-tours")({
  head: () => ({
    meta: [
      { title: `Volendam & Marken Private Tours from Amsterdam | ${BRAND_NAME}` },
      {
        name: "description",
        content:
          "Private Volendam and Marken day trips from Amsterdam: the harbour, smoked fish, traditional costume, the Marken lighthouse and the countryside of Waterland. Hotel pick-up.",
      },
      { property: "og:title", content: "Volendam & Marken Private Tours from Amsterdam" },
      {
        property: "og:description",
        content:
          "Fishing villages, wooden houses and the Waterland polders — private, with hotel pick-up from Amsterdam.",
      },
      { property: "og:type", content: "website" },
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
            { "@type": "ListItem", position: 2, name: "Volendam & Marken tours", item: URL },
          ],
        }),
      },
    ],
  }),
  component: () => (
    <LandingPage
      id="lp_volendam_marken"
      eyebrow="Volendam & Marken"
      h1="Private Volendam & Marken Tours from Amsterdam"
      intro="Volendam's harbour and Marken's green wooden houses sit on the old Zuiderzee coast, half an hour from Amsterdam through the flat, canal-cut polders of Waterland. A private driver links them at your pace, with stops for smoked eel, cheese and photos."
      whatsappMessage={`Hi ${BRAND_NAME}! I'd like a private Volendam & Marken tour — what's available?`}
      bullets={[
        "Volendam harbour & Marken island",
        "Waterland polder villages",
        "Private, no fixed groups",
        "Hotel pick-up & drop-off",
      ]}
      filterTours={(t) =>
        /volendam|marken|edam|waterland|countryside|village|day trip/i.test(
          `${t.title} ${t.category} ${t.tagline}`,
        )
      }
      toursHeading="Village & countryside day trips"
      toursSubheading="Private trips out of Amsterdam. Prices are per group, for 1 to 6 guests."
      sections={[
        {
          title: "What you see",
          body: "The route crosses Waterland's polders and dikes to Volendam, a working harbour famous for smoked fish and traditional costume, then over the causeway to Marken, where the wooden houses stand on mounds against the water and a lighthouse marks the end of the island. Edam and its cheese market are a short detour.",
        },
        {
          title: "Pairing with Zaanse Schans",
          body: "Most full-day guests combine Volendam and Marken with the windmills at Zaanse Schans. Your driver plans the order to miss the coach groups at each stop.",
        },
      ]}
      faqs={FAQS}
    />
  ),
});
