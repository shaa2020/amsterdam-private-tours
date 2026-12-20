import { createFileRoute } from "@tanstack/react-router";
import { LandingPage, faqJsonLd, type LandingFaq } from "@/components/site/LandingPage";
import { SITE_URL, BRAND_NAME } from "@/config/site";

const URL = `${SITE_URL}/easy-pace-tours-reduced-mobility`;

const FAQS: LandingFaq[] = [
  { q: "Is the car wheelchair accessible?", a: "It is not an adapted vehicle with a ramp. A folding wheelchair or walker can usually travel in the boot. Please tell us the size when you book." },
  { q: "How much walking is there?", a: "As little as you like. Many sights can be enjoyed from the car or a short, flat path." },
  { q: "Can a companion help?", a: "Of course. Your driver can also help with bags and getting in and out of the car." },
];

export const Route = createFileRoute("/easy-pace-tours-reduced-mobility")({
  head: () => ({
    meta: [
      { title: `Easy-Pace Private Tours from Amsterdam for Reduced Mobility | ${BRAND_NAME}` },
      { name: "description", content: "Private car tours from Amsterdam with little walking: door-to-door pick-up, parking close to every stop and a relaxed pace. Tell us your needs and we plan the day around them." },
      { property: "og:title", content: "Easy-Pace Private Tours from Amsterdam for Reduced Mobility" },
      { property: "og:description", content: "Private car tours from Amsterdam with little walking: door-to-door pick-up, parking close to every stop and a relaxed pace. Tell us your needs and we plan the day around them." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: `${SITE_URL}/photos/giethoorn.jpg` },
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
            { "@type": "ListItem", position: 2, name: "Easy-pace tours", item: URL },
          ],
        }),
      },
    ],
  }),
  component: () => (
    <LandingPage
      id="lp_mobility"
      eyebrow="Easy-pace tours"
      h1="Easy-Pace Tours with Little Walking"
      intro="See windmills, villages and canals mostly from the comfort of the car, with short, flat walks only where you want them. Pick-up is at your door, we park as close as possible at each stop, and the day goes at your pace."
      whatsappMessage="Hi! I'd like an easy-pace tour with little walking. Our needs are:"
      heroImage="/photos/giethoorn.jpg"
      bullets={["Door-to-door pick-up", "Parking close to each stop", "Short, flat walks only", "Relaxed, private pace"]}
      filterTours={(t) => /countryside|zaanse|volendam|giethoorn|keukenhof|delft|kinderdijk/i.test(`${t.title} ${t.category} ${t.tagline}`)}
      toursHeading="Tours that work well at an easy pace"
      toursSubheading="Prices are per group. Tell us your needs and we adapt the route."
      sections={[
        { title: "Tell us what you need", body: "Every guest is different. Let us know about walking distance, steps, a walker or a folding wheelchair when you book, and we'll confirm honestly what's possible before you pay anything." },
        { title: "Our vehicle", body: "We drive a regular car or van, not an adapted vehicle with a lift or ramp. Guests need to be able to get in and out of a car seat, with help if needed." },
      ]}
      faqs={FAQS}
    />
  ),
});
