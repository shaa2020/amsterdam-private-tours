import type { ErrorComponentProps } from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth";
import { LocaleProvider } from "@/lib/i18n/context";
import { LOCALE_HTML_LANG, DEFAULT_LOCALE, hreflangLinks, type Locale } from "@/lib/i18n/core";
import type { LocaleState } from "@/lib/i18n/rewrite";
import { AutoTranslate } from "@/components/site/AutoTranslate";
import { Toaster } from "@/components/ui/sonner";
import { ExitPopup } from "@/components/site/ExitPopup";
import { PromoSlot } from "@/components/promo/PromoSlot";
import { SiteMotion } from "@/components/site/SiteMotion";
import { Nav } from "@/components/site/Nav";
import { Footer } from "@/components/site/Footer";
import { gtmHeadScript, GtmNoScript, GtmPageViews, gtagSrc, gtagInitScript } from "@/components/analytics/Gtm";

import appCss from "../styles.css?url";

import { CITY, CONTACT_EMAIL, COUNTRY_CODE, SITE_URL, WHATSAPP_PHONE, BRAND_NAME } from "@/config/site";
function NotFoundComponent() {
  return (
    <>
    <Nav />
    <div className="flex min-h-[80vh] items-center justify-center bg-paper px-4 pt-[100px] pb-16">
      <div className="max-w-md text-center">
        <p className="eyebrow text-gold mb-3">404 — Wrong turn</p>
        <h1 className="font-display text-4xl md:text-5xl font-bold text-ink leading-tight">
          Lost in Amsterdam?
        </h1>
        <p className="mt-4 text-sm text-body leading-relaxed">
          This page doesn't exist — but the best views in the city are only a short ride away.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
          <Link
            to="/tours"
            className="inline-flex items-center justify-center rounded-full bg-gold px-7 py-3.5 text-[12px] font-semibold uppercase tracking-widest text-white transition-colors hover:bg-ink"
          >
            See our tours →
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-full border border-border px-7 py-3.5 text-[12px] font-semibold uppercase tracking-widest text-ink transition-colors hover:border-gold"
          >
            Back home
          </Link>
        </div>
      </div>
    </div>
    <Footer />
    </>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient; locale: LocaleState }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: `${BRAND_NAME}` },
      {
        name: "description",
        content:
          `${BRAND_NAME} — private day tours from Amsterdam by car. One price per group of up to 6: Zaanse Schans, Volendam, Keukenhof, Delft and more.`,
      },
      { property: "og:site_name", content: `${BRAND_NAME}` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },

      { property: "og:image", content: `${SITE_URL}/social-banner.jpg` },
      { name: "twitter:image", content: `${SITE_URL}/social-banner.jpg` },
      { name: "theme-color", content: "#0a0a0a" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: `${BRAND_NAME}` },
      { name: "google-site-verification", content: "4JQk2KhK0pEZsoCDlJR4Edx0b9W5O2eLIh6Eq4Qvzzk" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Fira+Sans:wght@300;400;500;600;700&family=Poppins:wght@500;600;700&family=Yellowtail&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "icon", type: "image/png", sizes: "192x192", href: "/app-icon-192.png" },
      { rel: "icon", type: "image/png", sizes: "512x512", href: "/app-icon-512.png" },
    ],
    scripts: [
      ...(gtagSrc ? [{ src: gtagSrc, async: true }, { children: gtagInitScript }] : []),
      // Cloudflare Web Analytics: free, cookie-free visitor statistics.
      {
        src: "https://static.cloudflareinsights.com/beacon.min.js",
        defer: true,
        "data-cf-beacon": '{"token": "9a896258ac7f478cb7a304bf03ef2534"}',
      },
      ...(gtmHeadScript ? [{ children: gtmHeadScript }] : []),

      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "TravelAgency",
              "@id": `${SITE_URL}/#org`,
              name: `${BRAND_NAME}`,
              url: `${SITE_URL}`,
              ...(WHATSAPP_PHONE ? { telephone: WHATSAPP_PHONE } : {}),
              email: CONTACT_EMAIL,
              priceRange: "€€",
              address: {
                "@type": "PostalAddress",
                addressLocality: CITY,
                addressCountry: COUNTRY_CODE,
              },
              areaServed: [
                "Amsterdam",
                "Zaanse Schans",
                "Volendam",
                "Marken",
                "Edam",
                "Keukenhof",
                "Giethoorn",
                "Delft",
                "The Hague",
                "Kinderdijk",
                "Netherlands",
              ],
            },
            {
              "@type": "WebSite",
              "@id": `${SITE_URL}/#website`,
              url: `${SITE_URL}`,
              name: `${BRAND_NAME}`,
              publisher: { "@id": `${SITE_URL}/#org` },
              potentialAction: {
                "@type": "SearchAction",
                target: `${SITE_URL}/tours?q={search_term_string}`,
                "query-input": "required name=search_term_string",
              },
            },
          ],
        }),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function useActiveLocale(): Locale {
  const router = useRouter();
  const ctx = router.options.context as { locale?: LocaleState } | undefined;
  return ctx?.locale?.current ?? DEFAULT_LOCALE;
}

function HreflangLinks() {
  const router = useRouter();
  const path = router.state.location.pathname.replace(/\/+$/, "") || "/";
  if (path.startsWith("/admin") || path.startsWith("/api")) return null;
  return (
    <>
      {hreflangLinks(path).map((l) => (
        <link key={l.hrefLang} rel="alternate" hrefLang={l.hrefLang} href={l.href} />
      ))}
    </>
  );
}

function RootShell({ children }: { children: React.ReactNode }) {
  const locale = useActiveLocale();
  return (
    <html lang={LOCALE_HTML_LANG[locale]}>
      <head>
        <HeadContent />
        <HreflangLinks />
      </head>
      <body>
        <GtmNoScript />
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const locale = useActiveLocale();

  return (
    <QueryClientProvider client={queryClient}>
      <LocaleProvider locale={locale}>
      <AutoTranslate />
      <AuthProvider>
        <GtmPageViews />
        <SiteMotion>
          <Outlet />
        </SiteMotion>
        <ExitPopup />
        <PromoSlot placement="overlay" />
        <Toaster />
      </AuthProvider>
      </LocaleProvider>
    </QueryClientProvider>
  );
}
