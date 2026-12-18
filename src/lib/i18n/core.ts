import { SITE_URL } from "@/config/site";
/** Every language the code knows about. */
export const SUPPORTED_LOCALES = ["en", "nl", "de"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

/**
 * Languages that are LIVE on the site (URL prefixes, switcher, sitemap, hreflang).
 * Dutch and German switch on by adding them here AFTER the translation scripts
 * have run — see AMSTERDAM-SETUP.md, "Turn on Dutch and German":
 *   export const LOCALES: readonly Locale[] = ["en", "nl", "de"];
 */
export const LOCALES: readonly Locale[] = ["en"];
export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "EN",
  nl: "NL",
  de: "DE",
};

/** html lang values for each locale */
export const LOCALE_HTML_LANG: Record<Locale, string> = {
  en: "en",
  nl: "nl",
  de: "de",
};

export function isLocale(v: string | undefined | null): v is Locale {
  return !!v && (LOCALES as readonly string[]).includes(v);
}

/** Parse a pathname into { locale, path } where path has no locale prefix. */
export function splitLocalePath(
  pathname: string,
): { locale: Locale; path: string } {
  const clean = pathname.replace(/\/+$/, "") || "/";
  const [, first, ...rest] = clean.split("/");
  if (isLocale(first) && first !== DEFAULT_LOCALE) {
    const path = "/" + rest.join("/");
    return { locale: first, path: path === "/" ? "/" : path.replace(/\/+$/, "") };
  }
  return { locale: DEFAULT_LOCALE, path: clean };
}

/** Prefix a site path with the locale prefix (English paths stay unprefixed). */
export function localePath(locale: Locale, path: string): string {
  const p = path === "" ? "/" : path.startsWith("/") ? path : `/${path}`;
  if (locale === DEFAULT_LOCALE) return p;
  return p === "/" ? `/${locale}` : `/${locale}${p}`;
}

export const SITE_ORIGIN = `${SITE_URL}`;

/** hreflang link alternates for a locale-neutral site path. */
export function hreflangLinks(path: string) {
  return [
    ...LOCALES.map((locale) => ({
      rel: "alternate" as const,
      hrefLang: LOCALE_HTML_LANG[locale],
      href: `${SITE_ORIGIN}${localePath(locale, path)}`,
    })),
    {
      rel: "alternate" as const,
      hrefLang: "x-default",
      href: `${SITE_ORIGIN}${path}`,
    },
  ];
}
