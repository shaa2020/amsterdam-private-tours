import { createFileRoute, Link } from "@tanstack/react-router";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { WhatsappFab } from "@/components/site/Whatsapp";
import { useTours, tourPricing } from "@/lib/cms";
import { useSiteBrand } from "@/lib/brand";
import { CANCELLATION_POLICY_BULLETS } from "@/lib/cancellation";

import { SITE_URL, BRAND_NAME } from "@/config/site";
const TITLE = `How Much Does a Private Day Tour from Amsterdam Cost? 2026 Prices | ${BRAND_NAME}`;
const DESCRIPTION =
  "Our 2026 prices for private day tours from Amsterdam by car: one price per group of up to 6, what changes the price, private vs coach tours, and why booking direct costs less.";
const URL = `${SITE_URL}/tours/pricing-guide`;

export const Route = createFileRoute("/tours/pricing-guide")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "How much does a private day tour from Amsterdam cost?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Every tour has one price for the whole group, from 1 up to 6 guests. Half-day trips such as Zaanse Schans sit at the lower end of our price list, full days to Giethoorn, Delft and The Hague or Kinderdijk at the top. The full list with current prices is on this page.",
              },
            },
            {
              "@type": "Question",
              name: "Is the price per person or per group?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Per group. One price covers the car, the driver-guide and your whole group of 1 to 6 guests. Two people pay the same as six.",
              },
            },
            {
              "@type": "Question",
              name: "Is hotel pick-up included?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Yes. Day trips start and end at your hotel or apartment in central Amsterdam. You can also meet your driver at a central meeting point.",
              },
            },
            {
              "@type": "Question",
              name: "Can I cancel and get a refund?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Free cancellation up to 24 hours before the tour. Cancellations made less than 24 hours before the tour are non-refundable. If a tour has been rescheduled, the original booked date and time is used to calculate the 24-hour window.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: PricingGuidePage,
});

function PricingGuidePage() {
  const { data: tours = [], isLoading } = useTours();
  const brand = useSiteBrand();
  const pickupFee = Math.round((brand.hotelPickupFeeCents ?? 0) / 100);

  const published = tours.filter((t) => t.published !== false);
  const sorted = [...published].sort(
    (a, b) => tourPricing(a).current - tourPricing(b).current,
  );
  const cheapest = sorted.length ? tourPricing(sorted[0]!).current : null;
  const dearest = sorted.length
    ? tourPricing(sorted[sorted.length - 1]!).current
    : null;

  return (
    <div className="min-h-screen bg-paper text-ink overflow-x-clip">
      <Nav />
      <main className="pt-[94px] md:pt-[118px] pb-20 md:pb-28">
        <div className="container-x max-w-3xl">
          <p className="eyebrow text-gold mb-3">Pricing guide</p>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold text-ink leading-tight mb-6">
            What a private day tour from Amsterdam costs
          </h1>
          <p className="text-body leading-relaxed text-lg">
            Tour prices online rarely say what they include: is it per person or
            per car, is pick-up extra, how many can come? This page lays out our
            prices in full, and what moves the number up or down.
            {cheapest && dearest ? (
              <>
                {" "}
                Today our tours run from <strong>€{cheapest}</strong> to{" "}
                <strong>€{dearest}</strong> per group of up to 6.
              </>
            ) : null}
          </p>

          <h2 className="font-display text-2xl font-semibold text-ink mt-12 mb-4">
            Our current price list
          </h2>
          <p className="text-body leading-relaxed mb-5">
            Every price covers the whole group, from 1 up to 6 guests. The last
            column shows what that works out at each when 6 of you travel.
          </p>

          {isLoading ? (
            <p className="text-body/70">Loading current prices…</p>
          ) : sorted.length === 0 ? (
            <p className="text-body/70">
              Price list is being updated —{" "}
              <Link to="/contact" className="text-gold hover:underline">
                ask us for today's prices
              </Link>
              .
            </p>
          ) : (
            <div className="overflow-x-auto border border-border rounded-lg">
              <table className="w-full text-left text-sm">
                <thead className="bg-ink/5">
                  <tr>
                    <th className="p-3 font-semibold">Tour</th>
                    <th className="p-3 font-semibold hidden sm:table-cell">Duration</th>
                    <th className="p-3 font-semibold">
                      Per group
                    </th>
                    <th className="p-3 font-semibold">
                      Each, for 6
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((tour) => {
                    const p = tourPricing(tour);
                    return (
                      <tr key={tour.slug} className="border-t border-border">
                        <td className="p-3">
                          <Link
                            to="/tours/$slug"
                            params={{ slug: tour.slug }}
                            className="text-gold font-medium hover:underline"
                          >
                            {tour.title}
                          </Link>
                          <span className="block sm:hidden text-[12px] text-body/70 mt-0.5">{tour.duration}</span>
                        </td>
                        <td className="p-3 text-body/80 hidden sm:table-cell">{tour.duration}</td>
                        <td className="p-3 whitespace-nowrap">
                          {p.onSale ? (
                            <>
                              <span className="line-through text-body/50 mr-2">
                                €{p.original}
                              </span>
                              <strong>€{p.current}</strong>
                            </>
                          ) : (
                            <strong>€{p.current}</strong>
                          )}
                        </td>
                        <td className="p-3 whitespace-nowrap text-body/80">
                          {tour.perPersonPricing ? "—" : `€${Math.round(p.current / 6)}`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <h2 className="font-display text-2xl font-semibold text-ink mt-12 mb-4">
            What changes the price
          </h2>
          <ul className="list-disc pl-5 text-body leading-relaxed space-y-2">
            <li>
              <strong>Duration.</strong> A half day costs less than a full day,
              simply because the driver's day is the real cost.
            </li>
            <li>
              <strong>Distance.</strong> Zaanse Schans and Volendam are 20 to 30
              minutes away. Giethoorn, Kinderdijk, Delft and The Hague are further,
              so those full days sit at the top of the price list.
            </li>
            <li>
              <strong>Group size.</strong> It doesn't change the price: 1 to 6
              guests pay the same. Groups larger than 6 need a second vehicle,
              which we quote separately.
            </li>
            <li>
              <strong>Hotel pick-up.</strong> Pick-up and drop-off at your hotel in
              central Amsterdam{pickupFee ? <> adds a flat €{pickupFee}</> : <> is included</>}.
              Meeting your driver at a central point is free.
            </li>
            <li>
              <strong>Season.</strong> Tulip season and summer weekends book out
              first. The price is the same, but the choice of dates narrows, so
              book early.
            </li>
            <li>
              <strong>Entrance tickets.</strong> Museum and attraction tickets
              (for example Keukenhof or the Rijksmuseum) are paid separately at the door and are
              never included in the tour price.
            </li>
          </ul>

          <h2 className="font-display text-2xl font-semibold text-ink mt-12 mb-4">
            Private car vs coach tours
          </h2>
          <p className="text-body leading-relaxed">
            Coach tours advertise a low price per seat, and they can work out
            cheaper if you are travelling alone. The trade-off is a fixed route,
            a fixed timetable and 40 strangers on the bus.
          </p>
          <p className="text-body leading-relaxed mt-3">
            Everything we run is private. You get the whole car, the driver
            adapts the day to what you want to see, and you stop wherever you
            like. For a family or a group of friends, splitting one group price
            often costs about the same as coach seats, and it's a completely
            different day.
          </p>

          <h2 className="font-display text-2xl font-semibold text-ink mt-12 mb-4">
            Deposits, payment and cancellation
          </h2>
          <ul className="list-disc pl-5 text-body leading-relaxed space-y-2">
            <li>
              You can pay in full at booking, or pay a deposit from 20% and
              settle the balance later — the exact amount due is shown before
              you confirm.
            </li>
            <li>
              Card and wallet payments are handled by our payment provider; no
              card details are stored by us.
            </li>
            {CANCELLATION_POLICY_BULLETS.map((b) => (
              <li key={b.text}>{b.text}</li>
            ))}
          </ul>

          <h2 className="font-display text-2xl font-semibold text-ink mt-12 mb-4">
            Getting the best value
          </h2>
          <p className="text-body leading-relaxed">
            The more of you share the car, the less each person pays, so a full
            car of 6 is the best value. A full day that combines the windmills
            with Volendam and Marken costs less than two separate half days. And
            if none of the fixed routes fit,{" "}
            <Link to="/tours/custom" className="text-gold hover:underline">
              build a custom tour and see the price update as you choose
            </Link>
            .
          </p>

          <div className="mt-12 pt-8 border-t border-border flex flex-wrap gap-4">
            <Link
              to="/tours"
              className="text-gold text-sm font-semibold hover:underline"
            >
              See all tours and prices →
            </Link>
            <Link
              to="/contact"
              className="text-gold text-sm font-semibold hover:underline"
            >
              Ask us about a specific route →
            </Link>
          </div>
        </div>
      </main>
      <Footer />
      <WhatsappFab />
    </div>
  );
}
