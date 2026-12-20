import { createFileRoute } from "@tanstack/react-router";

/**
 * Hourly automation (recovery emails, 3-days-to-go, come-back offers,
 * 07:00 morning brief, Monday report). Called by pg_cron with the shared
 * secret in `x-cron-secret`.
 */
export const Route = createFileRoute("/api/public/cron/automation")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const cronSecret = process.env["CRON_SECRET"];
        const serviceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
        const header = request.headers.get("x-cron-secret");
        const bearer = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
        const authorized =
          (!!cronSecret && header === cronSecret) || (!!serviceKey && bearer === serviceKey);
        if (!authorized) return new Response("Unauthorized", { status: 401 });

        const url = new URL(request.url);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { runAutomation } = await import("@/lib/automation.server");
        const result = await runAutomation(supabaseAdmin, {
          forceBrief: url.searchParams.get("brief") === "now",
          forceReport: url.searchParams.get("report") === "now",
        });
        return Response.json({ ok: true, ...result });
      },
    },
  },
});
