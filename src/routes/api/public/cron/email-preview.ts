import { createFileRoute } from "@tanstack/react-router";

/**
 * TEMPORARY: sends every booking email template for one booking, so the owner
 * can see them all. Protected by CRON_SECRET. Removed after the test.
 */
const KEYS = [
  "booking_received",
  "booking_confirmation",
  "payment_request",
  "tour_reminder",
  "booking_updated",
  "booking_cancelled",
  "refund_issued",
  "invoice",
  "review_request",
  "custom_message",
];

export const Route = createFileRoute("/api/public/cron/email-preview")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const cronSecret = process.env["CRON_SECRET"];
        if (!cronSecret || request.headers.get("x-cron-secret") !== cronSecret)
          return new Response("Unauthorized", { status: 401 });
        const { bookingId, keys } = (await request.json().catch(() => ({}))) as { bookingId?: string; keys?: string[] };
        if (!bookingId) return Response.json({ error: "bookingId required" }, { status: 400 });

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { sendBookingEmail, BOOKING_SELECT } = await import("@/lib/bookings-admin.server");
        const { data: booking } = await supabaseAdmin
          .from("bookings")
          .select(BOOKING_SELECT)
          .eq("id", bookingId)
          .single();
        if (!booking || (booking as { source?: string }).source !== "email-test")
          return Response.json({ error: "test booking not found" }, { status: 404 });

        const results: Record<string, unknown> = {};
        for (const key of keys?.length ? keys : KEYS) {
          try {
            const overrides =
              key === "custom_message"
                ? {
                    intro:
                      "Hi {{customer_name}},\n\nJust a quick note from our team: your driver today is Jan, in a black Mercedes V-Class. He will message you on WhatsApp when he is 10 minutes away.\n\nSee you soon!",
                  }
                : {};
            const r = await sendBookingEmail(
              supabaseAdmin,
              { ...(booking as object), refund_cents: key === "refund_issued" ? 54900 : null } as never,
              key,
              overrides,
            );
            results[key] = r.sent;
          } catch (e) {
            results[key] = String(e instanceof Error ? e.message : e).slice(0, 200);
          }
        }
        return Response.json({ ok: true, results });
      },
    },
  },
});
