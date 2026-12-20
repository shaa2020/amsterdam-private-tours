import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertPermission } from "./roles";
import { SITE_URL } from "@/config/site";

/** Voucher values offered on the gift page, in euros. */
export const VOUCHER_AMOUNTS = [150, 250, 450, 650] as const;
export const VOUCHER_MIN = 50;
export const VOUCHER_MAX = 3000;
/** How long an issued voucher stays valid. */
export const VOUCHER_VALID_MONTHS = 24;

const euro = (cents: number) => `€${(cents / 100).toFixed(0)}`;

export type GiftVoucher = {
  id: string;
  amount_cents: number;
  buyer_name: string;
  buyer_email: string;
  recipient_name: string;
  recipient_email: string | null;
  message: string | null;
  send_to: "buyer" | "recipient";
  status: "requested" | "issued" | "cancelled";
  code: string | null;
  expires_at: string | null;
  issued_at: string | null;
  created_at: string;
};

/** Public: a guest asks for a voucher. We confirm payment personally, then issue it. */
export const requestGiftVoucher = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        amount: z.number().int().min(VOUCHER_MIN).max(VOUCHER_MAX),
        buyer_name: z.string().trim().min(1).max(120),
        buyer_email: z.string().trim().email().max(200),
        recipient_name: z.string().trim().min(1).max(120),
        recipient_email: z.string().trim().email().max(200).optional().nullable().or(z.literal("")),
        message: z.string().trim().max(600).optional().nullable(),
        send_to: z.enum(["buyer", "recipient"]).default("buyer"),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as never as {
      from: (t: string) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
    };
    if (data.send_to === "recipient" && !data.recipient_email) {
      throw new Error("Add the recipient's email, or choose to receive the voucher yourself.");
    }

    // Light abuse guard: at most 3 requests per address per hour.
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await db
      .from("gift_vouchers")
      .select("id", { count: "exact", head: true })
      .eq("buyer_email", data.buyer_email.toLowerCase())
      .gte("created_at", since);
    if ((count ?? 0) >= 3) throw new Error("You've sent several requests already. We'll be in touch shortly.");

    const amountCents = data.amount * 100;
    const { data: row, error } = await db
      .from("gift_vouchers")
      .insert({
        amount_cents: amountCents,
        buyer_name: data.buyer_name,
        buyer_email: data.buyer_email.toLowerCase(),
        recipient_name: data.recipient_name,
        recipient_email: data.recipient_email ? data.recipient_email.toLowerCase() : null,
        message: data.message || null,
        send_to: data.send_to,
      })
      .select("id")
      .single();
    if (error || !row) throw new Error("We couldn't save your request. Please try again.");
    const ref = String(row.id).slice(0, 8).toUpperCase();

    const { notifyOwner } = await import("./email/owner-notify.server");
    await notifyOwner(supabaseAdmin as never, {
      subject: `Gift voucher request — ${euro(amountCents)}`,
      heading: "New gift voucher request",
      intro: `${data.buyer_name} would like a ${euro(amountCents)} gift voucher for ${data.recipient_name}. Send them payment details, then issue the voucher in Admin → Gift vouchers.`,
      replyTo: data.buyer_email,
      label: "owner_alert",
      idempotencyKey: `gift-request-${row.id}`,
      rows: [
        { label: "Reference", value: ref },
        { label: "Value", value: euro(amountCents) },
        { label: "From", value: `${data.buyer_name} · ${data.buyer_email}` },
        { label: "For", value: data.recipient_name },
        { label: "Send voucher to", value: data.send_to === "recipient" ? data.recipient_email || "—" : "the buyer" },
      ],
      ctaLabel: "Open gift vouchers",
      ctaUrl: `${SITE_URL}/admin/gift-vouchers`,
    });

    try {
      const { sendBrandedEmail } = await import("./email/dispatch.server");
      await sendBrandedEmail(supabaseAdmin as never, {
        to: data.buyer_email,
        label: "gift_voucher_request",
        idempotencyKey: `gift-request-buyer-${row.id}`,
        subject: `Your gift voucher request — ${ref}`,
        heading: "Thank you for your gift voucher request",
        intro: `We've received your request for a ${euro(amountCents)} QUE Holland gift voucher for ${data.recipient_name}. We'll email you the payment details personally, usually within a few hours. As soon as it's paid, we send the voucher with its personal code.`,
        rows: [
          { label: "Reference", value: ref },
          { label: "Value", value: euro(amountCents) },
          { label: "For", value: data.recipient_name },
          { label: "Valid for", value: `${VOUCHER_VALID_MONTHS} months from the day it's issued` },
        ],
      });
    } catch (err) {
      console.error("Gift voucher request email failed:", err);
    }

    return { ok: true, reference: ref };
  });

/** Admin: list voucher requests and issued vouchers. */
export const adminListGiftVouchers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertPermission(context, "discounts.manage");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await (supabaseAdmin as never as { from: (t: string) => any }) // eslint-disable-line @typescript-eslint/no-explicit-any
      .from("gift_vouchers")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return (data ?? []) as GiftVoucher[];
  });

function newCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return "GIFT-" + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

/** Admin: payment received — create the one-time code and email the voucher. */
export const adminIssueGiftVoucher = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertPermission(context, "discounts.manage");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as never as { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any

    const { data: v } = await db.from("gift_vouchers").select("*").eq("id", data.id).maybeSingle();
    const voucher = v as GiftVoucher | null;
    if (!voucher) throw new Error("Voucher not found.");
    if (voucher.status === "cancelled") throw new Error("This request was cancelled.");

    let code = voucher.code;
    let expires = voucher.expires_at;
    if (voucher.status !== "issued" || !code) {
      const exp = new Date();
      exp.setMonth(exp.getMonth() + VOUCHER_VALID_MONTHS);
      expires = exp.toISOString();
      let created: { id: string } | null = null;
      for (let i = 0; i < 4 && !created; i++) {
        code = newCode();
        const { data: dc } = await db
          .from("discount_codes")
          .insert({
            code,
            description: `Gift voucher ${euro(voucher.amount_cents)} for ${voucher.recipient_name}`,
            discount_type: "fixed",
            value: Math.round(voucher.amount_cents / 100),
            min_guests: 1,
            max_uses: 1,
            used_count: 0,
            expires_at: expires,
            active: true,
          })
          .select("id")
          .single();
        created = dc;
      }
      if (!created) throw new Error("Could not create the voucher code. Please try again.");
      const { error } = await db
        .from("gift_vouchers")
        .update({ status: "issued", code, discount_code_id: created.id, expires_at: expires, issued_at: new Date().toISOString() })
        .eq("id", voucher.id);
      if (error) throw new Error(error.message);
    }

    const to = voucher.send_to === "recipient" && voucher.recipient_email ? voucher.recipient_email : voucher.buyer_email;
    const forRecipient = to === voucher.recipient_email;
    const expiry = expires ? new Date(expires).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "—";
    const { sendBrandedEmail } = await import("./email/dispatch.server");
    await sendBrandedEmail(supabaseAdmin as never, {
      to,
      label: "gift_voucher",
      idempotencyKey: `gift-issued-${voucher.id}-${Date.now()}`,
      subject: forRecipient
        ? `${voucher.buyer_name} sent you a private day tour in Holland`
        : `Your QUE Holland gift voucher for ${voucher.recipient_name}`,
      heading: forRecipient ? `A gift for you, ${voucher.recipient_name}` : `Your gift voucher is ready`,
      intro: forRecipient
        ? `${voucher.buyer_name} has given you a ${euro(voucher.amount_cents)} gift voucher for a private day tour with QUE Holland: windmills, tulips, canals or a village without roads, with your own car and driver.`
        : `Here is the ${euro(voucher.amount_cents)} gift voucher for ${voucher.recipient_name}. Forward this email or print it and hand it over.`,
      rows: [
        ...(voucher.message ? [{ label: `Message from ${voucher.buyer_name}`, value: voucher.message }] : []),
        { label: "Voucher code", value: code ?? "—" },
        { label: "Value", value: euro(voucher.amount_cents) },
        { label: "Valid until", value: expiry },
        { label: "How to use", value: "Choose a tour and date, then enter the code in the Promo code box when booking." },
      ],
      ctaLabel: "Choose a tour",
      ctaUrl: `${SITE_URL}/tours`,
      outro: "The code can be used once, for any tour. Questions? Just reply to this email.",
    });

    return { ok: true, code, sentTo: to };
  });

/** Admin: drop a request that was never paid. */
export const adminCancelGiftVoucher = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertPermission(context, "discounts.manage");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as never as { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any
    const { data: v } = await db.from("gift_vouchers").select("status, discount_code_id").eq("id", data.id).maybeSingle();
    if (v?.discount_code_id) await db.from("discount_codes").update({ active: false }).eq("id", v.discount_code_id);
    await db.from("gift_vouchers").update({ status: "cancelled" }).eq("id", data.id);
    return { ok: true };
  });
