import { createFileRoute } from "@tanstack/react-router";
import { useSiteBrand } from "@/lib/brand";
import { MediaImage } from "@/components/site/MediaImage";
import { useTours } from "@/lib/cms";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { WhatsappFab } from "@/components/site/Whatsapp";
import { BRAND_NAME } from "@/config/site";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: `About — ${BRAND_NAME}` },
      {
        name: "description",
        content:
          "A small, local company in Amsterdam running private day tours by car. Local driver-guides, one price per group of up to 6.",
      },
      { property: "og:title", content: `About ${BRAND_NAME}` },
      {
        property: "og:description",
        content: "The people behind our private day tours from Amsterdam.",
      },
      { property: "og:url", content: "/about" },
    ],
    links: [{ rel: "canonical", href: "/about" }],
  }),
  component: AboutPage,
});

function AboutPage() {
  const { aboutImageUrl } = useSiteBrand();
  const { data: tours = [] } = useTours();
  // Gallery imagery comes from the live tour catalogue, never from bundled files.
  const gallery = tours.map((t) => t.image).filter(Boolean);
  const pick = (i: number) => gallery[i % (gallery.length || 1)] ?? null;
  return (
    <div className="min-h-screen bg-paper text-ink overflow-x-clip">
      <Nav overlay />

      {/* Page header */}
      <header className="relative pt-[120px] pb-12">
        <div className="relative h-[320px] md:h-[380px] overflow-hidden">
          <MediaImage src={aboutImageUrl} alt={`${BRAND_NAME} private tour car in the Dutch countryside`} loading="eager" fetchPriority="high" wrapperClassName="absolute inset-0" className="absolute inset-0 w-full h-full object-cover" scene="hero" tone="dark" />
          <div className="absolute inset-0 bg-ink/55" />
          <div className="container-x relative h-full flex flex-col justify-center text-white">
            <p className="eyebrow text-white/80 mb-3">◆  Who we are</p>
            <h1 className="font-display font-bold text-5xl md:text-6xl mb-4 leading-[1.05]">
              Local drivers.<br />Real Amsterdam.
            </h1>
            <p className="text-white/85 max-w-xl">
              {BRAND_NAME} runs private day tours from Amsterdam by car. One driver-guide, one
              group of up to 6, and a day planned around what you want to see.
            </p>
          </div>
        </div>
      </header>

      {/* Intro */}
      <section className="container-x py-20 grid md:grid-cols-2 gap-16 items-center">
        <div className="relative">
          <div className="absolute -top-6 -left-6 w-32 h-32 rounded-full bg-gold/10" />
          <MediaImage
            src={pick(0)}
            alt="A quiet morning on an Amsterdam canal"
            wrapperClassName="relative rounded-2xl shadow-[0_20px_50px_rgba(10,10,10,0.15)] w-full h-[460px]"
            className="w-full h-[460px] object-cover"
          />
        </div>
        <div>
          <p className="eyebrow text-gold mb-3">How we started</p>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-ink mb-6 leading-tight">
            A local driver, a comfortable car, and the whole country within reach.
          </h2>
          <p className="text-body leading-relaxed mb-5">
            The Netherlands is small, and the best of it sits less than an hour from Amsterdam:
            working windmills, fishing harbours, tulip fields, Delft and The Hague. We pick you up
            at your hotel, drive you there in comfort and bring you back when you're ready.
          </p>
          <p className="text-body leading-relaxed">
            Every day is planned around you: how much time you have, what you want to see and how
            fast you like to go. You pay one price for the whole group, not per person.
          </p>
        </div>
      </section>

      {/* Fleet */}
      <section className="bg-ink text-white py-20 md:py-24">
        <div className="container-x">
          <div className="text-center mb-14">
            <p className="eyebrow text-gold mb-3">Our fleet</p>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-white">
              Clean, comfortable and private.
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {[
              { t: "Private car", d: "Up to 4 guests · Air-conditioned · Luggage space · Child seats on request." },
              { t: "Private van", d: "5 to 6 guests · Air-conditioned · Room to stretch on longer day trips." },
            ].map((v) => (
              <div
                key={v.t}
                className="bg-white/[0.04] border border-white/10 rounded-xl p-7 hover:bg-white/[0.08] hover:border-gold/40 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-gold/20 text-gold flex items-center justify-center shrink-0">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M3 13l2-6h14l2 6M5 13h14M5 13v5M19 13v5" />
                      <circle cx="8" cy="18" r="2" />
                      <circle cx="16" cy="18" r="2" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-semibold text-white mb-2">{v.t}</h3>
                    <p className="text-sm text-white/70 leading-relaxed">{v.d}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="container-x py-20 md:py-24">
        <div className="grid md:grid-cols-3 gap-10 text-center">
          {[
            { k: "1–6", v: "Guests, one price per group" },
            { k: "100%", v: "Private, never shared" },
            { k: "24h", v: "Free cancellation" },
          ].map((s) => (
            <div key={s.v} className="p-8 rounded-2xl bg-cloud/60 border border-border hover:border-gold/40 transition-colors">
              <p className="font-display font-bold text-5xl md:text-6xl text-gold mb-2">{s.k}</p>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-ink/60">{s.v}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Team / values */}
      <section className="bg-cloud/60 py-20 md:py-24">
        <div className="container-x grid md:grid-cols-2 gap-14 items-center">
          <div>
            <p className="eyebrow text-gold mb-3">What to expect</p>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-ink mb-6 leading-tight">
              A few things worth knowing before you book.
            </h2>
            <ul className="space-y-4">
              {[
                { t: "Private, always.", d: "Only your group in the car. No shared departures, no strangers." },
                { t: "Local drivers.", d: "Born and raised here. Ask them where to eat afterwards — they'll actually know." },
                { t: "One group price.", d: "The price covers your whole group of up to 6. No per-person surprises, no commissions added at the end." },
                { t: "Free 24h cancel.", d: "Free cancellation up to 24 hours before the tour — full refund. Cancellations within 24 hours are non-refundable. If you reschedule and later cancel, refund eligibility is calculated from the original booked date and time, not the rescheduled one." },
              ].map((v) => (
                <li key={v.t} className="flex gap-4">
                  <span className="shrink-0 w-7 h-7 rounded-full bg-gold/15 text-gold flex items-center justify-center text-[12px] font-bold">✓</span>
                  <div>
                    <p className="font-display font-semibold text-ink">{v.t}</p>
                    <p className="text-body text-sm leading-relaxed">{v.d}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <MediaImage src={pick(1)} alt="Windmills at Zaanse Schans" wrapperClassName="rounded-2xl h-64 w-full rounded-2xl" className="h-64 w-full object-cover" />
            <MediaImage src={pick(2)} alt="Sunset over the Amsterdam canal ring" wrapperClassName="rounded-2xl h-64 w-full mt-10 rounded-2xl" className="h-64 w-full object-cover" />
            <MediaImage src={pick(3)} alt="Gabled canal houses in the Jordaan" wrapperClassName="rounded-2xl h-64 w-full -mt-6 rounded-2xl" className="h-64 w-full object-cover" />
            <MediaImage src={pick(4)} alt={`${BRAND_NAME} van ready for a private day trip from Amsterdam`} wrapperClassName="rounded-2xl h-64 w-full rounded-2xl" className="h-64 w-full object-cover" />
          </div>
        </div>
      </section>

      <Footer />
      <WhatsappFab />
    </div>
  );
}
