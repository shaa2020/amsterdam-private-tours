import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, ChevronDown, Check, X, Minus, TrendingUp, TrendingDown, Target, Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell, AdminCard } from "@/components/admin/AdminShell";
import {
  ACTIONS,
  FEATURES,
  RESEARCHED_ON,
  STRENGTHS,
  TOURS,
  type TourComparison,
  type Verdict,
} from "@/lib/market-research";

export const Route = createFileRoute("/admin/market")({
  component: MarketPage,
  head: () => ({ meta: [{ title: "Price comparison · Admin" }] }),
});

const VERDICT: Record<Verdict, { label: string; cls: string; Icon: typeof TrendingUp }> = {
  raise: { label: "Room to raise", cls: "bg-ink text-white", Icon: TrendingUp },
  good: { label: "Well priced", cls: "bg-[#f1f1f0] text-ink", Icon: Target },
  watch: { label: "Mid-market", cls: "border border-black/15 text-ink", Icon: Eye },
  lower: { label: "Above market", cls: "bg-primary text-white", Icon: TrendingDown },
};

const eur = (n: number) => `€${Math.round(n).toLocaleString("en-GB")}`;

function useOurPrices() {
  return useQuery({
    queryKey: ["admin-market", "our-prices"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tours")
        .select("id, slug, title, price_from, sale_price, published");
      if (error) throw error;
      const map: Record<string, { id: string; price: number; published: boolean }> = {};
      for (const t of data ?? []) {
        const sale = Number(t.sale_price) || 0;
        const base = Number(t.price_from) || 0;
        map[t.slug] = { id: t.id, price: sale > 0 && sale < base ? sale : base, published: !!t.published };
      }
      return map;
    },
  });
}

function PositionBar({ low, high, ours, suggested }: { low: number; high: number; ours: number | null; suggested: number | null }) {
  const vals = [low, high, ours ?? low, suggested ?? low];
  const min = Math.min(...vals) * 0.85;
  const max = Math.max(...vals) * 1.08;
  const pos = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  return (
    <div className="relative h-7 w-full min-w-[140px]" aria-hidden="true">
      <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-black/[0.07]" />
      <div
        className="absolute top-1/2 h-2.5 -translate-y-1/2 rounded-full bg-black/25"
        style={{ left: pos(low), width: `calc(${pos(high)} - ${pos(low)})` }}
      />
      {suggested != null && (
        <div
          className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-ink bg-white"
          style={{ left: pos(suggested) }}
          title={`Suggested ${eur(suggested)}`}
        />
      )}
      {ours != null && (
        <div
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary shadow"
          style={{ left: pos(ours) }}
          title={`Your price ${eur(ours)}`}
        />
      )}
    </div>
  );
}

function TourRow({ t, ours, tourId }: { t: TourComparison; ours: number | null; tourId?: string }) {
  const [open, setOpen] = useState(false);
  const v = VERDICT[t.verdict];
  return (
    <li className="rounded-2xl border border-black/[0.07] bg-white">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 p-4 text-left md:grid-cols-[minmax(0,1.3fr)_90px_120px_minmax(0,1.4fr)_130px_24px]"
      >
        <div className="min-w-0">
          <p className="font-semibold text-foreground leading-snug">{t.label}</p>
          <p className="text-xs text-muted-foreground">{t.length}</p>
        </div>
        <div className="text-right md:text-left">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground md:hidden">You</p>
          <p className="font-display text-lg font-bold tabular-nums">{ours != null ? eur(ours) : "—"}</p>
        </div>
        <p className="hidden text-sm tabular-nums text-muted-foreground md:block">
          {eur(t.marketLow)}–{eur(t.marketHigh)}
        </p>
        <div className="col-span-2 md:col-span-1">
          <PositionBar low={t.marketLow} high={t.marketHigh} ours={ours} suggested={t.suggested} />
          <p className="mt-0.5 text-[11px] text-muted-foreground md:hidden">
            Market {eur(t.marketLow)}–{eur(t.marketHigh)}
            {t.suggested != null && <> · try <b className="text-ink">{eur(t.suggested)}</b></>}
          </p>
        </div>
        <div className="flex items-center gap-2 md:block">
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${v.cls}`}>
            <v.Icon className="h-3.5 w-3.5" /> {v.label}
          </span>
          {t.suggested != null && (
            <p className="hidden text-[11px] text-muted-foreground md:mt-1 md:block">
              Try <b className="text-ink">{eur(t.suggested)}</b>
            </p>
          )}
        </div>
        <ChevronDown className={`h-4 w-4 justify-self-end text-muted-foreground transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="border-t border-border px-4 pb-4 pt-3">
          <p className="rounded-xl bg-[#f6f6f5] p-3 text-sm leading-relaxed text-foreground">{t.advice}</p>
          <ul className="mt-3 divide-y divide-border">
            {t.competitors.map((c) => (
              <li key={c.name + c.price} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-2.5">
                <div className="min-w-0 flex-1">
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-foreground hover:text-primary"
                  >
                    {c.name} <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                  <p className="text-xs text-muted-foreground">
                    {c.kind} · {c.note}
                  </p>
                </div>
                <p className="text-sm font-semibold tabular-nums">{c.price}</p>
              </li>
            ))}
          </ul>
          {tourId && (
            <Link
              to="/admin/tours/$id"
              params={{ id: tourId }}
              search={{}}
              hash="tour-options-manager"
              className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-ink px-3 py-2 text-xs font-semibold text-white"
            >
              Change this tour's prices
            </Link>
          )}
        </div>
      )}
    </li>
  );
}

function Cell({ v, mine }: { v: string; mine?: boolean }) {
  const yes = /^yes/i.test(v);
  const no = /^(no|none|not yet)/i.test(v);
  return (
    <span className={`inline-flex items-start gap-1.5 ${mine ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
      {yes ? (
        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink" />
      ) : no ? (
        <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
      ) : (
        <Minus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-black/25" />
      )}
      <span>{v}</span>
    </span>
  );
}

function MarketPage() {
  const prices = useOurPrices();
  const rows = useMemo(
    () => TOURS.map((t) => ({ t, ours: prices.data?.[t.slug]?.price ?? null, id: prices.data?.[t.slug]?.id })),
    [prices.data],
  );
  const counts = useMemo(() => {
    const c = { raise: 0, good: 0, watch: 0, lower: 0 } as Record<Verdict, number>;
    for (const t of TOURS) c[t.verdict] += 1;
    return c;
  }, []);

  return (
    <AdminShell requires="tours.manage">
      <div className="mb-6">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">Market</p>
        <h1 className="font-display text-[28px] font-bold leading-tight md:text-[34px]">Price comparison</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Your group prices against private-tour companies in the Netherlands, what they offer that you don't, and what to
          change. Researched {RESEARCHED_ON} from public listings. Your own prices are live.
        </p>
      </div>

      {/* Summary */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(["raise", "good", "watch", "lower"] as Verdict[]).map((k) => {
          const v = VERDICT[k];
          return (
            <div key={k} className="rounded-2xl border border-black/[0.06] bg-white p-4">
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${v.cls}`}>
                <v.Icon className="h-3.5 w-3.5" /> {v.label}
              </span>
              <p className="mt-3 font-display text-3xl font-bold tabular-nums">{counts[k]}</p>
              <p className="text-xs text-muted-foreground">tour{counts[k] === 1 ? "" : "s"}</p>
            </div>
          );
        })}
      </div>

      {/* Prices */}
      <section className="mb-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold">Prices, tour by tour</h2>
            <p className="text-xs text-muted-foreground">Tap a tour to see each competitor, their price and our advice.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-primary" /> Your price</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-5 rounded-full bg-black/25" /> Market range</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-full border-2 border-dashed border-ink" /> Suggested</span>
          </div>
        </div>
        <div className="hidden grid-cols-[minmax(0,1.3fr)_90px_120px_minmax(0,1.4fr)_130px_24px] gap-x-4 px-4 pb-2 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground md:grid">
          <span>Tour</span><span>You</span><span>Market</span><span>Where you sit</span><span>Verdict</span><span />
        </div>
        <ul className="space-y-2.5">
          {rows.map(({ t, ours, id }) => (
            <TourRow key={t.slug} t={t} ours={ours} tourId={id} />
          ))}
        </ul>
        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
          Marketplace prices are copied as listed (often in dollars, sometimes per person or "from"), so they are a guide, not
          an exact match. All competitor prices are per group unless the line says otherwise.
        </p>
      </section>

      {/* Features */}
      <section className="mb-8">
        <h2 className="font-display text-xl font-bold">What they offer, and what you offer</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          Driver-only: Ride Holland, Amstelcab. Marketplaces: GetYourGuide, Viator, Tripadvisor. Premium: Amsterdam Experiences.
        </p>
        <AdminCard className="overflow-x-auto p-0">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="p-3 pl-4">Feature</th>
                <th className="bg-ink p-3 text-white">QUE Holland</th>
                <th className="p-3">Driver-only firms</th>
                <th className="p-3">Marketplaces</th>
                <th className="p-3">Premium guides</th>
              </tr>
            </thead>
            <tbody>
              {FEATURES.map((f) => (
                <tr key={f.feature} className="border-b border-border last:border-0 align-top">
                  <td className="p-3 pl-4 font-medium text-foreground">
                    {f.feature}
                    {f.edge === "them" && (
                      <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">Gap</span>
                    )}
                    {f.edge === "us" && (
                      <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold text-white">Your edge</span>
                    )}
                  </td>
                  <td className="bg-black/[0.03] p-3"><Cell v={f.us} mine /></td>
                  <td className="p-3"><Cell v={f.driverOnly} /></td>
                  <td className="p-3"><Cell v={f.marketplace} /></td>
                  <td className="p-3"><Cell v={f.premium} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </AdminCard>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <section>
          <h2 className="mb-3 font-display text-xl font-bold">Where you win</h2>
          <AdminCard className="p-5">
            <ul className="space-y-3">
              {STRENGTHS.map((s) => (
                <li key={s} className="flex gap-3 text-sm leading-relaxed">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-ink text-white">
                    <Check className="h-3 w-3" />
                  </span>
                  {s}
                </li>
              ))}
            </ul>
          </AdminCard>
        </section>

        <section>
          <h2 className="mb-3 font-display text-xl font-bold">What to add or change</h2>
          <ol className="space-y-2.5">
            {ACTIONS.map((a, i) => (
              <li key={a.title} className="rounded-2xl border border-black/[0.07] bg-white p-4">
                <div className="flex items-start gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary font-display text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-foreground">{a.title}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                          a.impact === "High" ? "bg-ink text-white" : "border border-black/15 text-muted-foreground"
                        }`}
                      >
                        {a.impact} impact
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{a.why}</p>
                    <p className="mt-1.5 text-sm text-foreground"><b className="font-semibold">How:</b> {a.how}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </AdminShell>
  );
}
