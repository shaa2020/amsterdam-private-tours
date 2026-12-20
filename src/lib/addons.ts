/**
 * Optional extras a guest can add to a day tour. Prices are per booking
 * (whole group). The server re-prices from this list, never from the browser.
 */
export type Addon = { id: string; title: string; detail: string; priceCents: number };

export const ADDONS: readonly Addon[] = [
  { id: "child-seats", title: "Child or booster seats", detail: "Tell us the ages in the notes", priceCents: 0 },
  { id: "extra-hour", title: "Extra hour with your driver", detail: "More time at your favourite stop", priceCents: 7500 },
  { id: "cheese-tasting", title: "Cheese tasting at a family farm", detail: "Five Dutch cheeses, for the group", priceCents: 4500 },
  { id: "lunch-booking", title: "Lunch table reserved for you", detail: "At a local favourite; you pay for your meal", priceCents: 0 },
  { id: "celebration", title: "Flowers & bubbles surprise", detail: "For a birthday, anniversary or proposal", priceCents: 7500 },
];

/** Only known ids, each once. */
export function cleanAddonIds(ids: readonly string[] | null | undefined): string[] {
  const known = new Set(ADDONS.map((a) => a.id));
  return Array.from(new Set((ids ?? []).filter((id) => known.has(id))));
}

export function addonsFor(ids: readonly string[] | null | undefined): Addon[] {
  const set = new Set(cleanAddonIds(ids));
  return ADDONS.filter((a) => set.has(a.id));
}

export function addonsTotalCents(ids: readonly string[] | null | undefined): number {
  return addonsFor(ids).reduce((s, a) => s + a.priceCents, 0);
}

/** One line for booking notes and emails. */
export function addonsSummary(ids: readonly string[] | null | undefined): string | null {
  const list = addonsFor(ids);
  if (!list.length) return null;
  return (
    "Extras: " +
    list.map((a) => `${a.title} (${a.priceCents ? `+€${(a.priceCents / 100).toFixed(0)}` : "free"})`).join(", ")
  );
}
