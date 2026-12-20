import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { LOCALES, LOCALE_HTML_LANG, localePath } from "@/lib/i18n/core";

import { SITE_URL } from "@/config/site";
const BASE_URL = `${SITE_URL}`;

interface SitemapEntry {
  path: string;
  changefreq?: "weekly" | "monthly" | "yearly";
  priority?: string;
  lastmod?: string;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const { fetchPublishedTours, fetchPublishedBlogPosts } = await import("@/lib/cms.server");
        const { fetchPublishedGuideSlugs, fetchGuideCategories } = await import(
          "@/lib/travel-guide.server"
        );

        const { fetchPublishedDestinations } = await import("@/lib/destinations.server");

        const [tours, blogPosts, guides, guideCategories, destinations] = await Promise.all([
          fetchPublishedTours(),
          fetchPublishedBlogPosts(),
          fetchPublishedGuideSlugs(),
          fetchGuideCategories(),
          fetchPublishedDestinations(),
        ]);


        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0" },
          { path: "/tours", changefreq: "weekly", priority: "0.9" },
          { path: "/destinations", changefreq: "weekly", priority: "0.8" },
          { path: "/book-a-tour", changefreq: "weekly", priority: "0.9" },
          { path: "/amsterdam-private-tours", changefreq: "weekly", priority: "0.9" },
          { path: "/zaanse-schans-private-tours", changefreq: "weekly", priority: "0.9" },
          { path: "/volendam-marken-private-tours", changefreq: "monthly", priority: "0.8" },
          { path: "/keukenhof-tulip-tours", changefreq: "monthly", priority: "0.8" },
          { path: "/amsterdam-cruise-port-tours", changefreq: "weekly", priority: "0.9" },
          { path: "/schiphol-layover-tours", changefreq: "monthly", priority: "0.8" },
          { path: "/family-private-tours-amsterdam", changefreq: "monthly", priority: "0.8" },
          { path: "/proposal-anniversary-tours", changefreq: "monthly", priority: "0.7" },
          { path: "/easy-pace-tours-reduced-mobility", changefreq: "monthly", priority: "0.7" },
          { path: "/book-direct", changefreq: "monthly", priority: "0.9" },
          { path: "/build-your-own-tour", changefreq: "weekly", priority: "0.9" },
          { path: "/journal", changefreq: "weekly", priority: "0.8" },
          { path: "/amsterdam-guide", changefreq: "weekly", priority: "0.9" },
          { path: "/about", changefreq: "monthly", priority: "0.7" },
          { path: "/faq", changefreq: "monthly", priority: "0.7" },
          { path: "/tours/custom", changefreq: "monthly", priority: "0.8" },
          { path: "/tours/pricing-guide", changefreq: "monthly", priority: "0.8" },
          { path: "/contact", changefreq: "monthly", priority: "0.7" },
          { path: "/reviews", changefreq: "weekly", priority: "0.8" },
          { path: "/privacy", changefreq: "yearly", priority: "0.3" },
          { path: "/terms", changefreq: "yearly", priority: "0.3" },
          { path: "/cookies", changefreq: "yearly", priority: "0.3" },
          ...destinations.map((d) => ({
            path: `/destinations/${d.slug}`,
            changefreq: "monthly" as const,
            priority: "0.8",
            lastmod: formatDate(d.updated_at),
          })),
          ...tours
            .filter((t) => !(t as { noindex?: boolean | null }).noindex)
            .map((t) => ({
              path: `/tours/${t.slug}`,
              changefreq: "monthly" as const,
              priority: "0.8",
            })),
          ...guideCategories.map((c) => ({
            path: `/amsterdam-guide/category/${c.slug}`,
            changefreq: "weekly" as const,
            priority: "0.7",
          })),
          ...guides.map((g) => ({
            path: `/amsterdam-guide/${g.slug}`,
            changefreq: "monthly" as const,
            priority: "0.8",
            lastmod: formatDate(g.content_updated_at ?? g.updated_at),
          })),
          ...blogPosts
            .filter((p) => !(p as { noindex?: boolean | null }).noindex)
            .map((p) => ({
            path: `/journal/${p.slug}`,
            changefreq: "monthly" as const,
            priority: "0.7",
            lastmod: formatDate(p.published_at),
            })),
        ];

        // Each page exists in every supported locale: list them all
        // and cross-link them with hreflang alternates.
        const alternates = (path: string) =>
          [
            ...LOCALES.map(
              (l) =>
                `    <xhtml:link rel="alternate" hreflang="${LOCALE_HTML_LANG[l]}" href="${BASE_URL}${localePath(l, path)}"/>`,
            ),
            `    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE_URL}${path}"/>`,
          ].join("\n");

        const urls = entries.flatMap((e) =>
          LOCALES.map((locale) =>
            [
              `  <url>`,
              `    <loc>${BASE_URL}${localePath(locale, e.path)}</loc>`,
              alternates(e.path),
              e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
              e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
              e.priority ? `    <priority>${e.priority}</priority>` : null,
              `  </url>`,
            ]
              .filter(Boolean)
              .join("\n"),
          ),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});

function formatDate(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  if (isNaN(d.getTime())) return undefined;
  return d.toISOString().split("T")[0];
}

