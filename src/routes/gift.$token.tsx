import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Check, Copy, Loader2, Printer } from "lucide-react";
import { getGiftCard } from "@/lib/gift-vouchers.functions";
import { Wordmark, QMark } from "@/components/site/BrandLogo";
import { BRAND_NAME, SITE_URL } from "@/config/site";

export const Route = createFileRoute("/gift/$token")({
  component: GiftCardPage,
  head: () => ({
    meta: [
      { title: `Your gift card · ${BRAND_NAME}` },
      { name: "robots", content: "noindex,nofollow,noarchive" },
      // Never send this private address to other sites.
      { name: "referrer", content: "no-referrer" },
      { property: "og:title", content: `A gift for you · ${BRAND_NAME}` },
      { property: "og:description", content: "Open your gift card for a private day tour in Holland." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: `${SITE_URL}/photos/zaanse-schans.jpg` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const longDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";

function GiftCardPage() {
  const { token } = Route.useParams();
  const fetchCard = useServerFn(getGiftCard);
  const valid = /^[a-f0-9]{48}$/.test(token);
  const { data, isLoading } = useQuery({
    queryKey: ["gift-card", token],
    queryFn: () => fetchCard({ data: { token } }),
    enabled: valid,
    retry: false,
    staleTime: 60_000,
  });
  const [copied, setCopied] = useState(false);

  if (valid && isLoading) {
    return (
      <main className="min-h-[80vh] grid place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  if (!valid || !data || !data.found) {
    return (
      <Shell>
        <div className="mx-auto max-w-md text-center">
          <h1 className="font-display text-3xl font-bold">Gift card not found</h1>
          <p className="mt-3 text-muted-foreground">
            This link is not valid. Please check that you opened the whole link, or ask the person who gave you the gift
            card to send it again.
          </p>
          <Link to="/contact" className="mt-6 inline-flex rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white">
            Contact us
          </Link>
        </div>
      </Shell>
    );
  }

  const amount = `€${Math.round(data.amountCents / 100)}`;
  const inactive = data.state !== "valid";
  const stateText = {
    valid: null,
    used: "This gift card has been used. We hope you enjoyed your day out!",
    expired: `This gift card expired on ${longDate(data.expiresAt)}. Contact us and we'll see what we can do.`,
    cancelled: "This gift card is no longer valid. Please contact us if you think this is a mistake.",
  }[data.state];

  const copyCode = async () => {
    if (!data.code) return;
    try {
      await navigator.clipboard.writeText(data.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Your code:", data.code);
    }
  };

  return (
    <Shell>
      <style>{`@media print {
        header, footer, nav, [data-site-chat], [data-whatsapp], .no-print { display: none !important; }
        body { background: #fff !important; }
        .gift-card { box-shadow: none !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      }`}</style>

      <div className="mx-auto max-w-2xl">
        <p className="no-print text-center text-xs font-semibold uppercase tracking-[0.3em] text-gold">
          {inactive ? "Gift card" : `A gift for you, ${data.recipientName}`}
        </p>

        {/* The card */}
        <div
          className={`gift-card relative mt-5 overflow-hidden rounded-[22px] bg-ink text-white shadow-[0_30px_80px_-30px_rgba(0,0,0,0.6)] ${
            inactive ? "opacity-60 grayscale" : "animate-[giftIn_.7s_cubic-bezier(.2,.8,.2,1)_both]"
          }`}
        >
          <QMark className="pointer-events-none absolute -right-20 -bottom-24 h-80 w-80 text-white opacity-[0.06] grayscale" />
          <div className="absolute inset-x-0 top-0 h-1.5 bg-[#d71920]" />
          <div className="relative p-6 sm:p-9">
            <div className="flex items-start justify-between gap-4">
              <Wordmark name={BRAND_NAME} className="text-[30px] sm:text-[36px]" />
              <span className="rounded-full border border-white/25 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.25em]">
                Gift card
              </span>
            </div>

            <div className="mt-10 sm:mt-14">
              <div className="font-display text-[64px] font-extrabold leading-none tracking-tight sm:text-[88px]">{amount}</div>
              <p className="mt-2 text-sm text-white/70">Towards any private day tour by car, for up to 6 people</p>
            </div>

            <div className="mt-8 grid gap-4 border-t border-white/15 pt-6 text-sm sm:grid-cols-3">
              <Field label="For" value={data.recipientName} />
              <Field label="From" value={data.buyerName} />
              <Field label="Valid until" value={longDate(data.expiresAt)} />
            </div>

            {data.message && (
              <blockquote className="mt-6 rounded-xl bg-white/[0.06] px-5 py-4 text-[15px] italic leading-relaxed text-white/90">
                “{data.message}”
              </blockquote>
            )}

            {data.code && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-5 py-4 text-ink">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-muted-foreground">Your code</div>
                  <div className="mt-1 font-mono text-xl font-bold tracking-wider sm:text-2xl">{data.code}</div>
                </div>
                <button
                  onClick={copyCode}
                  className="no-print inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition active:scale-95"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy code"}
                </button>
              </div>
            )}
          </div>
        </div>

        {stateText && (
          <div className="mt-6 rounded-xl border border-border bg-card px-5 py-4 text-center text-sm">{stateText}</div>
        )}

        {!inactive && (
          <>
            <div className="mt-10">
              <h2 className="font-display text-xl font-bold">How to use it</h2>
              <ol className="mt-4 grid gap-3 sm:grid-cols-3">
                {[
                  ["Choose a tour", "Windmills, tulips, canal villages, Bruges and more."],
                  ["Pick your date", "Any date in the next two years, when it suits you."],
                  ["Enter the code", "Type it in the Promo code box when you book."],
                ].map(([t, d], i) => (
                  <li key={t} className="rounded-xl border border-border bg-card p-4">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-[#d71920] text-xs font-bold text-white">
                      {i + 1}
                    </span>
                    <div className="mt-3 font-semibold">{t}</div>
                    <p className="mt-1 text-sm text-muted-foreground">{d}</p>
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-xs text-muted-foreground">
                The code works once. If your tour costs more than the gift card, you pay the difference. Keep this link
                private: anyone who has it can see the code.
              </p>
            </div>

            <div className="no-print mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/tours"
                className="inline-flex flex-1 items-center justify-center rounded-full bg-[#d71920] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#b51217]"
              >
                Choose your tour
              </Link>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-6 py-3.5 text-sm font-semibold"
              >
                <Printer className="h-4 w-4" /> Print or save as PDF
              </button>
            </div>
          </>
        )}
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-[80vh] bg-background px-5 pb-20 pt-28 sm:pt-36">
      <style>{`@keyframes giftIn{from{opacity:0;transform:translateY(18px) scale(.98)}to{opacity:1;transform:none}}`}</style>
      {children}
    </main>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-white/50">{label}</div>
      <div className="mt-1 truncate font-semibold">{value}</div>
    </div>
  );
}
