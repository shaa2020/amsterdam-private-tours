import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Gift, Mail, CalendarCheck, Check } from "lucide-react";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { SITE_URL, BRAND_NAME } from "@/config/site";
import {
  requestGiftVoucher,
  VOUCHER_AMOUNTS,
  VOUCHER_MIN,
  VOUCHER_MAX,
  VOUCHER_VALID_MONTHS,
} from "@/lib/gift-vouchers.functions";

const TITLE = `Gift vouchers — give a private day tour in Holland | ${BRAND_NAME}`;
const DESC =
  "Give a private day tour from Amsterdam: windmills, tulips, Giethoorn or Bruges with their own car and driver. Gift vouchers from €50, valid for two years.";

export const Route = createFileRoute("/gift-vouchers")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: `${SITE_URL}/gift-vouchers` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/gift-vouchers` }],
  }),
  component: GiftVouchersPage,
});

const SUGGESTION: Record<number, string> = {
  150: "Towards any tour",
  250: "Amsterdam highlights by car",
  450: "Windmills, Volendam & Marken",
  650: "A full day, like Giethoorn",
};

const field =
  "w-full px-4 py-3 bg-white border border-border rounded-[2px] text-sm text-ink placeholder:text-body/70 focus:outline-none focus:border-gold transition-colors";
const lbl = "text-[11px] uppercase tracking-widest text-body font-bold block mb-2";

function GiftVouchersPage() {
  const send = useServerFn(requestGiftVoucher);
  const [amount, setAmount] = useState<number>(450);
  const [custom, setCustom] = useState("");
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sendTo, setSendTo] = useState<"buyer" | "recipient">("buyer");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const value = custom ? Number(custom) : amount;
  const valueOk = Number.isInteger(value) && value >= VOUCHER_MIN && value <= VOUCHER_MAX;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valueOk) return toast.error(`Choose a value between €${VOUCHER_MIN} and €${VOUCHER_MAX}.`);
    setBusy(true);
    try {
      const r = await send({
        data: {
          amount: value,
          buyer_name: buyerName,
          buyer_email: buyerEmail,
          recipient_name: recipientName,
          recipient_email: recipientEmail || null,
          message: message || null,
          send_to: sendTo,
        },
      });
      setDone(r.reference);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink overflow-x-clip">
      <Nav overlay />

      <header className="relative bg-ink text-white pt-[110px] md:pt-[150px] pb-14 md:pb-20">
        <div className="container-x grid lg:grid-cols-[1.1fr_0.9fr] gap-10 items-center">
          <div>
            <p className="eyebrow text-gold mb-3">Gift vouchers</p>
            <h1 className="font-display font-bold text-[2.1rem] sm:text-5xl md:text-6xl leading-[1.05] text-white">
              Give a day they'll talk about for years.
            </h1>
            <p className="mt-5 text-white/75 max-w-xl text-[15px] md:text-base leading-relaxed">
              Windmills, tulip fields, a village without roads or a day in Bruges, with their own car and driver. They
              choose the tour and the date. You give the memory.
            </p>
          </div>
          {/* Voucher card */}
          <div className="relative mx-auto w-full max-w-[420px] aspect-[1.6/1] rounded-[14px] bg-white text-ink p-6 sm:p-7 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] overflow-hidden">
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gold/10" />
            <div className="absolute right-6 top-6 text-gold">
              <Gift className="h-7 w-7" strokeWidth={1.6} />
            </div>
            <p className="font-display font-black text-[22px] tracking-tight leading-none">
              QUE<span className="text-gold">.</span>
            </p>
            <p className="text-[9px] tracking-[0.35em] text-gold font-bold mt-1">HOLLAND</p>
            <p className="absolute left-6 sm:left-7 bottom-14 font-display font-bold text-5xl sm:text-6xl tracking-tight">
              €{valueOk ? value : "—"}
            </p>
            <p className="absolute left-6 sm:left-7 bottom-6 text-[11px] uppercase tracking-widest text-body">
              Private day tour gift voucher
            </p>
          </div>
        </div>
      </header>

      {done ? (
        <section className="container-x py-16 md:py-24">
          <div className="max-w-xl mx-auto text-center">
            <div className="mx-auto mb-6 h-14 w-14 rounded-full bg-gold/10 grid place-items-center">
              <Check className="h-7 w-7 text-gold" />
            </div>
            <h2 className="font-display text-3xl md:text-4xl font-bold">Thank you!</h2>
            <p className="mt-4 text-body leading-relaxed">
              We've received your request (reference <strong className="text-ink">{done}</strong>) and sent you a
              confirmation email. We'll email the payment details personally, usually within a few hours. Once it's
              paid, the voucher with its personal code is on its way.
            </p>
            <Link
              to="/tours"
              className="mt-8 inline-flex items-center justify-center rounded-full bg-gold px-7 py-3.5 text-[12px] font-semibold uppercase tracking-widest text-white hover:bg-ink transition-colors"
            >
              See the tours →
            </Link>
          </div>
        </section>
      ) : (
        <section className="container-x py-14 md:py-20 grid lg:grid-cols-[1fr_380px] gap-12 items-start">
          <form onSubmit={submit} className="space-y-9">
            <div>
              <span className={lbl}>1. Choose a value</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {VOUCHER_AMOUNTS.map((a) => {
                  const on = !custom && amount === a;
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => {
                        setAmount(a);
                        setCustom("");
                      }}
                      className={`text-left p-4 rounded-[2px] border transition-colors ${
                        on ? "border-gold bg-gold/5" : "border-border bg-white hover:border-ink/30"
                      }`}
                    >
                      <span className="block font-display text-2xl font-bold">€{a}</span>
                      <span className="block text-[11px] text-body mt-1 leading-snug">{SUGGESTION[a]}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center gap-3">
                <span className="text-sm text-body">Or another amount:</span>
                <div className="relative w-36">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-body">€</span>
                  <input
                    inputMode="numeric"
                    value={custom}
                    onChange={(e) => setCustom(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    placeholder="e.g. 300"
                    className={`${field} pl-7`}
                  />
                </div>
              </div>
            </div>

            <div>
              <span className={lbl}>2. Who is it for?</span>
              <div className="grid sm:grid-cols-2 gap-3">
                <input required value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="Their name" className={field} />
                <input type="email" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} placeholder="Their email (optional)" className={field} />
              </div>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value.slice(0, 600))}
                rows={3}
                placeholder="A personal message (optional)"
                className={`${field} mt-3 resize-none`}
              />
            </div>

            <div>
              <span className={lbl}>3. Your details</span>
              <div className="grid sm:grid-cols-2 gap-3">
                <input required value={buyerName} onChange={(e) => setBuyerName(e.target.value)} placeholder="Your name" className={field} />
                <input required type="email" value={buyerEmail} onChange={(e) => setBuyerEmail(e.target.value)} placeholder="Your email" className={field} />
              </div>
              <div className="mt-4 grid sm:grid-cols-2 gap-3">
                {(
                  [
                    ["buyer", "Send the voucher to me", "Print it or hand it over yourself"],
                    ["recipient", "Email it to them", "We send it straight to their inbox"],
                  ] as const
                ).map(([v, t, d]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setSendTo(v)}
                    className={`text-left p-4 rounded-[2px] border transition-colors ${
                      sendTo === v ? "border-gold bg-gold/5" : "border-border bg-white hover:border-ink/30"
                    }`}
                  >
                    <span className="block text-sm font-semibold">{t}</span>
                    <span className="block text-[12px] text-body mt-0.5">{d}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-gold px-9 py-4 text-[12px] font-semibold uppercase tracking-widest text-white hover:bg-ink transition-colors disabled:opacity-50"
            >
              {busy ? "Sending…" : `Request a €${valueOk ? value : "—"} voucher`}
            </button>
            <p className="text-[12px] text-body -mt-5">Nothing is charged now. We email you the payment details.</p>
          </form>

          <aside className="space-y-6 lg:sticky lg:top-[calc(var(--site-header-h,90px)+24px)]">
            <div className="bg-white border border-border rounded-[2px] p-6">
              <h2 className="font-display text-xl font-semibold mb-5">How it works</h2>
              <ol className="space-y-5">
                {[
                  [Mail, "Send your request", "Choose a value and add a personal message."],
                  [Gift, "Pay and receive the voucher", "We email payment details, then the voucher with a personal code."],
                  [CalendarCheck, "They book their day", `They pick any tour and date and enter the code when booking. Valid for ${VOUCHER_VALID_MONTHS} months.`],
                ].map(([Icon, t, d], i) => {
                  const I = Icon as typeof Mail;
                  return (
                    <li key={i} className="flex gap-4">
                      <span className="h-9 w-9 shrink-0 rounded-full bg-ink text-white grid place-items-center">
                        <I className="h-4 w-4" />
                      </span>
                      <span>
                        <span className="block text-sm font-semibold">{t as string}</span>
                        <span className="block text-[13px] text-body leading-relaxed">{d as string}</span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
            <div className="text-[12px] text-body leading-relaxed px-1">
              The code can be used once, towards any tour. If the tour costs more, they simply pay the difference. Vouchers
              can't be exchanged for cash.
            </div>
          </aside>
        </section>
      )}

      <Footer />
    </div>
  );
}
