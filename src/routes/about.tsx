import { MeetYourDriver } from "@/components/site/MeetYourDriver";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Car, Check, Clock, MapPin, ShieldCheck, Users } from "lucide-react";
import { useSiteBrand } from "@/lib/brand";
import { MediaImage } from "@/components/site/MediaImage";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { WhatsappFab, WhatsappInline } from "@/components/site/Whatsapp";
import { BRAND_NAME } from "@/config/site";
import { GROUP_MAX_GUESTS } from "@/lib/pricing";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: `About us | ${BRAND_NAME}` },
      {
        name: "description",
        content: `${BRAND_NAME} is a small local company running private day tours from Amsterdam by car. Your own driver-guide, hotel pickup and one price for your group of up to ${GROUP_MAX_GUESTS}.`,
      },
      { property: "og:title", content: `About ${BRAND_NAME}` },
      {
        property: "og:description",
        content: "The small local team behind private day tours from Amsterdam.",
      },
      { property: "og:url", content: "/about" },
    ],
    links: [{ rel: "canonical", href: "/about" }],
  }),
  component: AboutPage,
});

const PROMISES = [
  { Icon: ShieldCheck, t: "Only your group", d: "No shared departures and no strangers in the car." },
  { Icon: Users, t: "One price per group", d: `The same price for 1 to ${GROUP_MAX_GUESTS} guests. Never per person.` },
  { Icon: MapPin, t: "Hotel pickup", d: "We collect you in Amsterdam and bring you back." },
  { Icon: Clock, t: "Free cancellation", d: "Cancel up to 24 hours before for a full refund." },
];

const FLEET = [
  { t: "Private car", guests: "1 to 4 guests", d: "Air-conditioned, room for luggage, child seats on request." },
  { t: "Private van", guests: "5 to 6 guests", d: "Air-conditioned, extra legroom for longer day trips." },
];

const GALLERY = [
  { src: "/photos/zaanse-schans.jpg", alt: "Windmills at Zaanse Schans" },
  { src: "/photos/volendam.jpg", alt: "Volendam harbour" },
  { src: "/photos/keukenhof.jpg", alt: "Tulips at Keukenhof" },
  { src: "/photos/giethoorn.jpg", alt: "Thatched farmhouse in Giethoorn" },
];

function AboutPage() {
  const { aboutImageUrl } = useSiteBrand();

  return (
    <div className="min-h-screen bg-paper text-ink overflow-x-clip">
      <Nav overlay />

      {/* ===== Hero ===== */}
      <section className="relative flex flex-col min-h-[62svh] md:min-h-[520px] overflow-hidden bg-ink">
        <MediaImage
          src={aboutImageUrl || "/photos/hero-kinderdijk.jpg"}
          alt="Windmills along the water in the Dutch countryside"
          loading="eager"
          fetchPriority="high"
          wrapperClassName="absolute inset-0"
          className="absolute inset-0 w-full h-full object-cover"
          scene="hero"
          tone="dark"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/20 md:bg-gradient-to-r md:from-ink/80 md:via-ink/45 md:to-ink/10" />

        <div className="relative flex-1 w-full container-x flex flex-col justify-end pt-[120px] pb-10 md:pb-20">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-1.5 text-white text-[12px] md:text-[13px] font-medium mb-5 animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:100ms]">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" />
              About us
            </p>
            <h1 className="font-display text-white font-semibold leading-[1.04] tracking-[-0.02em] text-[38px] sm:text-[50px] md:text-[60px] animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:200ms]">
              Local drivers.
              <br />
              Your own day out.
            </h1>
            <p className="mt-4 md:mt-5 text-white/80 text-[16px] md:text-[18px] leading-relaxed max-w-xl animate-[fade-up_1s_var(--ease-out-expo)_both] [animation-delay:320ms]">
              {BRAND_NAME} runs private day tours from Amsterdam by car. One driver-guide, one
              group, one price.
            </p>
          </div>
        </div>
      </section>

      {/* ===== Story ===== */}
      <section className="container-x py-16 md:py-24 grid gap-10 md:grid-cols-2 md:gap-16 items-center">
        <MediaImage
          src="/photos/amsterdam-canals.jpg"
          alt="Canal houses in Amsterdam"
          wrapperClassName="relative rounded-2xl overflow-hidden w-full aspect-[4/3] md:aspect-[5/6]"
          className="w-full h-full object-cover"
        />
        <div>
          <p className="eyebrow text-gold mb-3">Our story</p>
          <h2 className="font-display text-[30px] md:text-[42px] font-semibold text-ink leading-[1.08] tracking-[-0.02em] mb-6">
            The best of Holland is an hour from Amsterdam.
          </h2>
          <p className="text-body text-[16px] leading-relaxed mb-4">
            Windmills, fishing harbours, tulip fields and old Dutch cities are all close by, but
            hard to reach by train. So we pick you up at your hotel and drive you there in
            comfort.
          </p>
          <p className="text-body text-[16px] leading-relaxed">
            Each day is planned around you: how long you have, what you want to see and how fast
            you like to go.
          </p>
          <Link
            to="/tours"
            className="group mt-8 inline-flex items-center gap-2 text-[15px] font-semibold text-ink hover:text-gold transition-colors"
          >
            See our day tours
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </section>

      {/* ===== Promises ===== */}
      <MeetYourDriver />

      <section className="border-y border-border bg-cloud/50">
        <div className="container-x py-14 md:py-20">
          <h2 className="font-display text-[28px] md:text-[36px] font-semibold text-ink tracking-[-0.02em] mb-10 md:mb-12 max-w-lg">
            What you can count on
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PROMISES.map(({ Icon, t, d }) => (
              <div
                key={t}
                className="rounded-2xl bg-white border border-border p-6 transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-24px_rgba(10,10,10,0.35)]"
              >
                <span className="grid h-11 w-11 place-items-center rounded-full bg-gold/10 text-gold">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-display text-[18px] font-semibold text-ink">{t}</h3>
                <p className="mt-1.5 text-[14px] text-body leading-relaxed">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Fleet ===== */}
      <section className="bg-ink text-white">
        <div className="container-x py-16 md:py-24 grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 items-center">
          <div>
            <p className="eyebrow text-gold mb-3">Our cars</p>
            <h2 className="font-display text-[30px] md:text-[42px] font-semibold text-white leading-[1.08] tracking-[-0.02em]">
              Clean, comfortable and private.
            </h2>
            <p className="mt-5 text-white/70 text-[16px] leading-relaxed max-w-md">
              Fuel, tolls and parking are included, along with bottled water on board.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {FLEET.map((v) => (
              <div
                key={v.t}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition-colors duration-300 hover:bg-white/[0.07] hover:border-white/25"
              >
                <Car className="h-6 w-6 text-gold" />
                <h3 className="mt-5 font-display text-[20px] font-semibold text-white">{v.t}</h3>
                <p className="mt-1 text-[13px] font-semibold uppercase tracking-[0.14em] text-white/50">{v.guests}</p>
                <ul className="mt-4 space-y-2">
                  {v.d.split(", ").map((line) => (
                    <li key={line} className="flex gap-2.5 text-[14px] text-white/75">
                      <Check className="h-4 w-4 mt-0.5 shrink-0 text-gold" />
                      <span>{line.charAt(0).toUpperCase() + line.slice(1).replace(/\.$/, "")}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Gallery ===== */}
      <section className="container-x py-16 md:py-24">
        <div className="flex items-end justify-between gap-6 mb-8 md:mb-10">
          <h2 className="font-display text-[28px] md:text-[36px] font-semibold text-ink tracking-[-0.02em]">
            Where we take you
          </h2>
          <Link
            to="/destinations"
            className="hidden sm:inline-flex items-center gap-2 text-[14px] font-semibold text-ink hover:text-gold transition-colors"
          >
            All destinations <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {GALLERY.map((g) => (
            <div key={g.src} className="group relative overflow-hidden rounded-2xl aspect-[3/4]">
              <MediaImage
                src={g.src}
                alt={g.alt}
                wrapperClassName="absolute inset-0"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/75 to-transparent p-4 pt-12">
                <p className="text-white text-[14px] font-semibold">{g.alt}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== Call to action ===== */}
      <section className="container-x pb-16 md:pb-24">
        <div className="rounded-3xl bg-ink text-white px-6 py-12 md:px-14 md:py-16 flex flex-col md:flex-row md:items-center md:justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="font-display text-[28px] md:text-[38px] font-semibold text-white leading-[1.1] tracking-[-0.02em]">
              Plan your day with us.
            </h2>
            <p className="mt-3 text-white/70 text-[16px]">Tell us what you'd like to see and we'll suggest a route.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              to="/tours"
              className="group inline-flex items-center justify-center gap-2 h-[52px] px-7 rounded-full bg-gold text-white text-[15px] font-semibold hover:bg-white hover:text-ink transition-colors"
            >
              View day tours
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <WhatsappInline
              location="about_cta"
              message={`Hi ${BRAND_NAME}! I'd like to plan a private day tour.`}
              className="inline-flex items-center justify-center gap-2 h-[52px] px-7 rounded-full border border-white/25 text-white text-[15px] font-semibold hover:bg-white/10 transition-colors [&>svg]:h-5 [&>svg]:w-5"
            >
              Ask on WhatsApp
            </WhatsappInline>
          </div>
        </div>
      </section>

      <Footer />
      <WhatsappFab />
    </div>
  );
}
