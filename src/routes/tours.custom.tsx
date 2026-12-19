import { createFileRoute } from "@tanstack/react-router";
import { GROUP_MAX_GUESTS } from "@/config/site";
import { redirectToCheckout } from "@/lib/redirect-to-checkout";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { useSiteBrand } from "@/lib/brand";
import { getCustomTourComponents, submitCustomTour } from "@/lib/custom-tour.functions";
import { Check, MapPin, Car, Clock, Sparkles, Loader2 } from "lucide-react";

import { SITE_URL, BRAND_NAME } from "@/config/site";
export const Route = createFileRoute("/tours/custom")({
  component: CustomBuilderPage,
  head: () => ({
    meta: [
      { title: `Build Your Custom Amsterdam Tour | ${BRAND_NAME}` },
      {
        name: "description",
        content:
          "Design your own private Amsterdam experience. Choose vehicle, destinations, duration, and add-ons — see live pricing and book instantly.",
      },
      { property: "og:title", content: `Build Your Custom Amsterdam Tour | ${BRAND_NAME}` },
      {
        property: "og:description",
        content:
          "Pick your vehicle, stops, duration and extras — live pricing as you build your own private Amsterdam tour.",
      },
      { property: "og:url", content: `${SITE_URL}/tours/custom` },
    ],
    links: [{ rel: "canonical", href: `${SITE_URL}/tours/custom` }],
  }),

});

type Component = {
  id: string;
  category: "vehicle" | "destination" | "addon" | "duration";
  name: string;
  description: string | null;
  price_cents: number;
  extra_per_guest_cents: number;
  image_url: string | null;
  sort_order: number;
  active: boolean;
};

const CAT_META = {
  vehicle: { title: "Vehicle", icon: Car, single: true, required: true },
  duration: { title: "Duration", icon: Clock, single: true, required: true },
  destination: { title: "Destinations", icon: MapPin, single: false, required: true },
  addon: { title: "Add-ons", icon: Sparkles, single: false, required: false },
} as const;

const ORDER: (keyof typeof CAT_META)[] = ["vehicle", "duration", "destination", "addon"];

function CustomBuilderPage() {
  const { customTour, hotelPickupFeeCents } = useSiteBrand();
  const pickupFee = Math.max(0, Math.round((hotelPickupFeeCents || 0) / 100));
  const fetcher = useServerFn(getCustomTourComponents);
  const submit = useServerFn(submitCustomTour);
  const { data: components = [], isLoading } = useQuery({
    queryKey: ["custom-tour-components"],
    queryFn: () => fetcher(),
  });
  const [pickup, setPickup] = useState(false);

  const grouped = useMemo(() => {
    const map: Record<string, Component[]> = {
      vehicle: [],
      duration: [],
      destination: [],
      addon: [],
    };
    (components as Component[]).forEach((c) => {
      if (map[c.category]) map[c.category].push(c);
    });
    return map;
  }, [components]);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [form, setForm] = useState({
    customer_name: "",
    email: "",
    phone: "",
    travel_date: "",
    time: "",
    guests: 2,
    notes: "",
  });
  const [busy, setBusy] = useState<null | "pay" | "request">(null);

  function toggle(id: string, category: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      const meta = CAT_META[category as keyof typeof CAT_META];
      if (meta.single) {
        // remove any other in this category
        grouped[category].forEach((c) => next.delete(c.id));
        if (!prev.has(id)) next.add(id);
      } else {
        if (next.has(id)) next.delete(id);
        else next.add(id);
      }
      return next;
    });
  }

  const selectedComponents = useMemo(
    () => (components as Component[]).filter((c) => selected.has(c.id)),
    [components, selected],
  );
  // One price for the whole private group (1 to GROUP_MAX_GUESTS guests).
  const groupPrice = selectedComponents.reduce((s, c) => s + c.price_cents, 0);
  const guestsNum = Math.min(GROUP_MAX_GUESTS, Math.max(1, Number(form.guests) || 1));
  const pickupCharge = pickup ? pickupFee * 100 : 0;
  const total = groupPrice + pickupCharge;

  const hasVehicle = grouped.vehicle?.some((c) => selected.has(c.id));
  const hasDuration = grouped.duration?.some((c) => selected.has(c.id));
  const hasDestination = grouped.destination?.some((c) => selected.has(c.id));
  const requirementsMet = hasVehicle && hasDuration && hasDestination;

  function validate(): string | null {
    if (!form.customer_name.trim()) return "Please enter your name";
    if (!form.email.trim()) return "Please enter your email";
    if (form.phone.replace(/[^\d]/g, "").length < 8) return "Please enter your WhatsApp number with country code";
    if ((Number(form.guests) || 0) > GROUP_MAX_GUESTS) return `Up to ${GROUP_MAX_GUESTS} guests per group. Message us for larger groups.`;
    if (!hasVehicle) return "Pick a vehicle";
    if (!hasDuration)
      return "Pick a preferred duration — it sets the base price of your tour";
    if (!hasDestination) return "Pick at least one destination";
    return null;
  }

  async function handleSubmit(mode: "pay" | "request") {
    const err = validate();
    if (err) {
      toast.error(err);
      return;
    }
    setBusy(mode);
    try {
      const res = await submit({
        data: {
          component_ids: Array.from(selected),
          customer_name: form.customer_name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          travel_date: form.travel_date || null,
          time: form.time || null,
          guests: Number(form.guests) || 1,
          notes: [
            form.notes.trim() || null,
            pickup ? `Hotel pickup & drop-off requested (+€${pickupFee})` : null,
          ].filter(Boolean).join("\n\n") || null,
          mode,
        },
      });
      if (res.mode === "pay" && "url" in res && res.url) {
        redirectToCheckout(res.url);
      } else {
        toast.success(
          ("message" in res && res.message) || "Quote request sent! We'll be in touch within 24h.",
          { duration: 8000 },
        );
        setSelected(new Set());
        setForm({
          customer_name: "",
          email: "",
          phone: "",
          travel_date: "",
          time: "",
          guests: 2,
          notes: "",
        });
      }
    } catch (e) {
      toast.error((e as Error).message || "Something went wrong");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="min-h-screen bg-white text-ink">
      <Nav />
      <main className="pt-[68px] md:pt-[120px]">
        {/* Hero */}
        <section className="bg-ink text-white py-12 md:py-20">
          <div className="container-x text-center">
            <p className="text-[11px] uppercase tracking-[0.3em] text-gold mb-3">
              {customTour.eyebrow}
            </p>
            <h1 className="font-display text-4xl md:text-5xl font-bold mb-4 text-white">
              {customTour.title}
            </h1>
            <p className="max-w-xl mx-auto text-white/75 text-sm md:text-base whitespace-pre-wrap">
              {customTour.subtitle}
            </p>
          </div>
        </section>

        {/* Builder */}
        <section className="py-10 md:py-16">
          <div className="container-x grid lg:grid-cols-[1fr_360px] gap-8">
            <div className="space-y-10">
              {isLoading && (
                <div className="grid place-items-center py-20">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              )}
              {!isLoading &&
                ORDER.map((cat) => {
                  const meta = CAT_META[cat];
                  const Icon = meta.icon;
                  const items = grouped[cat] || [];
                  if (items.length === 0) return null;
                  const needsAttention =
                    meta.required && !items.some((c) => selected.has(c.id));
                  return (
                    <div key={cat}>
                      <div className="flex items-baseline gap-3 mb-4">
                        <Icon className="w-5 h-5 text-gold" />
                        <h2 className="font-display text-2xl font-bold">{meta.title}</h2>
                        <span
                          className={`text-[11px] uppercase tracking-wider ${needsAttention ? "text-gold font-semibold" : "text-muted-foreground"}`}
                        >
                          {meta.single ? "Pick one" : "Pick any"}
                          {meta.required ? " · required" : ""}
                        </span>
                      </div>
                      {cat === "duration" && needsAttention && (
                        <p className="text-xs text-gold/90 mb-3">
                          Duration sets the base price of your tour — please pick one.
                        </p>
                      )}
                      <div className="grid sm:grid-cols-2 gap-3">
                        {items.map((c) => {
                          const isSel = selected.has(c.id);
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => toggle(c.id, cat)}
                              className={`text-left rounded-xl border p-4 transition-all ${
                                isSel
                                  ? "border-gold bg-gold/5 shadow-[0_4px_16px_rgba(215,25,32,0.15)]"
                                  : "border-border bg-white hover:border-gold/50"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="font-semibold text-ink">{c.name}</div>
                                  {c.description && (
                                    <div className="text-xs text-muted-foreground mt-1">
                                      {c.description}
                                    </div>
                                  )}
                                </div>
                                <div className="text-right shrink-0">
                                  <div className="font-display font-bold text-ink">
                                    {c.price_cents === 0
                                      ? "Free"
                                      : `€${(c.price_cents / 100).toFixed(0)}`}
                                  </div>
                                  {isSel && (
                                    <Check className="w-4 h-4 text-gold ml-auto mt-1" />
                                  )}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* Sidebar */}
            <aside className="lg:sticky lg:top-[140px] lg:self-start">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-display text-xl font-bold mb-4">Your Tour</h3>

                {selectedComponents.length === 0 ? (
                  <p className="text-sm text-muted-foreground mb-4">
                    No components selected yet.
                  </p>
                ) : (
                  <ul className="space-y-2 mb-4 text-sm">
                    {selectedComponents.map((c) => (
                      <li key={c.id} className="flex justify-between gap-3">
                        <span className="text-foreground">{c.name}</span>
                        <span className="font-medium text-muted-foreground">
                          {c.price_cents === 0 ? "—" : `€${(c.price_cents / 100).toFixed(0)}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {pickupFee > 0 && (
                  <label className="flex items-start gap-3 mb-3 p-3 rounded-lg border border-border cursor-pointer hover:border-gold/50 transition-colors">
                    <input
                      type="checkbox"
                      checked={pickup}
                      onChange={(e) => setPickup(e.target.checked)}
                      className="mt-1 accent-gold"
                    />
                    <span className="flex-1">
                      <span className="block text-sm text-ink font-medium">Add hotel pickup &amp; drop-off</span>
                      <span className="block text-[11px] text-muted-foreground">We collect you at your hotel and drop you off after the tour.</span>
                    </span>
                    <span className="text-sm font-medium text-ink">+€{pickupFee}</span>
                  </label>
                )}

                <div className="border-t border-border pt-3 mb-5 space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>
                      Private group · {guestsNum} {guestsNum === 1 ? "guest" : "guests"}
                    </span>
                    <span>€{(groupPrice / 100).toFixed(0)}</span>
                  </div>
                  {pickup && pickupFee > 0 && (
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Hotel pickup &amp; drop-off</span>
                      <span>€{pickupFee}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-baseline pt-1">
                    <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      Estimated total for your group
                    </span>
                    <span className="font-display text-2xl font-bold text-gold">
                      €{(total / 100).toFixed(0)}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <input
                    placeholder="Full name *"
                    value={form.customer_name}
                    onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border border-border bg-white text-sm focus:outline-none focus:border-gold"
                  />
                  <input
                    type="email"
                    placeholder="Email *"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border border-border bg-white text-sm focus:outline-none focus:border-gold"
                  />
                  <input
                    placeholder="WhatsApp number (with country code) *"
                    type="tel"
                    inputMode="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border border-border bg-white text-sm focus:outline-none focus:border-gold"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={form.travel_date}
                      onChange={(e) => setForm({ ...form, travel_date: e.target.value })}
                      className="px-3 py-2.5 rounded-lg border border-border bg-white text-sm focus:outline-none focus:border-gold"
                    />
                    <input
                      type="time"
                      value={form.time}
                      onChange={(e) => setForm({ ...form, time: e.target.value })}
                      className="px-3 py-2.5 rounded-lg border border-border bg-white text-sm focus:outline-none focus:border-gold"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <label className="text-sm text-muted-foreground">Guests</label>
                    <input
                      type="number"
                      min={1}
                      max={GROUP_MAX_GUESTS}
                      value={form.guests}
                      onChange={(e) => setForm({ ...form, guests: Number(e.target.value) })}
                      className="w-20 px-3 py-2 rounded-lg border border-border bg-white text-sm text-center focus:outline-none focus:border-gold"
                    />
                  </div>
                  <textarea
                    placeholder="Anything else we should know?"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2.5 rounded-lg border border-border bg-white text-sm focus:outline-none focus:border-gold resize-none"
                  />
                </div>

                <div className="mt-5 space-y-2">
                  {!requirementsMet && (
                    <p className="text-[11px] text-gold text-center mb-1">
                      {!hasVehicle
                        ? "Pick a vehicle to continue"
                        : !hasDuration
                          ? "Pick a duration — it sets the base price"
                          : "Pick at least one destination"}
                    </p>
                  )}


                  <button
                    onClick={() => handleSubmit("request")}
                    disabled={!!busy || !requirementsMet}
                    className="w-full py-3 rounded-full border border-border text-ink text-[12px] font-semibold uppercase tracking-widest hover:bg-accent transition-all disabled:opacity-50 inline-flex items-center justify-center gap-2"
                  >
                    {busy === "request" && <Loader2 className="w-4 h-4 animate-spin" />}
                    Request Quote
                  </button>
                </div>
                <p className="text-[10px] text-muted-foreground mt-3 text-center">
                  Quote requests are confirmed via email within 24 hours.
                </p>
                <div className="mt-3 p-3 bg-gold/5 border border-gold/20 rounded-lg">
                  <p className="text-[11px] leading-relaxed text-body">
                    <span className="text-ink font-medium">Free cancellation</span> up to 24 hours before the tour. Cancellations within 24 hours are non-refundable. If you reschedule and later cancel, refund is calculated from the <span className="text-ink font-medium">original booked date</span>.
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
