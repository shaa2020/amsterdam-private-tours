import { createFileRoute } from "@tanstack/react-router";
import { LandingPage, faqJsonLd, type LandingFaq } from "@/components/site/LandingPage";
import { SITE_URL, BRAND_NAME } from "@/config/site";

const URL = `${SITE_URL}/proposal-anniversary-tours`;

const FAQS: LandingFaq[] = [
  { q: "Can you take photos?", a: "Yes. Your driver is happy to take photos or a short video on your phone." },
  { q: "Can I add flowers and bubbles?", a: "Yes, choose \"Flowers & bubbles\" in the booking extras or tell us what you'd like." },
  { q: "What's the best time of day?", a: "Late afternoon for soft light, or early morning for empty windmill fields. In spring the tulip fields are the most colourful." },
];

export const Route = createFileRoute("/proposal-anniversary-tours")({
  head: () => ({
    meta: [
      { title: `Romantic Private Tours: Proposals & Anniversaries near Amsterdam | ${BRAND_NAME}` },
      { name: "description", content: "Plan a proposal or anniversary day trip from Amsterdam: private car, a quiet spot by the windmills or tulip fields, flowers and bubbles on request. We help keep the secret." },
      { property: "og:title", content: "Romantic Private Tours: Proposals & Anniversaries near Amsterdam" },
      { property: "og:description", content: "Plan a proposal or anniversary day trip from Amsterdam: private car, a quiet spot by the windmills or tulip fields, flowers and bubbles on request. We help keep the secret." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: `${SITE_URL}/photos/hero-kinderdijk.jpg` },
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
            { "@type": "ListItem", position: 2, name: "Proposals & anniversaries", item: URL },
          ],
        }),
      },
    ],
  }),
  component: () => (
    <LandingPage
      id="lp_romantic"
      eyebrow="Proposals & anniversaries"
      h1="Proposals & Anniversaries, Planned in Private"
      intro="Windmills at sunset, a tulip field in spring, a quiet dyke above the water. We know the spots without crowds and plan the day so the big moment feels natural. Flowers and bubbles can wait in the car, and your partner won't suspect a thing."
      whatsappMessage="Hi! I'm planning a surprise (proposal / anniversary) and would love your help. Date:"
      heroImage="/photos/hero-kinderdijk.jpg"
      bullets={["Quiet, photogenic spots", "Flowers & bubbles on request", "We help keep the secret", "Just the two of you"]}
      filterTours={(t) => /kinderdijk|zaanse|keukenhof|tulip|giethoorn|countryside|windmill/i.test(`${t.title} ${t.category} ${t.tagline}`)}
      toursHeading="Most romantic day trips"
      toursSubheading="One price for the two of you. Tell us your idea and we plan the rest."
      sections={[
        { title: "How we help", body: "Tell us the date and what your partner loves. We suggest the place and time with the best light and the fewest people, add flowers or bubbles from the booking extras, and can take photos of the moment." },
        { title: "Keep it a surprise", body: "Book under your own email and mention it's a surprise in the notes. Our messages on the day go only to you." },
      ]}
      faqs={FAQS}
    />
  ),
});
