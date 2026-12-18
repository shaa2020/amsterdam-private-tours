import { createFileRoute } from "@tanstack/react-router";
import { LandingPage, faqJsonLd, type LandingFaq } from "@/components/site/LandingPage";
import { SITE_URL, BRAND_NAME } from "@/config/site";

const URL = `${SITE_URL}/amsterdam-cruise-port-tours`;

const FAQS: LandingFaq[] = [
  {
    q: "Do you pick up at the Amsterdam cruise terminal?",
    a: "Yes. We meet you outside Passenger Terminal Amsterdam with a sign showing your name. Tell us your ship and docking time when you book.",
  },
  {
    q: "My ship docks at IJmuiden — can you still help?",
    a: "Yes. IJmuiden is about 30 km from the city and we pick you up there by car. Tell us your ship and date when you book.",
  },
  {
    q: "Will I get back to my ship on time?",
    a: "Always. We plan the tour around your all-aboard time, keep a buffer and drop you back at the terminal.",
  },
  {
    q: "What if my ship arrives late?",
    a: "We follow your ship's actual arrival and adjust the start. If the port call is cancelled by the cruise line, you are not charged.",
  },
];

export const Route = createFileRoute("/amsterdam-cruise-port-tours")({
  head: () => ({
    meta: [
      { title: `Amsterdam Cruise Port Tours — Private Shore Excursions | ${BRAND_NAME}` },
      {
        name: "description",
        content:
          "Private shore excursions by car from Passenger Terminal Amsterdam: the Zaanse Schans windmills, Volendam or the city, with pick-up at the terminal, one price per group and a guaranteed return before all-aboard.",
      },
      {
        property: "og:title",
        content: `Amsterdam Cruise Port Tours by Private Car | ${BRAND_NAME}`,
      },
      {
        property: "og:description",
        content:
          "Pick-up at the terminal, the windmills or the city, back on board with time to spare. One price for up to 6 guests.",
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
            { "@type": "ListItem", position: 2, name: "Amsterdam cruise port tours", item: URL },
          ],
        }),
      },
    ],
  }),
  component: () => (
    <LandingPage
      id="lp_cruise_port"
      eyebrow="Cruise port"
      h1="Amsterdam Cruise Port Tours by Private Car"
      intro="We meet you at Passenger Terminal Amsterdam, drive you to the windmills, a fishing village or the highlights of the city in the hours you have, and get you back on board with room to spare. One price covers your group of up to 6."
      whatsappMessage={`Hi ${BRAND_NAME}! My ship docks in Amsterdam and I'd like a private shore excursion. What's available?`}
      bullets={[
        "Pick-up at the terminal",
        "Back before all-aboard, guaranteed",
        "Private — your group only",
        "Book direct, no agency fee",
      ]}
      filterTours={(t) =>
        /cruise|shore|zaanse|windmill|volendam|city|highlights/i.test(
          `${t.title} ${t.category} ${t.tagline}`,
        )
      }
      toursHeading="Shore excursions that fit a port day"
      toursSubheading="Private routes built around your all-aboard time. Prices are per group, for 1 to 6 guests."
      sections={[
        {
          title: "Where we meet you",
          body: "Most ships dock at Passenger Terminal Amsterdam (PTA) on the Piet Heinkade. Your driver waits outside the terminal with a sign showing your name. Some ships dock at IJmuiden instead — tell us your ship and we will confirm the meeting point.",
        },
        {
          title: "What you can see in four to eight hours",
          body: "Four hours is enough for the Zaanse Schans windmills and a drive past the city highlights. A full port day adds Volendam and Marken, or Edam and its cheese market.",
        },
        {
          title: "Getting back to the ship on time",
          body: "Your all-aboard time is the fixed point of the plan. We work backwards from it, keep a safety buffer and return you to the terminal door. If your ship arrives late, we shift the start instead of cutting the tour short.",
        },
      ]}
      faqs={FAQS}
    />
  ),
});
