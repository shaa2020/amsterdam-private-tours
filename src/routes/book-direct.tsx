import { createFileRoute } from "@tanstack/react-router";
import { LandingPage, faqJsonLd, type LandingFaq } from "@/components/site/LandingPage";

import { SITE_URL, BRAND_NAME } from "@/config/site";
const URL = `${SITE_URL}/book-direct`;

const FAQS: LandingFaq[] = [
  {
    q: "Is it cheaper to book a private tour directly?",
    a: `Booking platforms add their own fees and commission on top of the tour. When you book with ${BRAND_NAME} directly there is no agency booking fee — you pay the operator price.`,
  },
  {
    q: "Do I have to pay everything upfront?",
    a: "No. Booking direct means no platform booking fee: you pay the same group price shown on this site, and the checkout shows how and when to pay.",
  },
  {
    q: "Can I talk to my driver before the tour?",
    a: "Yes. You get a private My Tour page with your driver's name and contact, the meeting point on a map, and a direct line to our team — no call centre in between.",
  },
  {
    q: "Is the tour private?",
    a: "Always. The car and driver are for your group only, and the route can be adjusted as you go.",
  },
  {
    q: "Can you pick us up at our hotel or the cruise terminal?",
    a: "Yes. Choose hotel pick-up at checkout or select one of our meeting points, including Passenger Terminal Amsterdam.",
  },
];

export const Route = createFileRoute("/book-direct")({
  head: () => ({
    meta: [
      { title: `Book Private Day Tours from Amsterdam Direct — No Agency Fees | ${BRAND_NAME}` },
      {
        name: "description",
        content:
          "Skip GetYourGuide & Viator fees. Book your private day tour from Amsterdam direct with local drivers — one group price, hotel or cruise pick-up, direct support.",
      },
      { property: "og:title", content: "Book Private Day Tours from Amsterdam Direct — No Agency Fees" },
      {
        property: "og:description",
        content: "Private tours in Amsterdam with local drivers. One group price, hotel & cruise pick-up, direct support.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: URL },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(faqJsonLd(FAQS)) }],
  }),
  component: () => (
    <LandingPage
      id="lp_book_direct"
      eyebrow="Book direct & save"
      h1="Book Your Private Day Tour Direct"
      intro={`Found us on a booking platform? Booking straight with ${BRAND_NAME} means no agency booking fee, one clear group price, and a direct line to the local driver who will show you the Netherlands.`}
      whatsappMessage={`Hi ${BRAND_NAME}! I'd like to book a private tour directly — what's available?`}
      bullets={[
        "No agency booking fee",
        "No booking fees",
        "Hotel & cruise pick-up",
        "Direct line to our team",
      ]}
      toursHeading="Choose your tour"
      toursSubheading="Every tour is private, with a local driver and clear per-person prices."
      sections={[
        {
          title: "Why booking direct is better",
          body: "Platforms sit between you and the people actually running the tour. Book direct and you deal with us from start to finish — your questions answered directly, your pick-up arranged personally, and changes handled by the team who drives you.",
        },
        {
          title: "Clear, simple pricing",
          body: "One price for your whole group of up to 6 guests, with hotel pick-up included. No platform fees, no per-person surprises. You get a confirmation email and your own private tour page as soon as you book.",
        },
      ]}
      faqs={FAQS}
    />
  ),
});
