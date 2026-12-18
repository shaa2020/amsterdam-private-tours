import { createFileRoute } from "@tanstack/react-router";
import { LandingPage, faqJsonLd, type LandingFaq } from "@/components/site/LandingPage";
import { SITE_URL, BRAND_NAME } from "@/config/site";

const URL = `${SITE_URL}/amsterdam-private-tours`;

const FAQS: LandingFaq[] = [
  {
    q: "What does 'private tour' mean?",
    a: "The car and the driver-guide are for your group only. No strangers and no fixed departure times: you choose when to start, and the pace is yours.",
  },
  {
    q: "How is the price worked out?",
    a: "Every tour has one price for the whole group, from 1 up to 6 guests. Two people pay the same as six, so the more of you there are, the less it costs each.",
  },
  {
    q: "What if we are more than 6?",
    a: "Message us. For larger groups we send a second car or van with its own driver, and both travel together.",
  },
  {
    q: "Do you pick us up at our hotel?",
    a: "Yes. Day trips start and end at your hotel or apartment in central Amsterdam, or at the cruise terminal.",
  },
];

export const Route = createFileRoute("/amsterdam-private-tours")({
  head: () => ({
    meta: [
      { title: `Private Day Tours from Amsterdam by Car | ${BRAND_NAME}` },
      {
        name: "description",
        content:
          "Private day tours from Amsterdam by car for 1 to 6 guests at one price per group: windmills, fishing villages, tulip fields, Delft and The Hague. Local driver-guide and hotel pick-up.",
      },
      { property: "og:title", content: `Private Day Tours from Amsterdam | ${BRAND_NAME}` },
      {
        property: "og:description",
        content: "Your own car and driver-guide for the day. One price for up to 6 guests.",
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
            { "@type": "ListItem", position: 2, name: "Private day tours", item: URL },
          ],
        }),
      },
    ],
  }),
  component: () => (
    <LandingPage
      id="lp_amsterdam_private"
      eyebrow="Private tours"
      h1="Private Tours from Amsterdam by Car"
      intro="Your own comfortable car and a local driver-guide for the day. We collect you at your hotel, take you to the windmills, the old fishing villages or the tulip fields, and bring you back when you are ready. One price covers your whole group of up to 6."
      whatsappMessage={`Hi ${BRAND_NAME}! I'd like a private day tour from Amsterdam. What's available?`}
      bullets={[
        "One price for 1–6 guests",
        "Hotel pick-up included",
        "Local driver-guide",
        "Free cancellation up to 24h",
      ]}
      filterTours={(t) => /./i.test(`${t.title} ${t.category} ${t.tagline}`)}
      toursHeading="Private day tours"
      toursSubheading="Every tour is private to your group. Prices are per group, for 1 to 6 guests."
      sections={[
        {
          title: "Why go private",
          body: "A coach tour runs to a timetable and waits for 40 strangers. In your own car you leave when you are ready, stop where you want a photo, and spend longer where you are enjoying yourselves.",
        },
        {
          title: "Where we go",
          body: "The Zaanse Schans windmills, Volendam and Marken on the old Zuiderzee, Edam, Keukenhof and the bulb fields in spring, Giethoorn, Delft and The Hague, and the windmills of Kinderdijk. Most are 30 to 90 minutes from central Amsterdam.",
        },
      ]}
      faqs={FAQS}
    />
  ),
});
