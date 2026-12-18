import { useEffect, useRef } from "react";
import { useRouter } from "@tanstack/react-router";
import { GTM_ID, trackPageView } from "@/lib/analytics";

/** Google Ads conversion ID (e.g. "AW-123…"). Empty = no Google Ads tag. */
export const GOOGLE_ADS_ID: string = import.meta.env.VITE_GOOGLE_ADS_ID ?? "";

/** Google Analytics 4 measurement ID (e.g. "G-ABC…"). Empty = no analytics tag. */
export const GA4_ID: string = import.meta.env.VITE_GA4_ID ?? "";

const gtagFirstId = GA4_ID || GOOGLE_ADS_ID;

export const gtagSrc = gtagFirstId
  ? `https://www.googletagmanager.com/gtag/js?id=${gtagFirstId}`
  : "";

export const gtagInitScript = gtagFirstId
  ? `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${[GA4_ID, GOOGLE_ADS_ID]
      .filter(Boolean)
      .map((id) => `gtag('config','${id}');`)
      .join("")}`
  : "";

/** Inline GTM loader snippet (only rendered when VITE_GTM_ID is configured). */
export const gtmHeadScript = GTM_ID
  ? `(function(w,d,s,l,i){if(w.__gtmLoaded)return;w.__gtmLoaded=true;w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`
  : "";


export function GtmNoScript() {
  if (!GTM_ID) return null;
  return (
    <noscript>
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
        height="0"
        width="0"
        style={{ display: "none", visibility: "hidden" }}
        title="gtm"
      />
    </noscript>
  );
}

/** Fires exactly one page_view per resolved route (including the first load). */
export function GtmPageViews() {
  const router = useRouter();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    const fire = () => {
      const path = window.location.pathname + window.location.search;
      if (lastPath.current === path) return;
      lastPath.current = path;
      trackPageView();
    };
    fire();
    const unsub = router.subscribe("onResolved", fire);
    return () => unsub();
  }, [router]);

  return null;
}
