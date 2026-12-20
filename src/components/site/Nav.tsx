import { trackPhoneClick } from "@/lib/analytics";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/site/BrandLogo";
import { useSiteBrand } from "@/lib/brand";
import { PromoTopBar } from "@/components/promo/PromoSlot";
import { LanguageSwitcher } from "@/components/site/LanguageSwitcher";

import { CITY_LOCAL, isRealPhone } from "@/config/site";
export function Nav({ overlay = false }: { overlay?: boolean }) {
  // overlay kept for API compat but ignored — header is always visible & solid
  void overlay;
  const [mobileOpen, setMobileOpen] = useState(false);
  const { brandName, business } = useSiteBrand();
  const phone = isRealPhone(business.contactPhone) ? business.contactPhone : "";
  const phoneTel = phone ? `tel:${phone.replace(/\s+/g, "")}` : "";

  // Publish the header height so sticky bars can sit exactly below it.
  const headerRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const apply = () =>
      document.documentElement.style.setProperty("--site-header-h", `${Math.round(el.getBoundingClientRect().bottom)}px`);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Lock body scroll when mobile menu open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  // Desktop shows the short list; the mobile menu shows everything.
  const links = [
    { to: "/tours", label: "Day tours", desktop: true },
    { to: "/destinations", label: "Destinations", desktop: true },
    { to: "/tours/custom", label: "Build your tour", desktop: true },
    { to: "/about", label: "About", desktop: true },
    { to: "/reviews", label: "Reviews", desktop: true },
    { to: "/faq", label: "FAQ", desktop: true },
    { to: "/contact", label: "Contact", desktop: true },
    { to: "/gift-vouchers", label: "Gift vouchers", desktop: false },
    { to: "/journal", label: "Travel guides", desktop: false },
    { to: "/amsterdam-guide", label: "Amsterdam guide", desktop: false },
    { to: "/booking/manage", label: "Manage booking", desktop: false },
  ] as const;

  return (
    <>
    <PromoTopBar />
    <header ref={headerRef} style={{ top: "var(--tt24-top-promo, 0px)" }} className="fixed inset-x-0 z-50 bg-white/95 backdrop-blur-md border-b border-border shadow-[0_2px_20px_rgba(10,10,10,0.06)]">
      {/* Top utility strip — desktop only */}
      <div className="hidden md:block bg-ink text-white">
        <div className="container-x flex items-center justify-between h-9 text-[11px]">
          <div className="flex items-center gap-6">
            {phone ? (
              <a href={phoneTel}
                onClick={() => trackPhoneClick("nav")} className="flex items-center gap-2 hover:text-gold transition-colors">
                <PhoneIcon /> {phone}
              </a>
            ) : (
              <a href={`mailto:${business.contactEmail}`} className="hover:text-gold transition-colors">
                {business.contactEmail}
              </a>
            )}
            <span className="flex items-center gap-2 text-white/70">
              <PinIcon /> {business.addressLine1 ? `${business.addressLine1}, ${CITY_LOCAL}` : `${CITY_LOCAL}, Netherlands`}
            </span>
          </div>
          <div className="flex items-center gap-5">
            {business.instagramUrl ? <a href={business.instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram" className="hover:text-gold transition-colors"><IgIcon /></a> : null}
            {business.facebookUrl ? <a href={business.facebookUrl} target="_blank" rel="noreferrer" aria-label="Facebook" className="hover:text-gold transition-colors"><FbIcon /></a> : null}
            {business.instagramUrl || business.facebookUrl ? <span className="opacity-30">|</span> : null}
            <Link to="/booking/manage" className="hover:text-gold transition-colors">Manage / extend booking</Link>
            <span className="opacity-30">|</span>
            <LanguageSwitcher className="text-white/80" />
          </div>
        </div>
      </div>

      {/* Main nav */}
      <div className="container-x flex items-center justify-between h-[68px] md:h-[78px]">
        <Link to="/" className="group shrink-0" aria-label={`${brandName} home`}>
          <BrandLogo
            showTagline
            className="pointer-events-none"
            wordmarkClassName="text-[30px] md:text-[38px] text-ink"
          />
        </Link>

        <nav className="hidden xl:flex items-center gap-7">
          {links.filter((l) => l.desktop).map((l, i) => (
            <Link
              key={`${l.label}-${i}`}
              to={l.to}
              className="link-underline whitespace-nowrap text-[14px] font-medium text-ink hover:text-gold"
              activeProps={{ className: "text-gold" }}
              activeOptions={{ exact: l.to === "/tours" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/tours"
            className="hidden md:inline-flex items-center h-11 px-5 rounded-md bg-ink text-white text-[14px] font-semibold whitespace-nowrap hover:bg-gold transition-colors"
          >
            Book a tour
          </Link>
          <button
            onClick={() => setMobileOpen((s) => !s)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            className="xl:hidden p-2 rounded-md text-ink hover:text-gold transition-colors"
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {mobileOpen ? (
                <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
              ) : (
                <>
                  <path d="M4 7h16" strokeLinecap="round" />
                  <path d="M4 12h16" strokeLinecap="round" />
                  <path d="M4 17h16" strokeLinecap="round" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="xl:hidden bg-white border-t border-border shadow-lg max-h-[calc(100vh-68px)] overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-300 ease-out">
          <div className="container-x py-5 flex flex-col gap-1">
            {links.map((l, i) => (
              <Link
                key={`${l.label}-${i}`}
                to={l.to}
                onClick={() => setMobileOpen(false)}
                className="py-3.5 text-[16px] font-medium text-ink hover:text-gold transition-colors border-b border-border last:border-b-0"
              >
                {l.label}
              </Link>
            ))}
            <Link
              to="/contact"
              onClick={() => setMobileOpen(false)}
              className="mt-4 inline-flex items-center justify-center h-12 px-6 rounded-md bg-ink text-white text-[15px] font-semibold"
            >
              Send an inquiry
            </Link>
            {phone ? (
              <a
                href={phoneTel}
                onClick={() => trackPhoneClick("nav")}
                className="mt-2 inline-flex items-center justify-center gap-2 h-12 px-6 rounded-md border border-border text-ink text-[15px] font-semibold"
              >
                <PhoneIcon /> {phone}
              </a>
            ) : null}
            <div className="mt-4 flex items-center justify-center gap-2 text-[13px] text-ink">
              <span className="uppercase tracking-widest text-body text-[11px]">Language</span>
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      )}
    </header>
    </>
  );
}

function PhoneIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.86 19.86 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.86 19.86 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.37 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.33 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z" />
    </svg>
  );
}
function PinIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}
function FbIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M13 22v-8h3l1-4h-4V7.5C13 6.4 13.3 6 14.5 6H17V2.2C16.5 2.1 15.2 2 13.8 2 10.9 2 9 3.7 9 6.7V10H6v4h3v8h4z"/></svg>;
}
function IgIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" />
    </svg>
  );
}
