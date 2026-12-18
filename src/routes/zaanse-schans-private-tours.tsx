import { createFileRoute } from "@tanstack/react-router";
import { LandingPage, faqJsonLd, type LandingFaq } from "@/components/site/LandingPage";
import { SITE_URL, BRAND_NAME } from "@/config/site";

const URL = `${SITE_URL}/zaanse-schans-private-tours`;

const FAQS: LandingFaq[] = [
  {
    q: "How long does a Zaanse Schans trip take?",
    a: "A half-day (about 4 hours door to door) covers Zaanse Schans comfortably. A full day lets you add Volendam, Marken or Edam.",
  },
  {
    q: "Are windmill tickets included?",
    a: "Entry to individual windmills and the Zaans Museum is paid separately on the day and is not included in the tour price. The village itself, the clog workshop and the cheese farm are free to visit.",
  },
  {
    q: "Can we add Volendam and Marken?",
    a: "Yes. The classic full-day route pairs the windmills with the fishing village of Volendam and the island of Marken.",
  },
  {
    q: "Do you pick up from Amsterdam hotels?",
    a: "Yes, hotel or apartment pick-up in central Amsterdam is included on day trips, and we drop you back where you started.",
  },
];

export const Route = createFileRoute("/zaanse-schans-private-tours")({
  head: () => ({
    meta: [
      { title: "Zaanse Schans Private Tours from Amsterdam — Windmills & Dutch Villages" },
      {
        name: "description",
        content:
          "Private Zaanse Schans day trips from Amsterdam: working windmills, clog and cheese makers, wooden Zaan houses, with Volendam and Marken as options. Hotel pick-up, no coach groups.",
      },
      { property: "og:title", content: "Zaanse Schans Private Tours from Amsterdam" },
      {
        property: "og:description",
        content:
          "Windmills, cheese, clogs and the old Dutch countryside — private, with hotel pick-up from Amsterdam.",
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
            { "@type": "ListItem", position: 2, name: "Zaanse Schans private tours", item: URL },
          ],
        }),
      },
    ],
  }),
  component: () => (
    <LandingPage
      id="lp_zaanse_schans"
      eyebrow="Zaanse Schans"
      h1="Private Zaanse Schans Tours from Amsterdam"
      intro="Working windmills on the river Zaan, a clog workshop, a cheese farm and green wooden houses — the Dutch countryside everyone pictures, twenty minutes north of Amsterdam. One private vehicle, one driver, no coach group of forty."
      whatsappMessage={`Hi ${BRAND_NAME}! I'd like a private Zaanse Schans tour from Amsterdam — what's available?`}
      bullets={[
        "Half or full day from Amsterdam",
        "Hotel pick-up & drop-off",
        "Private, no fixed groups",
        "Volendam & Marken option",
      ]}
      filterTours={(t) =>
        /zaanse|windmill|countryside|village|volendam|marken|day trip/i.test(
          `${t.title} ${t.category} ${t.tagline}`,
        )
      }
      toursHeading="Windmill & countryside tours"
      toursSubheading="Private trips out of Amsterdam in a comfortable vehicle. Prices are per group, for 1 to 6 guests."
      sections={[
        {
          title: "Why go private to Zaanse Schans",
          body: "The coach tours arrive in waves between 10:00 and 15:00. With a private driver you arrive before them or after them, see the windmills without the crowd, and leave when you are ready. Between stops your driver explains how the Zaan region became one of the first industrial areas in the world — powered entirely by wind.",
        },
        {
          title: "A realistic plan",
          body: "A half day covers Zaanse Schans with time inside a windmill, the clog workshop and the cheese farm. A full day adds the fishing village of Volendam and the island of Marken, or the cheese town of Edam, with lunch on the water.",
        },
      ]}
      faqs={FAQS}
    />
  ),
});
