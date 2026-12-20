import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getFxRates } from "@/lib/fx.functions";

const SYMBOL: Record<string, string> = { USD: "$", GBP: "£", CAD: "C$", AUD: "A$", CHF: "CHF ", INR: "₹", JPY: "¥" };
const REGION: Record<string, string> = { US: "USD", GB: "GBP", UK: "GBP", IE: "", CA: "CAD", AU: "AUD", CH: "CHF", IN: "INR", JP: "JPY" };

/** Visitor's likely currency from the browser language; Euro-zone visitors get none. */
function guessCurrency(): string {
  try {
    const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const l of langs) {
      const region = l.split("-")[1]?.toUpperCase();
      if (region && region in REGION) return REGION[region];
      if (region && region.length === 2) return "";
    }
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (tz.startsWith("America/")) return "USD";
    if (tz === "Europe/London") return "GBP";
    if (tz.startsWith("Australia/")) return "AUD";
  } catch {
    /* ignore */
  }
  return "USD";
}

/** "≈ $432" next to a euro price, in the visitor's own currency. */
export function LocalPrice({ eur, className = "" }: { eur: number; className?: string }) {
  const [cur, setCur] = useState("");
  useEffect(() => setCur(guessCurrency()), []);
  const { data: rates } = useQuery({
    queryKey: ["fx-rates"],
    queryFn: () => getFxRates(),
    staleTime: 6 * 3_600_000,
    enabled: !!cur,
  });
  if (!cur || !rates?.[cur] || !eur) return null;
  const v = eur * rates[cur];
  const n = cur === "JPY" || cur === "INR" ? Math.round(v).toLocaleString("en-US") : Math.round(v).toLocaleString("en-US");
  return (
    <span className={className || "text-[11px] text-body"} title="Approximate, you pay in euros">
      ≈ {SYMBOL[cur] ?? `${cur} `}
      {n}
    </span>
  );
}
