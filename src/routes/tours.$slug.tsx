import { createFileRoute, Link } from "@tanstack/react-router";
import { LocalPrice } from "@/components/site/LocalPrice";
import { useState } from "react";
import { priceUnitShort, GROUP_MAX_GUESTS } from "@/lib/pricing";
import { Clock, Users } from "lucide-react";
import { TourCard } from "@/components/site/TourCard";
import { Nav } from "@/components/site/Nav";
import { MediaImage } from "@/components/site/MediaImage";
import { Footer } from "@/components/site/Footer";
import { WhatsappFab } from "@/components/site/Whatsapp";
import { TourBookingPanel } from "@/components/site/TourBookingPanel";
import { PromoSlot } from "@/components/promo/PromoSlot";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ReviewsSection } from "@/components/site/ReviewsSection";
import { StarRating } from "@/components/site/StarRating";
import { useTour, useTours, tourPricing, mapTour } from "@/lib/cms";
import { activeOptions, optionPrice, resolveContent } from "@/lib/tour-options";
import { DurationOptions } from "@/components/site/DurationOptions";
import { getPublishedTourBySlug } from "@/lib/cms.functions";
import { aggregateReviews, useTourReviews } from "@/lib/reviews";
import { useEffect } from "react";
import { trackTourView, trackBookingCtaClick, trackWhatsappClick } from "@/lib/analytics";

import { SITE_URL, BRAND_NAME } from "@/config/site";
import { useSiteBrand } from "@/lib/brand";
function TourViewTracker({ tour, value }: { tour: { id?: string | null; slug?: string | null; title?: string | null }; value: number }) {
  useEffect(() => {
    trackTourView(tour, value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tour.slug]);
  return null;
}

/** Rich-result data for Google: product offers per duration, group price, stops. */
function tourSchema(tour: NonNullable<ReturnType<typeof mapTour>>, url: string) {
  const active = (tour.options ?? []).filter((o) => o.isActive !== false);
  const prices = active.length
    ? active.map((o) => o.salePrice ?? o.price)
    : [tour.salePrice ?? tour.priceFrom];
  const groupSpec = (price: number) => ({
    "@type": "UnitPriceSpecification",
    price,
    priceCurrency: "EUR",
    unitText: "per group (1–6 guests)",
    referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitText: "private group" },
  });
  const offers = active.length
    ? active.map((o) => ({
        "@type": "Offer",
        name: `${tour.title} — ${o.durationLabel}`,
        price: o.salePrice ?? o.price,
        priceCurrency: "EUR",
        availability: "https://schema.org/InStock",
        url,
        priceSpecification: groupSpec(o.salePrice ?? o.price),
      }))
    : [
        {
          "@type": "Offer",
          price: prices[0],
          priceCurrency: "EUR",
          availability: "https://schema.org/InStock",
          url,
          priceSpecification: groupSpec(prices[0]),
        },
      ];
  const stops = (tour.itinerary ?? []).filter((s) => s.title).slice(0, 12);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${url}#product`,
        name: tour.title,
        description: tour.description,
        image: tour.image,
        category: "Private tour",
        brand: { "@type": "Brand", name: `${BRAND_NAME}` },
        offers: {
          "@type": "AggregateOffer",
          lowPrice: Math.min(...prices),
          highPrice: Math.max(...prices),
          offerCount: offers.length,
          priceCurrency: "EUR",
          offers,
        },
      },
      {
        "@type": "TouristTrip",
        "@id": `${url}#trip`,
        name: tour.title,
        description: tour.description,
        image: tour.image,
        url,
        touristType: ["Couples", "Families", "Small groups", "Cruise passengers"],
        inLanguage: "en",
        provider: { "@id": `${SITE_URL}/#org` },
        ...(stops.length
          ? {
              itinerary: {
                "@type": "ItemList",
                numberOfItems: stops.length,
                itemListElement: stops.map((s, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  item: { "@type": "TouristAttraction", name: s.title, description: s.detail || undefined },
                })),
              },
            }
          : {}),
        offers: offers[0],
      },
    ],
  };
}

export const Route = createFileRoute("/tours/$slug")({
  loader: async ({ params, context }) => {
    const row = await getPublishedTourBySlug({
      data: { slug: params.slug, locale: context.locale.current },
    });
    return { tour: row ? mapTour(row as Parameters<typeof mapTour>[0]) : null };
  },
  head: ({ params, loaderData }) => {
    const tour = loaderData?.tour;
    const url = `${SITE_URL}/tours/${params.slug}`;
    const canonical = tour?.canonicalUrl || url;
    const title =
      tour?.seoTitle ||
      (tour ? `${tour.title} — Private Tour in Amsterdam | ${BRAND_NAME}` : `Private Tour — ${BRAND_NAME}`);
    const description =
      tour?.metaDescription ||
      tour?.description?.slice(0, 158) ||
      "Private day tours by car from Amsterdam, one price per group of up to 6.";
    const shareImage = tour?.ogImageUrl || tour?.image;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { property: "og:url", content: url },
        ...(shareImage
          ? [{ property: "og:image", content: shareImage }, { name: "twitter:image", content: shareImage }]
          : []),
        ...(tour?.noindex ? [{ name: "robots", content: "noindex, follow" }] : []),
      ],
      links: [{ rel: "canonical", href: canonical }],
      scripts: tour
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify(tourSchema(tour, url)),
            },
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
                  { "@type": "ListItem", position: 2, name: "Tours", item: `${SITE_URL}/tours` },
                  { "@type": "ListItem", position: 3, name: tour.title, item: url },
                ],
              }),
            },
          ]
        : [],
    };
  },
  component: TourPage,
});

function TourPage() {
  const { slug } = Route.useParams();
  const { data: tour, isLoading, isError, error } = useTour(slug);
  const { data: allTours = [] } = useTours();
  const { data: reviews = [] } = useTourReviews(slug);
  const { business } = useSiteBrand();
  const reviewStats = aggregateReviews(reviews);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [optionId, setOptionId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-paper text-ink">
        <Nav />
        <div className="container-x pt-[120px] pb-24">
          <div className="animate-pulse space-y-6">
            <div className="h-8 w-1/2 bg-cloud rounded" />
            <div className="h-[420px] bg-cloud rounded-2xl" />
            <div className="h-4 w-full bg-cloud rounded" />
            <div className="h-4 w-5/6 bg-cloud rounded" />
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <p className="text-ink">{(error as Error)?.message ?? "Failed to load tour."}</p>
      </div>
    );
  }

  if (!tour) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <div className="text-center">
          <p className="eyebrow text-gold mb-4">Not Found</p>
          <h1 className="font-display text-4xl font-bold mb-6 text-ink">This tour doesn't exist</h1>
          <Link to="/tours" className="text-gold font-semibold hover:text-ink transition">
            ← Back to all tours
          </Link>
        </div>
      </div>
    );
  }

  const related = allTours.filter((t) => t.slug !== tour.slug).slice(0, 3);
  const options = activeOptions(tour.options);
  const selectedOption = options.find((o) => o.id === optionId) ?? options[0] ?? null;
  // Option content when it exists, otherwise the main tour content.
  const highlights = resolveContent(selectedOption?.highlights, tour.highlights);
  const itinerary = resolveContent(selectedOption?.itinerary, tour.itinerary);
  const included = resolveContent(selectedOption?.included, tour.included);
  const notIncluded = resolveContent(selectedOption?.notIncluded, tour.notIncluded);
  const durationLabel = selectedOption?.durationLabel || tour.duration;
  const pricing = selectedOption
    ? {
        original: selectedOption.price,
        sale: selectedOption.salePrice,
        current: optionPrice(selectedOption),
        onSale: selectedOption.salePrice != null,
        discountPct: 0,
      }
    : tourPricing(tour);

  return (
    <div className="min-h-screen bg-paper text-ink overflow-x-clip pb-24 lg:pb-0">
      <a id="top" />
      <TourViewTracker tour={tour} value={pricing.current} />
      <Nav overlay />
      <PromoSlot placement="tour_page" tourSlug={tour.slug} />

      {/* Hero */}
      <section className="relative h-[62svh] min-h-[440px] md:h-[70vh] md:min-h-[480px] overflow-hidden bg-ink">
        <MediaImage
          src={tour.image}
          alt={tour.title}
          loading="eager"
          fetchPriority="high"
          wrapperClassName="absolute inset-0"
          className="absolute inset-0 w-full h-full object-cover animate-[scale-in_1.4s_var(--ease-out-expo)]"
          tone="dark"
        />
        <div
          className={`absolute inset-0 bg-gradient-to-t ${tour.image ? "from-ink/90 via-ink/30 to-ink/30" : "from-ink/80 via-ink/10 to-transparent"}`}
        />
        <div className="absolute inset-0 flex items-end pb-8 md:pb-20">
          <div className="container-x w-full text-white">
            <nav className="hidden md:flex items-center gap-2 text-[12px] text-white/70 mb-4 animate-[fade-up_0.7s_var(--ease-out-expo)_both]">
              <Link to="/" className="hover:text-gold">Home</Link>
              <span>/</span>
              <Link to="/tours" className="hover:text-gold">Tours</Link>
              <span>/</span>
              <span className="text-white">{tour.category}</span>
            </nav>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-3 py-1 text-[12px] font-medium text-white mb-4 animate-[fade-up_0.8s_var(--ease-out-expo)_both]">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" />
              {tour.category}
            </p>
            <h1 className="font-display font-bold text-[36px] leading-[1.05] md:text-6xl text-white max-w-3xl mb-4 md:mb-5 animate-[fade-up_1s_var(--ease-out-expo)_both]">
              {tour.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[14px] text-white/85 animate-[fade-up_1.1s_var(--ease-out-expo)_both]">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" strokeWidth={1.75} /> {durationLabel}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4" strokeWidth={1.75} /> Up to {GROUP_MAX_GUESTS} guests
              </span>
              {reviewStats.count > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <StarRating value={reviewStats.average} readOnly size={14} />
                  {reviewStats.average.toFixed(1)} ({reviewStats.count})
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Body */}
      <section className="container-x py-14 md:py-20 grid lg:grid-cols-3 gap-10 lg:gap-12">
        <div className="lg:col-span-2 space-y-14">
          <div>
            <p className="eyebrow text-gold mb-3">Overview</p>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-ink mb-4">About this experience</h2>
            <p className="text-body text-lg leading-relaxed">{tour.description}</p>
            {selectedOption?.shortDescription && (
              <p key={selectedOption.id} className="mt-4 text-body leading-relaxed animate-fade-in">
                <span className="font-medium text-ink">{selectedOption.durationLabel}:</span>{" "}
                {selectedOption.shortDescription}
              </p>
            )}
          </div>

          {options.length > 1 && (
            <div>
              <p className="eyebrow text-gold mb-3">Durations</p>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-ink mb-6">
                Choose your tour duration
              </h2>
              <DurationOptions options={options} selectedId={selectedOption?.id ?? null} onSelect={setOptionId} />
            </div>
          )}

          {highlights.length > 0 && (
            <div>
              <p className="eyebrow text-gold mb-3">Highlights</p>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-ink mb-6">What makes it special</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {highlights.map((h) => (
                  <div key={h} className="flex items-start gap-3 px-5 py-4 bg-cloud/60 rounded-xl border border-border">
                    <span className="shrink-0 w-6 h-6 rounded-full bg-gold/15 text-gold flex items-center justify-center text-[12px] font-bold">✓</span>
                    <span className="text-sm text-ink">{h}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {itinerary.length > 0 && (
            <div>
              <p className="eyebrow text-gold mb-3">Itinerary</p>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-ink mb-8">A day, hour by hour</h2>
              <ol className="border-l-2 border-gold/30 space-y-8 pl-8">
                {itinerary.map((step, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[41px] top-1 w-5 h-5 rounded-full bg-gold ring-4 ring-paper" />
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-gold mb-1">{step.time}</p>
                    <h3 className="font-display text-xl font-semibold text-ink mb-1">{step.title}</h3>
                    <p className="text-body leading-relaxed">{step.detail}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {(included.length > 0 || notIncluded.length > 0) && (
            <div className="grid sm:grid-cols-2 gap-8 p-7 bg-cloud/60 rounded-2xl border border-border">
              <div>
                <p className="eyebrow text-gold mb-4">What's Included</p>
                <ul className="space-y-3">
                  {included.map((i) => (
                    <li key={i} className="flex gap-3 text-sm text-ink">
                      <span className="text-gold font-bold">✓</span> {i}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="eyebrow text-ink/50 mb-4">Not Included</p>
                <ul className="space-y-3">
                  {notIncluded.map((i) => (
                    <li key={i} className="flex gap-3 text-sm text-body">
                      <span className="text-ink/30">✕</span> {i}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="p-7 bg-white border border-gold/25 rounded-2xl">
            <p className="eyebrow text-gold mb-3">Cancellation Policy</p>
            <h3 className="font-display text-xl font-semibold text-ink mb-3">Flexible, risk-free booking</h3>
            <ul className="space-y-2.5 text-sm text-body leading-relaxed">
              <li className="flex gap-3"><span className="text-gold font-bold">✓</span> <span><span className="text-ink font-medium">Free cancellation</span> up to 24 hours before your tour start time — full refund, no questions asked.</span></li>
              <li className="flex gap-3"><span className="text-ink/40">✕</span> <span>Cancellations made <span className="text-ink font-medium">less than 24 hours</span> before the tour are <span className="text-ink font-medium">non-refundable</span>.</span></li>
              <li className="flex gap-3"><span className="text-ink/40">✕</span> <span>If you reschedule and later cancel, refund eligibility is calculated from the <span className="text-ink font-medium">original booked date and time</span> — not the rescheduled one.</span></li>
              <li className="flex gap-3"><span className="text-gold font-bold">✓</span> <span>Rescheduling within the 24h window is possible subject to availability — just message us.</span></li>
            </ul>
          </div>

          <ReviewsSection tourId={tour.id ?? null} tourSlug={tour.slug} tourTitle={tour.title} />

        </div>

        {/* Sticky booking panel (desktop) */}
        <aside className="hidden lg:block lg:sticky lg:top-28 h-fit">
          <TourBookingPanel tour={tour} selectedOption={selectedOption} onSelectOption={setOptionId} />
          {business.whatsappPhone ? (
          <a
            href={`https://wa.me/${business.whatsappPhone.replace(/[^\d]/g, "")}`}
            onClick={() => trackWhatsappClick("tour_detail_concierge")}
            className="mt-3 w-full block text-center border border-border text-ink py-3.5 rounded-full text-[12px] font-semibold uppercase tracking-widest hover:border-gold hover:text-gold transition"
          >
            WhatsApp Concierge
          </a>
          ) : null}
        </aside>
      </section>

      {/* Related */}
      {related.length > 0 && (
        <section className="bg-cloud/60 py-20 md:py-24">
          <div className="container-x">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 mb-10">
              <div>
                <p className="eyebrow text-gold mb-2">More to explore</p>
                <h2 className="font-display text-3xl md:text-4xl font-bold text-ink">You may also love</h2>
              </div>
              <Link to="/tours" className="text-[12px] font-semibold uppercase tracking-widest text-gold hover:text-ink transition">
                All tours ›
              </Link>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {related.map((t) => (
                <TourCard key={t.slug} tour={t} />
              ))}
            </div>
          </div>
        </section>
      )}

      <Footer />
      <WhatsappFab />

      {/* Mobile sticky book bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-border shadow-[0_-8px_20px_rgba(10,10,10,0.08)] px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <div className="flex items-baseline gap-2">
            <p className="font-display font-bold text-[24px] text-ink leading-none">€{pricing.current}</p>
            {pricing.onSale && (
              <p className="text-sm text-body/60 line-through leading-none">€{pricing.original}</p>
            )}
          </div>
          <p className="text-[10px] text-body mt-1 leading-none">
            {priceUnitShort(tour.perPersonPricing)} <LocalPrice eur={Number(pricing.current)} className="text-body/70" />
          </p>
        </div>
        <button
          onClick={() => { trackBookingCtaClick("tour_detail_mobile_bar", tour); setSheetOpen(true); }}
          className="flex-1 max-w-[220px] h-[52px] bg-gold text-white rounded-full text-[15px] font-semibold hover:bg-ink transition shadow-[0_10px_24px_-10px_rgba(215,25,32,0.8)]"
        >
          Check availability
        </button>
      </div>

      {/* Mobile booking sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="bg-white text-ink p-0 max-h-[92vh] overflow-y-auto rounded-t-2xl border-border">
          <SheetHeader className="px-5 pt-5 pb-2 text-left">
            <SheetTitle className="font-display text-xl text-ink">{tour.title}</SheetTitle>
          </SheetHeader>
          <div className="px-5 pb-8">
            <TourBookingPanel tour={tour} compact selectedOption={selectedOption} onSelectOption={setOptionId} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
