import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertPermission } from "./roles";
import { SITE_DOMAIN } from "@/config/site";

/** Company mailboxes the admin can write from. All are authenticated in Brevo. */
export const SEND_FROM = ["info", "bookings", "hello"] as const;

/**
 * Sends a personal email from the admin panel, from a company mailbox,
 * in the branded layout. Replies come back to that mailbox (→ owner's Gmail).
 */
export const sendDirectEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        to: z.string().trim().email().max(200),
        subject: z.string().trim().min(1).max(200),
        message: z.string().trim().min(1).max(10000),
        from: z.enum(SEND_FROM).default("info"),
        quote: z.string().max(5000).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertPermission(context, "messages.view");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { sendBrandedEmail } = await import("@/lib/email/dispatch.server");
    const mailbox = `${data.from}@${SITE_DOMAIN}`;

    const res = await sendBrandedEmail(supabaseAdmin as never, {
      to: data.to,
      label: "direct_message",
      subject: data.subject,
      heading: data.subject,
      intro: data.message,
      fromAddress: mailbox,
      replyTo: mailbox,
      quote: data.quote || null,
    });
    if (!res.sent) throw new Error("This address has unsubscribed from our emails.");
    return { ok: true, from: mailbox };
  });
