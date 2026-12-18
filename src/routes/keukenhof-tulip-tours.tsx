import { createFileRoute } from "@tanstack/react-router";
import { LandingPage, faqJsonLd, type LandingFaq } from "@/components/site/LandingPage";
import { SITE_URL, BRAND_NAME } from "@/config/site";

const URL = `${SITE_URL}/keukenhof-tulip-tours`;

const FAQS: LandingFaq[] = [
  {
    q: "Are Keukenhof tickets included?",
    a: "No. Keukenhof tickets are timed and sold online only by Keukenhof. Book your slot and we plan the trip around it.",
  },
  {
    q: "When are the tulips in bloom?",
    a: "Usually from about mid-April to early May, depending on the weather. Keukenhof itself is open roughly mid-March to mid-May.",
  },
  {
    q: "Can we walk into the tulip fields?",
    a: "No — the fields are working farms and walking into them damages the crop. We stop at places where you can photograph them from the edge.",
  },
  {
    q: "Do you pick up from Amsterdam hotels?",
    a: "Yes, hotel pick-up in central Amsterdam is included on this trip.",
  },
];

export const Route = createFileRoute("/keukenhof-tulip-tours")({
  head: () => ({
    meta: [
      { title: `Keukenhof & Tulip Field Private Tours from Amsterdam | ${BRAND_NAME}` },
      {
        name: "description",
        content:
          "Private Keukenhof tours from Amsterdam in tulip season: the gardens, the bulb fields around Lisse and the flower route, with hotel pick-up and no coach groups.",
      },
      { property: "og:title", content: "Keukenhof & Tulip Field Tours from Amsterdam" },
      {
        property: "og:description",
        content:
          "Keukenhof gardens and the striped bulb fields of Lisse — private, with hotel pick-up from Amsterdam.",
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
            { "@type": "ListItem", position: 2, name: "Keukenhof tulip tours", item: URL },
          ],
        }),
      },
    ],
  }),
  component: () => (
    <LandingPage
      id="lp_keukenhof"
      eyebrow="Tulip season"
      h1="Private Keukenhof & Tulip Field Tours"
      intro="For about eight weeks each spring the fields between Haarlem and Leiden turn into stripes of red, yellow and purple, and Keukenhof opens its seven million bulbs. A private driver gets you there early, takes you through the open fields the coaches skip, and brings you back when you are ready."
      whatsappMessage={`Hi ${BRAND_NAME}! I'd like a private Keukenhof / tulip field tour — what's available?`}
      bullets={[
        "Keukenhof gardens",
        "Bulb fields around Lisse",
        "Private, no fixed groups",
        "Hotel pick-up & drop-off",
      ]}
      filterTours={(t) =>
        /keukenhof|tulip|flower|bulb|spring|lisse/i.test(`${t.title} ${t.category} ${t.tagline}`)
      }
      toursHeading="Tulip-season tours"
      toursSubheading="Available while Keukenhof is open (roughly mid-March to mid-May). Prices are per group, for 1 to 6 guests."
      sections={[
        {
          title: "When to go",
          body: "Keukenhof opens for about eight weeks from mid-March to mid-May; the exact dates change every year. The fields peak at different times — crocuses and daffodils first, tulips from mid-April. Tell us your dates and we will tell you honestly what will be in bloom.",
        },
        {
          title: "Keukenhof tickets",
          body: "Keukenhof sells timed, dated tickets online only and they sell out on spring weekends. Book yours directly with Keukenhof; tickets are not included in the tour price. We plan pick-up around your entry time.",
        },
        {
          title: "The fields the coaches skip",
          body: "After the gardens your driver takes the back roads through the bulb fields around Lisse, Hillegom and Noordwijkerhout, stopping where you can photograph safely from the roadside without walking into the farmers' fields.",
        },
      ]}
      faqs={FAQS}
    />
  ),
});
