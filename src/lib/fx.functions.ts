import { createServerFn } from "@tanstack/react-start";

/** Fallback rates (EUR → X) if the free ECB feed can't be reached. */
const FALLBACK: Record<string, number> = { USD: 1.08, GBP: 0.85, CAD: 1.5, AUD: 1.65, CHF: 0.95, INR: 92, JPY: 165 };
let cache: { at: number; rates: Record<string, number> } | null = null;

export const getFxRates = createServerFn({ method: "GET" }).handler(async () => {
  if (cache && Date.now() - cache.at < 12 * 3_600_000) return cache.rates;
  try {
    const res = await fetch("https://api.frankfurter.app/latest?from=EUR&to=USD,GBP,CAD,AUD,CHF,INR,JPY", {
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const json = (await res.json()) as { rates?: Record<string, number> };
      if (json.rates?.USD) {
        cache = { at: Date.now(), rates: { ...FALLBACK, ...json.rates } };
        return cache.rates;
      }
    }
  } catch {
    /* use fallback */
  }
  return FALLBACK;
});
