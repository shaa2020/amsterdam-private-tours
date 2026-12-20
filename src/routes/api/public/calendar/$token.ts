import { createFileRoute } from "@tanstack/react-router";

import { BRAND_NAME, SITE_URL, TIMEZONE } from "@/config/site";
import { parseNotes } from "@/lib/booking-notes";

/**
 * Private calendar feed (iCalendar). The owner subscribes to this URL in
 * Google Calendar or the iPhone Calendar app; bookings appear automatically.
 * The token in the URL is the only key, so it must stay private.
 */
function esc(v: string) {
  return v.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (m) => `\\${m}`);
}

function fold(line: string) {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 74) {
    out.push(rest.slice(0, 74));
    rest = ` ${rest.slice(74)}`;
  }
  out.push(rest);
  return out.join("\r\n");
}

function stamp(d: Date) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export const Route = createFileRoute("/api/public/calendar/$token")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const token = String(params.token || "").replace(/\.ics$/i, "");
        if (!/^[a-f0-9]{24,}$/i.test(token)) return new Response("Not found", { status: 404 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: s } = await supabaseAdmin
          .from("site_settings")
          .select("calendar_feed_token")
          .eq("id", true)
          .maybeSingle();
        const expected = String((s as { calendar_feed_token?: string } | null)?.calendar_feed_token || "");
        if (!expected || expected !== token) return new Response("Not found", { status: 404 });

        const from = new Date(Date.now() - 60 * 86_400_000).toISOString().slice(0, 10);
        const { data: rows } = await supabaseAdmin
          .from("bookings")
          .select(
            "id,booking_reference,tour_title,customer_name,email,phone,travel_date,travel_time,guests,status,notes,option_duration_minutes,option_duration_label,pickup_type,pickup_place_name,pickup_address,meetup_point_name,meetup_point_address",
          )
          .gte("travel_date", from)
          .in("status", ["new", "quoted", "confirmed", "done"])
          .order("travel_date", { ascending: true })
          .limit(1000);

        const now = stamp(new Date());
        const lines = [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          `PRODID:-//${BRAND_NAME}//Bookings//EN`,
          "CALSCALE:GREGORIAN",
          "METHOD:PUBLISH",
          `X-WR-CALNAME:${esc(`${BRAND_NAME} bookings`)}`,
          `X-WR-TIMEZONE:${TIMEZONE}`,
          "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
          "X-PUBLISHED-TTL:PT1H",
        ];
        for (const b of (rows ?? []) as any[]) {
          if (!b.travel_date) continue;
          const day = String(b.travel_date).replace(/-/g, "");
          const where =
            b.pickup_type === "hotel"
              ? [b.pickup_place_name, b.pickup_address].filter(Boolean).join(", ")
              : [b.meetup_point_name, b.meetup_point_address].filter(Boolean).join(", ");
          const pending = b.status === "new" || b.status === "quoted";
          const summary = `${pending ? "[Request] " : ""}${b.tour_title || "Tour"} · ${b.customer_name || ""} (${b.guests ?? "?"})`;
          const n = parseNotes(b.notes ?? null);
          const desc = [
            `Guest: ${b.customer_name || "-"}`,
            `Phone: ${b.phone || "-"}`,
            `Email: ${b.email || "-"}`,
            `Guests: ${b.guests ?? "-"}`,
            b.option_duration_label ? `Duration: ${b.option_duration_label}` : "",
            `Status: ${b.status}`,
            n.extras.length ? `Extras: ${n.extras.join(", ")}` : "",
            n.guestNote ? `Guest note: ${n.guestNote}` : "",
            `${SITE_URL}/admin/bookings`,
          ]
            .filter(Boolean)
            .join("\n");
          lines.push("BEGIN:VEVENT");
          lines.push(`UID:${b.id}@${new URL(SITE_URL).host}`);
          lines.push(`DTSTAMP:${now}`);
          if (b.travel_time) {
            const [h, m] = String(b.travel_time).split(":").map(Number);
            const mins = Number(b.option_duration_minutes) || 480;
            const startMin = h * 60 + (m || 0);
            const endMin = Math.min(startMin + mins, 23 * 60 + 59);
            const t = (x: number) => `${String(Math.floor(x / 60)).padStart(2, "0")}${String(x % 60).padStart(2, "0")}00`;
            lines.push(`DTSTART;TZID=${TIMEZONE}:${day}T${t(startMin)}`);
            lines.push(`DTEND;TZID=${TIMEZONE}:${day}T${t(endMin)}`);
          } else {
            lines.push(`DTSTART;VALUE=DATE:${day}`);
          }
          lines.push(fold(`SUMMARY:${esc(summary)}`));
          if (where) lines.push(fold(`LOCATION:${esc(where)}`));
          lines.push(fold(`DESCRIPTION:${esc(desc)}`));
          lines.push(`STATUS:${pending ? "TENTATIVE" : "CONFIRMED"}`);
          lines.push("END:VEVENT");
        }
        lines.push("END:VCALENDAR");
        return new Response(lines.join("\r\n") + "\r\n", {
          headers: {
            "content-type": "text/calendar; charset=utf-8",
            "cache-control": "private, max-age=300",
            "x-robots-tag": "noindex",
          },
        });
      },
    },
  },
});
