import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { WhatsappFab, WhatsappInline } from "@/components/site/Whatsapp";
import { BookingModal } from "@/components/site/BookingModal";
import { TestimonialsSection } from "@/components/site/TestimonialsSection";
import { TrustStrip } from "@/components/site/TrustStrip";
import { StickyBookBar } from "@/components/site/StickyBookBar";
import { PromoSlot } from "@/components/promo/PromoSlot";
import { mapPost, tourPricing, toursQueryOptions, type BlogPost, type Tour } from "@/lib/cms";
import { MediaImage } from "@/components/site/MediaImage";
import { HeroSlideshow, useSlideRotation } from "@/components/site/HeroSlideshow";
import { trackBookingCtaClick } from "@/lib/analytics";
import { subscribeToNewsletter } from "@/lib/subscribers.functions";
import { useSiteBrand, mapSiteBrand, SITE_BRAND_KEY, SiteBrandProvider } from "@/lib/brand";
import { useReviewSummary } from "@/lib/reviews";
import { StarRating } from "@/components/site/StarRating";
import { priceUnitShort } from "@/lib/pricing";
import { ArrowRight, Calendar, Check, Clock, MapPin, Users } from "lucide-react";
import { Artwork } from "@/components/site/Artwork";
import { getPublicSiteSettings, getPublishedBlogPosts } from "@/lib/cms.functions";
import { SITE_URL, BRAND_NAME, GROUP_MAX_GUESTS } from "@/config/site";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    const [brand, tours, blogPosts] = await Promise.all([
      context.queryClient.ensureQueryData({
        queryKey: SITE_BRAND_KEY,
        staleTime: 5 * 60_000,
        queryFn: async () => mapSiteBrand(await getPublicSiteSettings()),
      }),
      context.queryClient.ensureQueryData(toursQueryOptions(context.locale.current)),
      (async (): Promise<BlogPost[]> =>
        ((await getPublishedBlogPosts({ data: { locale: context.locale.current } })) ?? []).map(
          (r) => mapPost(r as never),
        ))(),
    ]);
    // "From" price on the homepage is for day tours only, so the airport
    // transfer doesn't make every tour look cheaper than it is.
    const prices = tours
      .filter((t) => !isTransfer(t))
      .map((t) => tourPricing(t).current)
      .filter((n) => n > 0);
    const fromPrice = prices.length ? Math.min(...prices) : null;
    return { brand, fromPrice, tours, blogPosts };
  },
  head: ({ loaderData }) => {
    const from = loaderData?.fromPrice ?? null;
    const title = `Private Day Tours from Amsterdam by Car${from ? ` — from €${from} per group` : ""} | ${BRAND_NAME}`;
    const description = `Private day tours from Amsterdam with your own local driver: Zaanse Schans windmills, Volendam, Keukenhof, Giethoorn and more. One price for your group of up to ${GROUP_MAX_GUESTS}${
      from ? `, from €${from}` : ""
    }. Hotel pickup included, free cancellation up to 24h.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { property: "og:url", content: `${SITE_URL}/` },
      ],
      links: (() => {
        const heroImage =
          loaderData?.brand?.heroSlides?.[0]?.image_url ?? loaderData?.brand?.heroImageUrl ?? null;
        return [
          { rel: "canonical", href: `${SITE_URL}/` },
          ...(heroImage
            ? [{ rel: "preload", as: "image", href: heroImage, fetchPriority: "high" as const }]
            : []),
        ];
      })(),
    };
  },
  component: Index,
});

function isTransfer(t: Tour) {
  return /airport|transfer/i.test(`${t.categorySlug} ${t.slug}`);
}

function Index() {
  const [bookingTour, setBookingTour] = useState<Tour | null>(null);
  const { brand } = Route.useLoaderData();
  return (
    <SiteBrandProvider brand={brand}>
      <div className="min-h-screen bg-paper text-ink overflow-x-clip">
        <Nav overlay />
        <Hero />
        <PromoSlot placement="home_hero" />
        <TrustStrip />
        <Tours onBook={setBookingTour} />
        <PromoSlot placement="home_tours" />
        <GroupPrice />
        <Destinations />
        <HowItWorks />
        <TestimonialsSection />
        <Journal />
        <Footer />
        <WhatsappFab />
        <StickyBookBar />
        <BookingModal
          tour={bookingTour}
          open={!!bookingTour}
          onOpenChange={(v) => !v && setBookingTour(null)}
        />
      </div>
    </SiteBrandProvider>
  );
}

/* ============================== HERO ============================== */

function Hero() {
  const { heroImageUrl, heroSlides, isPlaceholderData, isPending } = useSiteBrand();
  const settingsReady = !isPending && !isPlaceholderData;
  const slides = heroSlides.length
    ? heroSlides.map((slide) => ({ ...slide, image_url: slide.image_url ?? heroImageUrl }))
    : [{ label: "Amsterdam", image_url: heroImageUrl }];
  const usableSlides = slides.filter((s) => !!s.image_url);
  const [activeSlide] = useSlideRotation(usableSlides.length);
  const { fromPrice } = Route.useLoaderData();
  const { data: reviewSummary } = useReviewSummary();

  const facts = [
    { k: "From", v: fromPrice ? `€${fromPrice} / group` : "Group price" },
    { k: "Group size", v: `1–${GROUP_MAX_GUESTS} guests` },
    { k: "Pickup", v: "Hotel included" },
    { k: "Cancellation", v: "Free up to 24h" },
  ];

  // No hero photo uploaded yet: a light hero with the drawn panorama.
  if (settingsReady && usableSlides.length === 0) {
    return (
      <section className="relative overflow-hidden bg-white pt-[120px] md:pt-[132px]">
        <div className="container-x grid lg:grid-cols-[1fr_1.12fr] gap-10 lg:gap-14 items-center pb-14 md:pb-20">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-2 text-[13px] font-semibold text-ink animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:80ms]">
              <span className="h-2 w-2 rounded-full bg-gold" />
              Private day tours from Amsterdam
            </p>
            <h1 className="mt-5 font-display text-ink font-semibold leading-[1.02] tracking-[-0.025em] text-[42px] sm:text-[56px] lg:text-[64px] animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:180ms]">
              See the Netherlands with your own <span className="text-gold">driver.</span>
            </h1>
            <p className="mt-6 text-body text-[17px] md:text-[18px] leading-relaxed animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:300ms]">
              Windmills, fishing villages, tulip fields and old Dutch towns. We pick you up at your
              hotel and drive at your pace. One price for your group of up to {GROUP_MAX_GUESTS}.
            </p>
            <div className="mt-9 flex flex-col sm:flex-row gap-3 animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:420ms]">
              <Link
                to="/tours"
                onClick={() => trackBookingCtaClick("home_hero")}
                className="group inline-flex items-center justify-center gap-2 h-[52px] px-7 rounded-md bg-ink text-white text-[15px] font-semibold hover:bg-gold transition-colors"
              >
                View day tours
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
              <WhatsappInline
                location="home_hero"
                message={`Hi ${BRAND_NAME}! I'd like to ask about a private day tour.`}
                className="inline-flex items-center justify-center gap-2 h-[52px] px-7 rounded-md border border-ink/15 text-ink text-[15px] font-semibold hover:border-ink transition-colors"
              >
                Ask on WhatsApp
              </WhatsappInline>
            </div>
            <dl className="mt-11 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-5 border-t border-ink/10 pt-6 animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:540ms]">
              {facts.map((f) => (
                <div key={f.k}>
                  <dt className="text-[12px] text-body">{f.k}</dt>
                  <dd className="mt-1 text-[15px] text-ink font-semibold">{f.v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative animate-[hero-art_1.4s_var(--ease-out-expo)_both] [animation-delay:150ms]">
            <div className="relative aspect-[4/3.4] lg:aspect-[1200/1000] overflow-hidden rounded-2xl bg-cloud">
              <Artwork scene="hero" label="A red car driving along a dike past canal houses and windmills" className="absolute inset-0 h-full w-full" />
            </div>
            <div className="absolute -bottom-5 left-5 md:left-8 rounded-lg bg-white px-5 py-4 shadow-[0_18px_40px_-18px_rgba(10,10,10,0.35)] border border-ink/5">
              <p className="text-[12px] text-body">Your car, your driver</p>
              <p className="mt-0.5 font-display text-[17px] font-semibold text-ink">
                Up to {GROUP_MAX_GUESTS} guests · one price
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative min-h-[600px] md:h-[720px] overflow-hidden bg-ink">
      {settingsReady && <HeroSlideshow slides={usableSlides} activeIndex={activeSlide} />}
      <div className="absolute inset-0 bg-gradient-to-r from-ink/80 via-ink/45 to-ink/10" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink/60 to-transparent" />

      <div className="relative h-full container-x flex flex-col justify-end pt-[130px] pb-14 md:pb-20">
        <div className="max-w-2xl">
          <p className="text-white/75 text-[13px] font-medium tracking-wide mb-4 animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:100ms]">
            Private day tours · from Amsterdam
          </p>
          <h1 className="font-display text-white font-semibold leading-[1.05] tracking-tight text-[40px] sm:text-[52px] md:text-[64px] animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:200ms]">
            See the Netherlands with your own driver.
          </h1>
          <p className="mt-5 text-white/85 text-[16px] md:text-[18px] leading-relaxed max-w-xl animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:320ms]">
            Windmills, fishing villages, tulip fields and old Dutch towns. We pick you up at your
            hotel and drive at your pace. One price for your group of up to {GROUP_MAX_GUESTS}.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:440ms]">
            <Link
              to="/tours"
              onClick={() => trackBookingCtaClick("home_hero")}
              className="inline-flex items-center justify-center h-12 px-7 rounded-md bg-white text-ink text-[14px] font-semibold hover:bg-gold hover:text-white transition-colors"
            >
              View day tours
            </Link>
            <WhatsappInline
              location="home_hero"
              message={`Hi ${BRAND_NAME}! I'd like to ask about a private day tour.`}
              className="inline-flex items-center justify-center gap-2 h-12 px-7 rounded-md border border-white/40 text-white text-[14px] font-semibold hover:bg-white/10 transition-colors"
            >
              Ask a question on WhatsApp
            </WhatsappInline>
          </div>

          <dl className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4 max-w-2xl border-t border-white/20 pt-6 animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:560ms]">
            {facts.map((f) => (
              <div key={f.k}>
                <dt className="text-[11px] uppercase tracking-wider text-white/55">{f.k}</dt>
                <dd className="mt-1 text-[15px] text-white font-medium">{f.v}</dd>
              </div>
            ))}
          </dl>

          {reviewSummary && reviewSummary.count > 0 && (
            <Link
              to="/reviews"
              className="mt-6 inline-flex items-center gap-2.5 text-white/85 hover:text-white"
            >
              <StarRating value={reviewSummary.average} readOnly size={14} />
              <span className="text-[13px]">
                {reviewSummary.average.toFixed(1)} from {reviewSummary.count} review
                {reviewSummary.count === 1 ? "" : "s"}
              </span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

/* ============================== TOURS ============================== */

function SectionHead({
  title,
  intro,
  link,
}: {
  title: string;
  intro?: string;
  link?: { to: "/tours" | "/journal" | "/destinations"; label: string };
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
      <div className="max-w-2xl">
        <h2 className="font-display text-[28px] md:text-[36px] font-semibold text-ink leading-tight tracking-tight">
          {title}
        </h2>
        {intro && <p className="mt-3 text-body text-[15px] leading-relaxed">{intro}</p>}
      </div>
      {link && (
        <Link
          to={link.to}
          className="text-[14px] font-semibold text-ink underline underline-offset-4 decoration-ink/25 hover:decoration-ink"
        >
          {link.label}
        </Link>
      )}
    </div>
  );
}

function Tours({ onBook }: { onBook: (t: Tour) => void }) {
  const { tours } = Route.useLoaderData();
  const { offerBar } = useSiteBrand();
  const dayTours = tours.filter((t) => !isTransfer(t));

  return (
    <section className="container-x py-16 md:py-24">
      <SectionHead
        title="Day tours"
        intro={`Every tour is private: just your group, your driver and a comfortable car. Prices are for the whole group of up to ${GROUP_MAX_GUESTS}, not per person.`}
        link={{ to: "/tours", label: "All tours" }}
      />

      {offerBar.enabled && offerBar.code && (
        <p className="mb-8 text-[14px] text-body">
          Booking direct? Use code{" "}
          <span className="font-mono font-semibold text-ink">{offerBar.code}</span> at checkout.
        </p>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
        {dayTours.slice(0, 6).map((t) => (
          <TourCardHome key={t.slug} tour={t} onBook={() => onBook(t)} />
        ))}
      </div>
    </section>
  );
}

function TourCardHome({ tour, onBook }: { tour: Tour; onBook: () => void }) {
  const pricing = tourPricing(tour);
  return (
    <article className="group flex flex-col">
      <Link
        to="/tours/$slug"
        params={{ slug: tour.slug }}
        className="relative block aspect-[4/3] overflow-hidden rounded-lg bg-cloud"
      >
        <MediaImage
          src={tour.image}
          alt={tour.title}
          wrapperClassName="w-full h-full"
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
        />
        {pricing.onSale && (
          <span className="absolute top-3 left-3 rounded bg-white px-2 py-1 text-[12px] font-semibold text-ink">
            −{pricing.discountPct}%
          </span>
        )}
      </Link>
      <div className="pt-4 flex flex-col flex-1">
        <div className="flex items-center gap-4 text-[13px] text-body">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" strokeWidth={1.75} /> {tour.duration}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" strokeWidth={1.75} /> Up to {GROUP_MAX_GUESTS}
          </span>
        </div>
        <h3 className="mt-2 font-display text-[19px] font-semibold text-ink leading-snug">
          <Link
            to="/tours/$slug"
            params={{ slug: tour.slug }}
            className="hover:underline underline-offset-4"
          >
            {tour.title}
          </Link>
        </h3>
        {tour.tagline && (
          <p className="mt-2 text-[14px] text-body leading-relaxed line-clamp-2">{tour.tagline}</p>
        )}
        <div className="mt-auto pt-5 flex items-end justify-between gap-4">
          <div>
            <span className="font-display text-[22px] font-semibold text-ink">
              €{pricing.current}
            </span>
            {pricing.onSale && (
              <span className="ml-2 text-[14px] text-body/60 line-through">
                €{pricing.original}
              </span>
            )}
            <span className="block text-[12px] text-body">{priceUnitShort()}</span>
          </div>
          <button
            type="button"
            onClick={onBook}
            className="h-10 px-5 rounded-md bg-ink text-white text-[13px] font-semibold hover:bg-gold transition-colors"
          >
            Check dates
          </button>
        </div>
      </div>
    </article>
  );
}

/* ============================== GROUP PRICE ============================== */

function GroupPrice() {
  const { fromPrice } = Route.useLoaderData();
  const example = fromPrice ?? 240;
  const rows = [1, 2, 4, GROUP_MAX_GUESTS];
  return (
    <section className="bg-ink text-white">
      <div className="container-x py-16 md:py-20 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <h2 className="font-display text-[28px] md:text-[36px] font-semibold leading-tight tracking-tight text-white">
            One price for the whole car.
          </h2>
          <p className="mt-4 text-white/75 text-[16px] leading-relaxed max-w-lg">
            You pay for the tour, not per seat. Whether you are two or {GROUP_MAX_GUESTS}, the price
            stays the same, so families and friends travelling together pay less each. Fuel, parking
            and hotel pickup are included.
          </p>
          <ul className="mt-6 space-y-2 text-[15px] text-white/85">
            {[
              "Private car for up to 4, private van for 5 to 6",
              "Child seats on request",
              "Book with a deposit, pay the rest later",
            ].map((x) => (
              <li key={x} className="flex gap-3">
                <Check className="h-5 w-5 shrink-0 text-gold" strokeWidth={2} />
                {x}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-white/15">
          <div className="px-6 py-4 border-b border-white/15 text-[13px] text-white/60">
            Example: a €{example} tour
          </div>
          <table className="w-full text-[15px]">
            <tbody>
              {rows.map((n) => (
                <tr key={n} className="border-b border-white/10 last:border-0">
                  <td className="px-6 py-4">
                    {n} {n === 1 ? "guest" : "guests"}
                  </td>
                  <td className="px-6 py-4 text-white/70">€{example} total</td>
                  <td className="px-6 py-4 text-right font-semibold">
                    €{Math.round(example / n)} each
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* ============================== DESTINATIONS ============================== */

function Destinations() {
  const { tours } = Route.useLoaderData();
  // Images come from the live tour catalogue, so they always match what
  // the admin uploaded.
  const find = (needle: string) =>
    tours.find((t) => `${t.slug} ${t.categorySlug} ${t.title}`.toLowerCase().includes(needle));
  const places = [
    { name: "Zaanse Schans", note: "Working windmills · 20 min", key: "zaanse" },
    { name: "Volendam & Marken", note: "Fishing villages · 30 min", key: "volendam" },
    { name: "Keukenhof", note: "Tulip gardens · 40 min · spring", key: "keukenhof" },
    { name: "Giethoorn", note: "Village of canals · 1 h 40", key: "giethoorn" },
    { name: "Delft & The Hague", note: "Old town and the coast · 1 h", key: "delft" },
    { name: "Kinderdijk", note: "UNESCO windmills · 1 h 15", key: "kinderdijk" },
  ];
  return (
    <section className="container-x py-16 md:py-24">
      <SectionHead
        title="Where we go"
        intro="All within an easy drive of Amsterdam. Combine two places in one day, or ask us for a route of your own."
        link={{ to: "/destinations", label: "All destinations" }}
      />
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-8 md:gap-x-6 md:gap-y-10">
        {places.map((p) => {
          const tour = find(p.key);
          const inner = (
            <>
              <span className="relative block aspect-[4/3] overflow-hidden rounded-lg bg-cloud">
                <MediaImage
                  src={tour?.image ?? null}
                  alt={p.name}
                  wrapperClassName="w-full h-full"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
              </span>
              <span className="mt-3 flex items-baseline justify-between gap-3">
                <span className="font-display text-[16px] md:text-[19px] font-semibold text-ink group-hover:text-gold transition-colors">
                  {p.name}
                </span>
                <ArrowRight className="hidden sm:block h-4 w-4 shrink-0 text-ink/40 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-gold" />
              </span>
              <span className="mt-0.5 block text-[13px] text-body">{p.note}</span>
            </>
          );
          const cls = "group block";
          return tour ? (
            <Link key={p.key} to="/tours/$slug" params={{ slug: tour.slug }} className={cls}>
              {inner}
            </Link>
          ) : (
            <Link key={p.key} to="/tours" className={cls}>
              {inner}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/* ============================== HOW IT WORKS ============================== */

function HowItWorks() {
  const steps = [
    {
      icon: Calendar,
      t: "Choose a tour and date",
      d: "See live availability and the full price for your group before you pay anything.",
    },
    {
      icon: Check,
      t: "Book with a deposit",
      d: "Instant confirmation by email. Change or cancel for free up to 24 hours before.",
    },
    {
      icon: MapPin,
      t: "We pick you up",
      d: "Your driver meets you at your hotel, Amsterdam Centraal or the cruise terminal.",
    },
  ];
  const facts = [
    { k: "Group size", v: `Private only, 1 to ${GROUP_MAX_GUESTS} guests` },
    { k: "Languages", v: "English, Dutch" },
    { k: "Pickup", v: "Hotels in Amsterdam, cruise terminal" },
    { k: "Included", v: "Driver, fuel and parking" },
    { k: "Cancellation", v: "Free up to 24 hours before" },
  ];
  return (
    <section className="bg-white border-y border-ink/10">
      <div className="container-x py-16 md:py-24 grid lg:grid-cols-[1.1fr_1fr] gap-14">
        <div>
          <h2 className="font-display text-[28px] md:text-[36px] font-semibold text-ink leading-tight tracking-tight">
            How it works
          </h2>
          <ol className="mt-10 space-y-8">
            {steps.map((s) => (
              <li key={s.t} className="flex gap-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink/15 text-ink">
                  <s.icon className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <h3 className="font-display text-[17px] font-semibold text-ink">{s.t}</h3>
                  <p className="mt-1 text-[15px] text-body leading-relaxed">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/tours"
              onClick={() => trackBookingCtaClick("home_about")}
              className="inline-flex items-center h-12 px-7 rounded-md bg-ink text-white text-[14px] font-semibold hover:bg-gold transition-colors"
            >
              Book a day tour
            </Link>
            <Link
              to="/about"
              className="inline-flex items-center h-12 px-7 rounded-md border border-ink/15 text-ink text-[14px] font-semibold hover:border-ink/40 transition-colors"
            >
              About us
            </Link>
          </div>
        </div>

        <div>
          <h3 className="font-display text-[17px] font-semibold text-ink">Good to know</h3>
          <dl className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
            {facts.map((f) => (
              <div key={f.k} className="grid grid-cols-[120px_1fr] gap-6 py-4">
                <dt className="text-[14px] text-body">{f.k}</dt>
                <dd className="text-[14px] text-ink">{f.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

/* ============================== JOURNAL ============================== */

function Journal() {
  const { blogPosts } = Route.useLoaderData();
  const posts = blogPosts.slice(0, 2);
  if (posts.length === 0) return <ClosingCta />;
  return (
    <section className="container-x py-16 md:py-24">
      <SectionHead
        title="Plan your trip"
        intro="Practical tips for day trips from Amsterdam."
        link={posts.length ? { to: "/journal", label: "All articles" } : undefined}
      />
      <div className="grid md:grid-cols-3 gap-6">
        {posts.map((t) => (
          <article key={t.slug} className="group">
            <Link
              to="/journal/$slug"
              params={{ slug: t.slug }}
              className="block aspect-[16/10] overflow-hidden rounded-lg bg-cloud"
            >
              <MediaImage
                src={t.image}
                alt={t.title}
                wrapperClassName="w-full h-full"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
            </Link>
            <p className="mt-4 text-[13px] text-body">{t.date}</p>
            <h3 className="mt-1 font-display text-[18px] font-semibold text-ink leading-snug">
              <Link
                to="/journal/$slug"
                params={{ slug: t.slug }}
                className="hover:underline underline-offset-4"
              >
                {t.title}
              </Link>
            </h3>
            <p className="mt-2 text-[14px] text-body leading-relaxed line-clamp-2">{t.excerpt}</p>
          </article>
        ))}
        <div className={posts.length ? "" : "md:col-span-3 max-w-xl"}>
          <SignupCard />
        </div>
      </div>
    </section>
  );
}

function ClosingCta() {
  return (
    <section className="container-x py-16 md:py-24">
      <div className="relative overflow-hidden rounded-2xl bg-ink text-white grid lg:grid-cols-[1.05fr_1fr]">
        <div className="relative z-10 p-8 sm:p-12 lg:p-16">
          <h2 className="font-display text-[30px] md:text-[42px] font-semibold leading-[1.08] tracking-tight text-white">
            Your day, your route.
          </h2>
          <p className="mt-4 max-w-md text-white/70 text-[16px] leading-relaxed">
            Tell us what you would like to see and how much time you have. We reply within a few
            hours with a route and one price for your group.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Link
              to="/tours"
              onClick={() => trackBookingCtaClick("home_closing")}
              className="inline-flex items-center justify-center h-12 px-7 rounded-md bg-gold text-white text-[15px] font-semibold hover:bg-white hover:text-ink transition-colors"
            >
              Book a day tour
            </Link>
            <Link
              to="/tours/custom"
              className="inline-flex items-center justify-center h-12 px-7 rounded-md border border-white/25 text-white text-[15px] font-semibold hover:border-white transition-colors"
            >
              Build your own tour
            </Link>
          </div>
        </div>
        <div className="relative min-h-[240px] lg:min-h-0" data-no-reveal>
          <Artwork scene="kinderdijk" className="absolute inset-0 h-full w-full" />
        </div>
      </div>
    </section>
  );
}

function SignupCard() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const subscribe = useServerFn(subscribeToNewsletter);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await subscribe({ data: { email: email.trim() } });
      toast.success(res.message);
      setDone(true);
    } catch (err) {
      toast.error((err as Error).message || "Could not subscribe.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="h-full rounded-lg bg-cloud/70 p-8">
      <h3 className="font-display text-[20px] font-semibold text-ink leading-tight">
        Tulip season and last-minute dates
      </h3>
      <p className="mt-2 text-body text-[14px] mb-6">
        A few emails a year, when Keukenhof opens or a date frees up.
      </p>
      {done ? (
        <div className="rounded-md bg-white border border-ink/10 p-4 text-sm text-ink">
          Thanks — we'll be in touch at <span className="font-semibold">{email}</span>.
        </div>
      ) : (
        <form className="space-y-3 relative" onSubmit={handleSubmit}>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="E-mail address"
            className="w-full h-[46px] px-4 rounded-md bg-white text-ink placeholder:text-ink/40 outline-none text-sm border border-ink/15 focus:border-ink transition"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-[46px] rounded-md bg-ink text-white text-[14px] font-semibold hover:bg-gold transition disabled:opacity-50"
          >
            {submitting ? "..." : "Subscribe"}
          </button>
        </form>
      )}
    </div>
  );
}
