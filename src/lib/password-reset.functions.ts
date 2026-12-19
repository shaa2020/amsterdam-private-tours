import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/**
 * Public "forgot password" for the admin login. Always answers ok so the
 * form never reveals which addresses have an account. Max 3 requests per
 * address per hour.
 */
export const requestPasswordReset = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ email: z.string().trim().email().max(200) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { sendPasswordLink } = await import("./auth-links.server");
    const email = data.email.toLowerCase();

    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count } = await supabaseAdmin
      .from("email_send_log")
      .select("id", { count: "exact", head: true })
      .eq("recipient_email", email)
      .eq("template_name", "password_reset")
      .gte("created_at", since);
    if ((count ?? 0) >= 3) return { ok: true };

    try {
      await sendPasswordLink(supabaseAdmin, { email, kind: "recovery" });
    } catch (e) {
      console.error("password reset failed", e);
    }
    return { ok: true };
  });
