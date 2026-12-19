/**
 * Password links (reset and team invites) sent through the site's own
 * branded email system instead of Supabase's built-in mailer.
 *
 * Why: Supabase's mailer uses the project's "Site URL" setting (which only
 * the dashboard can change), a generic sender and a tiny hourly limit. Here
 * the link always points at this site and comes from the company domain.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { SITE_URL } from "@/config/site";
import { sendBrandedEmail } from "@/lib/email/dispatch.server";

type LinkKind = "recovery" | "invite";

export async function sendPasswordLink(
  admin: SupabaseClient,
  input: { email: string; kind: LinkKind; fullName?: string | null; brandName?: string | null },
): Promise<{ sent: boolean; userId?: string }> {
  const email = input.email.trim().toLowerCase();
  const redirectTo = `${SITE_URL}/admin/set-password`;

  const { data, error } =
    input.kind === "invite"
      ? await admin.auth.admin.generateLink({
          type: "invite",
          email,
          options: { redirectTo, data: { full_name: input.fullName ?? null } },
        })
      : await admin.auth.admin.generateLink({ type: "recovery", email, options: { redirectTo } });

  // Unknown address on a reset request: say nothing (no account enumeration).
  if (error || !data?.properties?.hashed_token) {
    if (input.kind === "invite") throw new Error(error?.message || "Could not create the invite link.");
    return { sent: false };
  }

  const link =
    `${SITE_URL}/admin/set-password?token_hash=${encodeURIComponent(data.properties.hashed_token)}` +
    `&type=${input.kind}`;

  const invite = input.kind === "invite";
  await sendBrandedEmail(admin as unknown as Parameters<typeof sendBrandedEmail>[0], {
    to: email,
    label: invite ? "team_invite" : "password_reset",
    subject: invite ? "You're invited to the team admin" : "Reset your admin password",
    heading: invite ? "Welcome to the team" : "Reset your password",
    intro: invite
      ? `${input.fullName ? `Hi ${input.fullName}, you` : "You"} have been added to the admin panel. Choose a password to sign in.`
      : "Someone (hopefully you) asked to reset the password for this admin account. Press the button to choose a new one.",
    outro: invite
      ? "The link works once and expires in 24 hours."
      : "The link works once and expires in 1 hour. If you didn't ask for this, ignore this email: your password stays the same.",
    ctaLabel: invite ? "Choose my password" : "Choose a new password",
    ctaUrl: link,
    brandName: input.brandName || undefined,
    idempotencyKey: `${input.kind}:${email}:${data.properties.hashed_token.slice(0, 16)}`,
  });

  return { sent: true, userId: data.user?.id };
}
