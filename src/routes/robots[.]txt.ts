import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { SITE_URL } from "@/config/site";

// Served dynamically so the Sitemap line always matches SITE_DOMAIN in src/config/site.ts.
const DISALLOW = [
  "/admin",
  "/admin/",
  "/booking/",
  "/invoice/",
  "/gift/",
  "/unsubscribe",
  "/email/",
  "/api/",
  "/lovable/",
  "/guide/",
  "/trip/",
  "/tip/",
];

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: async () => {
        const body = [
          "User-agent: *",
          "Allow: /",
          ...DISALLOW.map((p) => `Disallow: ${p}`),
          "",
          `Sitemap: ${SITE_URL}/sitemap.xml`,
          "",
        ].join("\n");
        return new Response(body, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
