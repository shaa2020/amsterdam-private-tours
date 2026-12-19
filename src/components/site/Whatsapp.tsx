import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useSiteBrand } from "@/lib/brand";
import { trackWhatsappClick } from "@/lib/analytics";
import { PromoSlot } from "@/components/promo/PromoSlot";

import { SITE_URL } from "@/config/site";
/** Builds a wa.me link with a context-aware pre-filled message. */
export function whatsappHref(phone: string, message?: string) {
  const digits = (phone || "").replace(/[^\d]/g, "");
  // No WhatsApp number set yet: send people to the contact form instead.
  if (!digits) return "/contact";
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${text}`;
}

export function WhatsappIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.5 3.5A11.4 11.4 0 0 0 12.1 0C5.5 0 .2 5.3.2 11.9c0 2.1.6 4.2 1.6 6L0 24l6.3-1.6a11.9 11.9 0 0 0 5.8 1.5h.01c6.6 0 11.9-5.3 11.9-11.9 0-3.2-1.3-6.2-3.5-8.5ZM12.1 22a9.9 9.9 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.3-.4a9.9 9.9 0 1 1 18.4-5.5c0 5.5-4.5 10-10 10Zm5.5-7.4c-.3-.2-1.8-.9-2-1-.3-.1-.5-.2-.7.1-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.3-.5-2.5-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6.1-.1.3-.4.5-.5.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-1-2.3c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.3 5.2 4.6.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.5.2-.7.2-1.4.2-1.5-.1-.2-.3-.3-.5-.4Z" />
    </svg>
  );
}

/** Small inline "Ask on WhatsApp" link for use inside booking panels and articles. */
export function WhatsappInline({
  message,
  location,
  className = "",
  children,
}: {
  message?: string;
  location: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const { business, whatsappReplyLine } = useSiteBrand();
  if (!business.whatsappPhone) return null;
  return (
    <a
      href={whatsappHref(business.whatsappPhone, message)}
      target="_blank"
      rel="noreferrer"
      onClick={() => trackWhatsappClick(location)}
      className={
        className ||
        "inline-flex items-center justify-center gap-2 w-full py-3 rounded-[2px] border border-ink/20 text-ink text-[11px] uppercase tracking-[0.15em] font-medium hover:border-ink transition-colors"
      }
    >
      <WhatsappIcon className="w-4 h-4" />
      {children ?? "Ask a question on WhatsApp"}
      <span className="sr-only"> — {whatsappReplyLine}</span>
    </a>
  );
}

const PROMPT_KEY = "tt24_wa_prompt_dismissed";

export function WhatsappFab() {
  const { business, whatsappReplyLine } = useSiteBrand();
  const [showPrompt, setShowPrompt] = useState(false);

  // Publish the stack height so the page can reserve space instead of being covered.
  useEffect(() => {
    const el = document.getElementById("tt24-bottom-stack");
    if (!el) return;
    let raf = 0;
    const apply = () =>
      document.documentElement.style.setProperty(
        "--tt24-bottom-stack",
        `${Math.round(el.getBoundingClientRect().height)}px`,
      );
    apply();
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(apply);
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.documentElement.style.setProperty("--tt24-bottom-stack", "0px");
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem(PROMPT_KEY)) return;
    const t = setTimeout(() => setShowPrompt(true), 12000);
    return () => clearTimeout(t);
  }, []);

  const dismiss = () => {
    setShowPrompt(false);
    try {
      sessionStorage.setItem(PROMPT_KEY, "1");
    } catch {
      /* private mode */
    }
  };

  const [message, setMessage] = useState(
    "Hi! I have a question about your private day tours.",
  );
  // Set after mount so server and client markup match.
  useEffect(() => {
    const path = window.location.pathname;
    setMessage(
      `Hi! I'm looking at ${path === "/" ? "your private day tours" : `${SITE_URL}${path}`} and have a question.`,
    );
  }, []);

  return (
    <>
      {/* Single fixed bottom stack — promo banner and offer bar never overlap. */}
      <div id="tt24-bottom-stack" className="fixed bottom-0 inset-x-0 z-40 flex flex-col">
        <PromoSlot placement="bottom" />
      </div>

      {showPrompt && business.whatsappPhone && (
        <div className="hidden lg:block fixed bottom-24 right-6 z-40 max-w-[240px] rounded-xl bg-white border border-border shadow-[0_12px_40px_rgba(10,10,10,0.18)] p-3 animate-fade-in">
          <button
            onClick={dismiss}
            aria-label="Dismiss WhatsApp message"
            className="absolute -top-2 -right-2 size-6 rounded-full bg-ink text-white flex items-center justify-center"
          >
            <X className="w-3 h-3" />
          </button>
          <p className="text-[12px] leading-relaxed text-ink">
            Questions about dates, pickup or prices? Message us — {whatsappReplyLine.toLowerCase()}.
          </p>
          <a
            href={whatsappHref(business.whatsappPhone, message)}
            target="_blank"
            rel="noreferrer"
            onClick={() => {
              trackWhatsappClick("smart_prompt");
              dismiss();
            }}
            className="mt-2 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-gold"
          >
            <WhatsappIcon className="w-3.5 h-3.5" /> Start chat
          </a>
        </div>
      )}

      {/* Desktop only — on mobile the sticky booking bar already carries a WhatsApp button. */}
      {business.whatsappPhone ? (
      <a
        href={whatsappHref(business.whatsappPhone, message)}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat on WhatsApp"
        onClick={() => trackWhatsappClick("floating_button")}
        className="hidden lg:flex fixed bottom-6 right-6 z-40 size-14 rounded-full bg-ink text-white items-center justify-center shadow-[0_10px_30px_rgba(10,10,10,0.3)] hover:bg-gold hover:scale-105 transition-[transform,background-color] duration-300"
      >
        <WhatsappIcon className="w-7 h-7" />
      </a>
      ) : null}

    </>
  );
}
