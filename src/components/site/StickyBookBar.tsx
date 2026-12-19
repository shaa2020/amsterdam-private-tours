import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useTours, tourPricing } from "@/lib/cms";
import { useSiteBrand } from "@/lib/brand";
import { trackBookingCtaClick, trackWhatsappClick } from "@/lib/analytics";
import { WhatsappIcon, whatsappHref } from "@/components/site/Whatsapp";
import { BRAND_NAME } from "@/config/site";
import { priceUnitShort } from "@/lib/pricing";

/** Mobile-only sticky booking bar; appears once the visitor scrolls past the hero. */
export function StickyBookBar() {
  const { data: tours = [] } = useTours();
  const { business } = useSiteBrand();
  const [show, setShow] = useState(false);
  const [offset, setOffset] = useState(0);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 520);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);


  // Sit exactly above whatever promo strips are currently visible.
  useEffect(() => {
    const el = document.getElementById("tt24-bottom-stack");
    if (!el) return;
    const measure = () => setOffset(el.getBoundingClientRect().height);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Publish own height so the page reserves space instead of hiding content behind it.
  useEffect(() => {
    const el = barRef.current;
    const setVar = (v: string) =>
      document.documentElement.style.setProperty("--tt24-sticky-bar", v);
    if (!el) {
      setVar("0px");
      return;
    }
    const apply = () => setVar(`${Math.round(el.getBoundingClientRect().height)}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => {
      ro.disconnect();
      setVar("0px");
    };
  }, [show]);


  // "From" price of the day tours (airport transfers are not tours).
  const dayTours = tours.filter((t) => !/airport|transfer|schiphol/i.test(`${t.categorySlug ?? ""} ${t.slug}`));
  const prices = (dayTours.length ? dayTours : tours).map((t) => tourPricing(t).current).filter((n) => n > 0);
  const from = prices.length ? Math.min(...prices) : null;

  if (!show) return null;

  return (
    <div
      ref={barRef}
      className="lg:hidden fixed inset-x-0 z-40 border-t border-ink/10 bg-white/95 backdrop-blur shadow-[0_-8px_24px_rgba(10,10,10,0.12)]"
      style={{ bottom: offset }}
    >
      <div className="flex items-center gap-3 px-4 py-2.5">
        <div className="min-w-0">
          <p className="font-display text-[17px] font-bold text-ink leading-none">
            {from ? `From €${from}` : "Private tours"}
          </p>
          <p className="text-[10px] uppercase tracking-widest text-body mt-1">
            {priceUnitShort()}
          </p>
        </div>
        <Link
          to="/tours"
          onClick={() => trackBookingCtaClick("sticky_bar_mobile")}
          className="flex-1 text-center rounded-full bg-gold text-white text-[12px] font-semibold uppercase tracking-widest py-3"
        >
          Book now
        </Link>
        {business.whatsappPhone ? (
        <a
          href={whatsappHref(
            business.whatsappPhone,
            `Hi ${BRAND_NAME}! I'd like to book a private tour in Amsterdam.`,
          )}
          target="_blank"
          rel="noreferrer"
          onClick={() => trackWhatsappClick("sticky_bar_mobile")}
          aria-label="Message us on WhatsApp"
          className="w-11 h-11 shrink-0 grid place-items-center rounded-full bg-ink text-white"
        >
          <WhatsappIcon className="w-5 h-5" />
        </a>
        ) : null}
      </div>
    </div>
  );
}
