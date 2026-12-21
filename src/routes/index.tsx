import { MeetYourDriver } from "@/components/site/MeetYourDriver";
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
import { ArrowRight, Calendar, Check, Clock, MapPin } from "lucide-react";
import { Artwork } from "@/components/site/Artwork";
import { getPublicSiteSettings, getPublishedBlogPosts } from "@/lib/cms.functions";
import { SITE_URL, BRAND_NAME, GROUP_MAX_GUESTS } from "@/config/site";
import { photoSrcSet } from "@/lib/photo-srcset";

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
            ? [
                {
                  rel: "preload",
                  as: "image",
                  href: heroImage,
                  ...(photoSrcSet(heroImage)
                    ? { imageSrcSet: photoSrcSet(heroImage), imageSizes: "100vw" }
                    : {}),
                  fetchPriority: "high" as const,
                },
              ]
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
        <HowItWorks />
        <MeetYourDriver />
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
            <p className="mt-5 text-body text-[17px] md:text-[18px] leading-relaxed animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:300ms]">
              Windmills, villages and tulip fields. Hotel pickup included.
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

          </div>
          <div className="relative animate-[hero-art_1.4s_var(--ease-out-expo)_both] [animation-delay:150ms]">
            <div className="relative aspect-[4/3.4] lg:aspect-[1200/1000] overflow-hidden rounded-2xl bg-cloud">
              <Artwork scene="hero" label="A red car driving along a dike past canal houses and windmills" className="absolute inset-0 h-full w-full" />
            </div>
            <div className="absolute -bottom-5 left-5 md:left-8 rounded-lg bg-white px-5 py-4 shadow-[0_18px_40px_-18px_rgba(10,10,10,0.35)] border border-ink/5">
              <p className="text-[12px] text-body">Private car, up to {GROUP_MAX_GUESTS} guests</p>
              <p className="mt-0.5 font-display text-[17px] font-semibold text-ink">
                {fromPrice ? `From €${fromPrice} per group` : "One price per group"}
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative flex flex-col min-h-[88svh] md:min-h-[620px] md:h-[88svh] md:max-h-[860px] overflow-hidden bg-ink">
      {settingsReady && <HeroSlideshow slides={usableSlides} activeIndex={activeSlide} />}
      {/* Mobile: dark from the bottom, where the text sits. Desktop: dark from the left. */}
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/45 to-ink/5 md:bg-gradient-to-r md:from-ink/75 md:via-ink/35 md:to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-40 hidden md:block bg-gradient-to-t from-ink/60 to-transparent" />

      <div className="relative flex-1 w-full container-x flex flex-col justify-end pt-[110px] pb-8 md:pb-20">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-1.5 text-white text-[12px] md:text-[13px] font-medium mb-5 animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:100ms]">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" />
            Private day tours from Amsterdam
          </p>
          <h1 className="font-display text-white font-semibold leading-[1.04] tracking-[-0.02em] text-[38px] sm:text-[52px] md:text-[64px] animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:200ms]">
            See the Netherlands with your own driver.
          </h1>
          <p className="mt-4 md:mt-5 text-white/80 text-[16px] md:text-[18px] leading-relaxed max-w-xl animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:320ms]">
            Windmills, villages and tulip fields. Hotel pickup included.
          </p>

          <div className="mt-7 md:mt-8 flex gap-3 animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:440ms]">
            <Link
              to="/tours"
              onClick={() => trackBookingCtaClick("home_hero")}
              className="group flex-1 sm:flex-none inline-flex items-center justify-center gap-2 h-[54px] px-7 rounded-full bg-gold text-white text-[15px] font-semibold shadow-[0_12px_30px_-12px_rgba(215,25,32,0.8)] hover:bg-white hover:text-ink transition-colors"
            >
              View day tours
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <WhatsappInline
              location="home_hero"
              message={`Hi ${BRAND_NAME}! I'd like to ask about a private day tour.`}
              className="inline-flex shrink-0 items-center justify-center gap-2 h-[54px] w-[54px] sm:w-auto sm:px-7 rounded-full bg-white/10 backdrop-blur-md border border-white/25 text-white text-[15px] font-semibold hover:bg-white/20 transition-colors [&>svg]:h-5 [&>svg]:w-5"
            >
              <span className="hidden sm:inline">Ask on WhatsApp</span>
            </WhatsappInline>
          </div>

          <div className="mt-6 md:mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] md:text-[14px] text-white/75 animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:560ms]">
            <span className="font-semibold text-white">{fromPrice ? `From €${fromPrice} per group` : "One price per group"}</span>
            <span className="h-1 w-1 rounded-full bg-white/40" />
            <span>Up to {GROUP_MAX_GUESTS} guests</span>
          </div>

          {reviewSummary && reviewSummary.count > 0 && (
            <Link
              to="/reviews"
              className="mt-5 inline-flex items-center gap-2.5 text-white/85 hover:text-white"
            >
              <StarRating value={reviewSummary.average} readOnly size={14} />
              <span className="text-[13px]">
                {reviewSummary.average.toFixed(1)} from {reviewSummary.count} review
                {reviewSummary.count === 1 ? "" : "s"}
              </span>
            </Link>
          )}
        </div>

        {usableSlides.length > 1 && (
          <div className="mt-8 md:mt-10 flex items-center gap-3" aria-hidden="true">
            <div className="flex gap-1.5">
              {usableSlides.map((s, i) => (
                <span key={i} className="relative h-[3px] w-8 md:w-10 overflow-hidden rounded-full bg-white/25">
                  <span
                    key={`${i}-${activeSlide}`}
                    className={`absolute inset-y-0 left-0 bg-white ${
                      i === activeSlide ? "animate-[hero-progress_5.5s_linear_both]" : i < activeSlide ? "w-full" : "w-0"
                    }`}
                  />
                </span>
              ))}
            </div>
            <span className="text-[12px] text-white/70">{usableSlides[activeSlide]?.label}</span>
          </div>
        )}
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
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6 md:mb-10">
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
    <section className="container-x py-12 md:py-24">
      <SectionHead title="Day tours" link={{ to: "/tours", label: "All tours" }} />

      {offerBar.enabled && offerBar.code && (
        <p className="mb-8 text-[14px] text-body">
          Booking direct? Use code{" "}
          <span className="font-mono font-semibold text-ink">{offerBar.code}</span> at checkout.
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 sm:gap-x-6 sm:gap-y-12">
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
    <article className="group min-w-0 flex flex-row sm:flex-col gap-3.5 sm:gap-0 rounded-xl sm:rounded-none border border-ink/10 sm:border-0 p-2.5 sm:p-0">
      <Link
        to="/tours/$slug"
        params={{ slug: tour.slug }}
        className="relative block w-[38%] shrink-0 aspect-square sm:w-auto sm:aspect-[4/3] overflow-hidden rounded-lg bg-cloud"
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
      <div className="min-w-0 py-1 sm:pt-4 sm:py-0 flex flex-col flex-1">
        <span className="inline-flex items-center gap-1.5 text-[12px] sm:text-[13px] text-body">
          <Clock className="h-3.5 w-3.5" strokeWidth={1.75} /> {tour.duration}
        </span>
        <h3 className="mt-1 sm:mt-2 font-display text-[16px] sm:text-[19px] font-semibold text-ink leading-snug">
          <Link
            to="/tours/$slug"
            params={{ slug: tour.slug }}
            className="hover:underline underline-offset-4"
          >
            {tour.title}
          </Link>
        </h3>
        <div className="mt-auto pt-2 sm:pt-4 flex items-end justify-between gap-2 sm:gap-4">
          <div>
            <span className="font-display text-[19px] sm:text-[22px] font-semibold text-ink">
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
            className="h-9 sm:h-10 px-4 sm:px-5 shrink-0 rounded-full sm:rounded-md bg-ink text-white text-[13px] font-semibold hover:bg-gold transition-colors"
          >
            Book
          </button>
        </div>
      </div>
    </article>
  );
}

/* ============================== GROUP PRICE ============================== */

function GroupPrice() {
  const { fromPrice } = Route.useLoaderData();
  const vehicles = [
    { size: "1–4 guests", car: "Private car" },
    { size: `5–${GROUP_MAX_GUESTS} guests`, car: "Private van" },
  ];
  return (
    <section className="bg-ink text-white">
      <div className="container-x py-14 md:py-20 grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
        <div>
          <h2 className="font-display text-[28px] md:text-[36px] font-semibold leading-tight tracking-tight text-white">
            One price for your private group.
          </h2>
          <p className="mt-4 text-white/70 text-[16px] leading-relaxed max-w-md">
            Not per person. The tour price covers your whole group of 1 to {GROUP_MAX_GUESTS}, with
            fuel, parking and hotel pickup included. No other travellers join.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-white/15">
          {vehicles.map((v) => (
            <div key={v.size} className="bg-ink px-4 py-5 sm:px-6 sm:py-6">
              <p className="text-[13px] text-white/60">{v.car}</p>
              <p className="mt-1 text-[17px] font-semibold text-white">{v.size}</p>
              <p className="mt-3 sm:mt-4 font-display text-[22px] sm:text-[30px] font-semibold text-white leading-tight">
                {fromPrice ? `from €${fromPrice}` : "Group price"}
              </p>
              <p className="text-[12px] text-white/50">total for the group</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ============================== HOW IT WORKS ============================== */

function HowItWorks() {
  const { onlinePayments } = useSiteBrand();
  const steps = [
    { icon: Calendar, t: "Pick a tour and date" },
    { icon: Check, t: onlinePayments ? "Pay a 20% deposit" : "We confirm personally" },
    { icon: MapPin, t: "We pick you up" },
  ];
  return (
    <section className="bg-white border-y border-ink/10">
      <div className="container-x py-14 md:py-20">
        <h2 className="font-display text-[28px] md:text-[36px] font-semibold text-ink leading-tight tracking-tight">
          How it works
        </h2>
        <ol className="mt-8 grid sm:grid-cols-3 gap-4 md:gap-6">
          {steps.map((s, i) => (
            <li key={s.t} className="flex items-center gap-4 rounded-lg border border-ink/10 p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink text-white">
                <s.icon className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <span>
                <span className="block text-[12px] text-body">Step {i + 1}</span>
                <span className="block font-display text-[17px] font-semibold text-ink leading-snug">
                  {s.t}
                </span>
              </span>
            </li>
          ))}
        </ol>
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
            Tell us what you want to see. We send a route and one price.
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
          <MediaImage src="/photos/zaanse-schans.jpg" alt="Windmills at Zaanse Schans" scene="kinderdijk" wrapperClassName="absolute inset-0" className="absolute inset-0 h-full w-full object-cover" />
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
