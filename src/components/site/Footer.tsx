import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { LanguageSwitcher } from "@/components/site/LanguageSwitcher";
import { BrandLogo } from "@/components/site/BrandLogo";
import { useSiteBrand } from "@/lib/brand";
import { useServerFn } from "@tanstack/react-start";
import { subscribeToNewsletter } from "@/lib/subscribers.functions";
import { toast } from "sonner";
import { trackEmailClick, trackPhoneClick, trackWhatsappClick } from "@/lib/analytics";

export function Footer() {
  const { brandName, business, googleReviewUrl } = useSiteBrand();
  const waDigits = (business.whatsappPhone || "").replace(/[^\d]/g, "");
  const waHref = waDigits ? `https://wa.me/${waDigits}` : "";
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const subscribe = useServerFn(subscribeToNewsletter);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await subscribe({ data: { email: email.trim() } });
      toast.success(res.message);
      setEmail("");
    } catch (err) {
      toast.error((err as Error).message || "Could not subscribe.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-white border-t border-border">
      {/* Newsletter strip */}
      <div className="bg-cloud/70">
        <div className="container-x py-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#d71920" strokeWidth="1.5">
              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
              <path d="M22 2 12 12" strokeLinecap="round" />
            </svg>
            <div>
              <p className="font-display font-bold text-ink text-lg">Stay in the loop.</p>
              <p className="text-body text-sm">Curated stories from Amsterdam — once a month, no noise.</p>
            </div>
          </div>
          <form onSubmit={handleSubscribe} className="flex w-full md:w-auto">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your e-mail"
              className="h-[46px] min-w-0 px-4 rounded-l-full bg-white text-ink placeholder:text-ink/40 outline-none text-sm border border-border focus:border-gold transition flex-1 md:w-72"
            />
            <button
              type="submit"
              disabled={submitting}
              className="h-[46px] shrink-0 px-4 sm:px-6 rounded-r-full bg-gold text-white text-[12px] font-semibold uppercase tracking-widest hover:bg-ink transition disabled:opacity-50"
            >
              {submitting ? "..." : "Subscribe"}
            </button>
          </form>
        </div>
      </div>

      <div className="container-x py-16 grid grid-cols-2 lg:grid-cols-12 gap-x-6 gap-y-10">
        <div className="col-span-2 lg:col-span-4">
          <div className="mb-5">
            <BrandLogo wordmarkClassName="text-[34px] text-ink" />
          </div>
          <p className="text-sm text-body leading-relaxed mb-6 max-w-xs">
            Private day tours from Amsterdam by car, for groups of up to 6 at one price per group.
            Run by a small local team.
          </p>
        </div>

        <div className="col-span-2 sm:col-span-1 lg:col-span-2">
          <h4 className="font-display font-semibold text-ink mb-5">Address</h4>
          <address className="not-italic text-sm text-body leading-relaxed space-y-2">
            {business.addressLine1 || business.addressLine2 ? (
              <div>{business.addressLine1}{business.addressLine1 ? <br /> : null}{business.addressLine2}</div>
            ) : null}
            <div><a href={`mailto:${business.contactEmail}`} onClick={() => trackEmailClick("footer")} className="hover:text-gold transition-colors break-all">{business.contactEmail}</a></div>
            {business.contactPhone ? (
              <div><a href={`tel:${business.contactPhone.replace(/\s+/g, "")}`} onClick={() => trackPhoneClick("footer")} className="hover:text-gold transition-colors">{business.contactPhone}</a></div>
            ) : null}
          </address>
        </div>

        <div className="lg:col-span-2">
          <h4 className="font-display font-semibold text-ink mb-5">Useful Links</h4>
          <ul className="space-y-3 text-sm text-body">
            <li><Link to="/" className="hover:text-gold transition-colors">Home</Link></li>
            <li><Link to="/tours" className="hover:text-gold transition-colors">Tours</Link></li>
            <li><Link to="/tours/custom" className="hover:text-gold transition-colors">Build Your Tour</Link></li>
            <li><Link to="/booking/manage" className="hover:text-gold transition-colors">Manage Booking</Link></li>
            <li><Link to="/gift-vouchers" className="hover:text-gold transition-colors">Gift Vouchers</Link></li>
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h4 className="font-display font-semibold text-ink mb-5">Contact</h4>
          <ul className="space-y-3 text-sm text-body">
            <li><Link to="/about" className="hover:text-gold transition-colors">About Us</Link></li>
            <li><Link to="/reviews" className="hover:text-gold transition-colors">Reviews</Link></li>
            <li><Link to="/faq" className="hover:text-gold transition-colors">FAQ</Link></li>
            <li><Link to="/journal" className="hover:text-gold transition-colors">Travel guides</Link></li>
            <li><Link to="/contact" className="hover:text-gold transition-colors">Get in touch</Link></li>
          </ul>
        </div>

        <div className="lg:col-span-2">
          {business.facebookUrl || business.instagramUrl || business.twitterUrl || waHref ? (
            <h4 className="font-display font-semibold text-ink mb-5">Follow Us</h4>
          ) : null}
          <div className="flex gap-3">
            {[
              { label: "Fb", href: business.facebookUrl },
              { label: "Ig", href: business.instagramUrl },
              { label: "Tw", href: business.twitterUrl },
              { label: "Wa", href: waHref },
            ].filter((s) => s.href).map((s) => (
              <a
                key={s.label}
                href={s.href}
                onClick={s.label === "Wa" ? () => trackWhatsappClick("footer_social") : undefined}
                className="w-10 h-10 rounded-full bg-cloud text-ink flex items-center justify-center text-[11px] font-semibold hover:bg-gold hover:text-white transition-colors"
              >
                {s.label}
              </a>
            ))}
          </div>
          {googleReviewUrl && (
            <a
              href={googleReviewUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-border bg-cloud px-4 py-2 text-[12px] text-ink hover:border-gold transition-colors"
            >
              <span className="text-gold tracking-[0.1em]">★★★★★</span>
              Review us on Google
            </a>
          )}
        </div>

        <div className="col-span-2 lg:col-span-12 border-t border-border pt-8">
          <h4 className="font-display font-semibold text-ink mb-4">Where we go</h4>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-3 text-sm text-body">
            <li><Link to="/amsterdam-private-tours" className="hover:text-gold transition-colors">Private tours in Amsterdam</Link></li>
            <li><Link to="/zaanse-schans-private-tours" className="hover:text-gold transition-colors">Zaanse Schans private tours</Link></li>
            <li><Link to="/volendam-marken-private-tours" className="hover:text-gold transition-colors">Volendam & Marken tours</Link></li>
            <li><Link to="/keukenhof-tulip-tours" className="hover:text-gold transition-colors">Keukenhof tulip tours</Link></li>
            <li><Link to="/amsterdam-cruise-port-tours" className="hover:text-gold transition-colors">Cruise port shore excursions</Link></li>
            <li><Link to="/schiphol-layover-tours" className="hover:text-gold transition-colors">Schiphol layover tours</Link></li>
            <li><Link to="/family-private-tours-amsterdam" className="hover:text-gold transition-colors">Family tours</Link></li>
            <li><Link to="/proposal-anniversary-tours" className="hover:text-gold transition-colors">Proposals & anniversaries</Link></li>
            <li><Link to="/easy-pace-tours-reduced-mobility" className="hover:text-gold transition-colors">Easy-pace tours</Link></li>
            <li><Link to="/book-direct" className="hover:text-gold transition-colors">Book direct & save</Link></li>
            <li><Link to="/tours/pricing-guide" className="hover:text-gold transition-colors">Private tour prices</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="container-x py-6 flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="text-[12px] text-body">
            © {new Date().getFullYear()} {brandName} · All Rights Reserved{business.footerLegal ? ` · ${business.footerLegal}` : ""}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12px] text-body">
            <LanguageSwitcher />
            <Link to="/privacy" className="hover:text-gold transition-colors">Privacy</Link>
            <Link to="/terms" className="hover:text-gold transition-colors">Terms</Link>
            <Link to="/cookies" className="hover:text-gold transition-colors">Cookies</Link>
            <Link to="/photo-credits" className="hover:text-gold transition-colors">Photos</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
