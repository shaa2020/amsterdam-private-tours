import { createFileRoute } from "@tanstack/react-router";
import { LandingPage, faqJsonLd, type LandingFaq } from "@/components/site/LandingPage";
import { SITE_URL, BRAND_NAME } from "@/config/site";

const URL = `${SITE_URL}/family-private-tours-amsterdam`;

const FAQS: LandingFaq[] = [
  { q: "Are child seats included?", a: "Yes, child seats and boosters are free. Tell us the ages when you book." },
  { q: "Does a child count as a guest?", a: "Yes, every person counts towards the maximum of 6 per car or van, but the price is per group, so children don't add cost." },
  { q: "Can we take a pushchair?", a: "Yes, a folded pushchair fits in the boot." },
];

export const Route = createFileRoute("/family-private-tours-amsterdam")({
  head: () => ({
    meta: [
      { title: `Family Private Tours from Amsterdam with Child Seats | ${BRAND_NAME}` },
      { name: "description", content: "Private day tours from Amsterdam for families: free child seats, short drives, toilet and snack stops, and stops kids love: windmills, clogs, cheese and the beach." },
      { property: "og:title", content: "Family Private Tours from Amsterdam with Child Seats" },
      { property: "og:description", content: "Private day tours from Amsterdam for families: free child seats, short drives, toilet and snack stops, and stops kids love: windmills, clogs, cheese and the beach." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: `${SITE_URL}/photos/volendam.jpg` },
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
            { "@type": "ListItem", position: 2, name: "Families with kids", item: URL },
          ],
        }),
      },
    ],
  }),
  component: () => (
    <LandingPage
      id="lp_family"
      eyebrow="Families with kids"
      h1="Private Family Tours from Amsterdam"
      intro="Travelling with children is easier in your own car. Free child seats, a driver who doesn't mind extra stops, and a day planned around little legs: windmills to climb, clogs being made, cheese to taste and space to run around."
      whatsappMessage="Hi! We're a family and would like a private tour. Our children are aged:"
      heroImage="/photos/volendam.jpg"
      bullets={["Free child & booster seats", "Stops whenever you need", "Kid-friendly windmills, clogs, cheese", "One price for the whole family"]}
      filterTours={(t) => /zaanse|volendam|countryside|windmill|beach|haarlem|giethoorn/i.test(`${t.title} ${t.category} ${t.tagline}`)}
      toursHeading="Family favourites"
      toursSubheading="Prices are per group, for up to 6 people including children."
      sections={[
        { title: "Why families choose a private car", body: "No dragging tired kids through train stations. Pushchairs and bags stay in the car, the route bends around nap times, and you can stop for ice cream or a playground without asking anyone." },
        { title: "Tell us their ages", body: "Add your children's ages when you book and we bring the right seats, free of charge. Babies, toddlers and older kids are all welcome." },
      ]}
      faqs={FAQS}
    />
  ),
});
