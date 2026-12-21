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
  access_token?: string;
  link_viewed_at?: string | null;
  code_revealed_at?: string | null;
};

/** The private web address where the recipient can see their gift card. */
export const giftCardUrl = (token: string) => `${SITE_URL}/gift/${token}`;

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
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), email: z.boolean().default(true) }).parse(d))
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

    const link = voucher.access_token ? giftCardUrl(voucher.access_token) : null;
    const to = voucher.send_to === "recipient" && voucher.recipient_email ? voucher.recipient_email : voucher.buyer_email;
    if (!data.email) return { ok: true, code, sentTo: null as string | null, link, emailed: false };
    const forRecipient = to === voucher.recipient_email;
    const expiry = expires ? new Date(expires).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "—";
    const { sendBrandedEmail } = await import("./email/dispatch.server");
    let emailed = true;
    try {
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
      ctaLabel: "Open the gift card",
      ctaUrl: voucher.access_token ? giftCardUrl(voucher.access_token) : `${SITE_URL}/tours`,
      outro: "The code can be used once, for any tour. Questions? Just reply to this email.",
    });
    } catch {
      // The voucher is issued either way; the private link can be shared instead.
      emailed = false;
    }

    return { ok: true, code, sentTo: to as string | null, link, emailed };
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

/** Public: show one gift card, found only by its long secret link. Returns only what the card shows. */
export const getGiftCard = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token: z.string().regex(/^[a-f0-9]{48}$/) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as never as { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any
    const { data: v } = await db
      .from("gift_vouchers")
      .select("id, amount_cents, buyer_name, recipient_name, message, status, code, expires_at, issued_at, discount_code_id, link_viewed_at, code_revealed_at")
      .eq("access_token", data.token)
      .maybeSingle();
    if (!v || v.status === "requested") return { found: false as const };
    let used = false;
    if (v.discount_code_id) {
      const { data: dc } = await db.from("discount_codes").select("used_count, max_uses, active").eq("id", v.discount_code_id).maybeSingle();
      used = !!dc && dc.max_uses != null && dc.used_count >= dc.max_uses;
    }
    const expired = !!v.expires_at && new Date(v.expires_at).getTime() < Date.now();
    const state = v.status === "cancelled" ? "cancelled" : used ? "used" : expired ? "expired" : "valid";
    if (!v.link_viewed_at) await db.from("gift_vouchers").update({ link_viewed_at: new Date().toISOString() }).eq("id", v.id);
    return {
      found: true as const,
      state: state as "valid" | "used" | "expired" | "cancelled",
      amountCents: v.amount_cents as number,
      recipientName: v.recipient_name as string,
      buyerName: v.buyer_name as string,
      message: (v.message as string | null) ?? null,
      // The code only leaves the server once it has been scratched, and only while it can still be used.
      revealed: !!v.code_revealed_at,
      revealedAt: (v.code_revealed_at as string | null) ?? null,
      code: state === "valid" && v.code_revealed_at ? (v.code as string) : null,
      expiresAt: v.expires_at as string | null,
    };
  });

/** Public: the recipient scratches the card. Records the moment once and returns the code. */
export const revealGiftCode = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token: z.string().regex(/^[a-f0-9]{48}$/) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as never as { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any
    const { data: v } = await db
      .from("gift_vouchers")
      .select("id, status, code, expires_at, discount_code_id, code_revealed_at")
      .eq("access_token", data.token)
      .maybeSingle();
    if (!v || v.status !== "issued" || !v.code) throw new Error("This gift card is not valid.");
    if (v.expires_at && new Date(v.expires_at).getTime() < Date.now()) throw new Error("This gift card has expired.");
    if (v.discount_code_id) {
      const { data: dc } = await db.from("discount_codes").select("used_count, max_uses").eq("id", v.discount_code_id).maybeSingle();
      if (dc && dc.max_uses != null && dc.used_count >= dc.max_uses) throw new Error("This gift card has been used.");
    }
    if (!v.code_revealed_at) await db.from("gift_vouchers").update({ code_revealed_at: new Date().toISOString() }).eq("id", v.id);
    return { code: v.code as string };
  });

/** Admin: make a new secret link; the old one stops working at once. */
export const adminResetGiftLink = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertPermission(context, "discounts.manage");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as never as { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    const { error } = await db.from("gift_vouchers").update({ access_token: token, link_viewed_at: null }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { url: giftCardUrl(token) };
  });

export type GiftCheck =
  | { found: false }
  | {
      found: true;
      state: "valid" | "used" | "expired" | "cancelled" | "not_issued";
      code: string;
      amountCents: number;
      recipientName: string;
      buyerName: string;
      buyerEmail: string;
      issuedAt: string | null;
      expiresAt: string | null;
      scratchedAt: string | null;
      voucherId: string | null;
      usedOn: { at: string; bookingId: string | null; reference: string | null; guest: string | null; tour: string | null; date: string | null } | null;
      markedUsedByHand: boolean;
    };

/** Admin: look up a gift card by its code and say whether it can still be used. */
export const adminCheckGiftCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ code: z.string().trim().min(3).max(40) }).parse(d))
  .handler(async ({ data, context }): Promise<GiftCheck> => {
    await assertPermission(context, "discounts.manage");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as never as { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any
    let code = data.code.toUpperCase().replace(/[^A-Z0-9-]/g, "");
    if (!code.startsWith("GIFT-") && /^[A-Z0-9]{8}$/.test(code)) code = `GIFT-${code}`;

    const { data: v } = await db.from("gift_vouchers").select("*").ilike("code", code).maybeSingle();
    const { data: dc } = await db.from("discount_codes").select("*").ilike("code", code).maybeSingle();
    if (!v && !dc) return { found: false };
    if (!v && dc && !String(dc.description ?? "").startsWith("Gift voucher")) return { found: false };

    const { data: red } = dc
      ? await db.from("discount_redemptions").select("booking_id, created_at").eq("code_id", dc.id).order("created_at", { ascending: false }).limit(1)
      : { data: [] };
    let usedOn: Extract<GiftCheck, { found: true }>["usedOn"] = null;
    if (red?.[0]) {
      const { data: b } = red[0].booking_id
        ? await db.from("bookings").select("id, booking_reference, customer_name, tour_title, travel_date").eq("id", red[0].booking_id).maybeSingle()
        : { data: null };
      usedOn = {
        at: red[0].created_at,
        bookingId: b?.id ?? null,
        reference: b?.booking_reference ?? null,
        guest: b?.customer_name ?? null,
        tour: b?.tour_title ?? null,
        date: b?.travel_date ?? null,
      };
    }
    const used = !!dc && dc.max_uses != null && dc.used_count >= dc.max_uses;
    const expiresAt = (v?.expires_at ?? dc?.expires_at ?? null) as string | null;
    const expired = !!expiresAt && new Date(expiresAt).getTime() < Date.now();
    const state =
      v?.status === "cancelled" || (dc && !dc.active && !used)
        ? "cancelled"
        : v && v.status !== "issued"
          ? "not_issued"
          : used
            ? "used"
            : expired
              ? "expired"
              : "valid";
    return {
      found: true,
      state,
      code: (v?.code ?? dc?.code) as string,
      amountCents: v?.amount_cents ?? Math.round(Number(dc?.value ?? 0) * 100),
      recipientName: v?.recipient_name ?? "—",
      buyerName: v?.buyer_name ?? "—",
      buyerEmail: v?.buyer_email ?? "",
      issuedAt: v?.issued_at ?? dc?.created_at ?? null,
      expiresAt,
      scratchedAt: v?.code_revealed_at ?? null,
      voucherId: v?.id ?? null,
      usedOn,
      markedUsedByHand: used && !usedOn,
    };
  });

/** Admin: the guest used the gift card in person (e.g. paid in the car). The code stops working online. */
export const adminMarkGiftUsed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ code: z.string().trim().min(3).max(40) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertPermission(context, "discounts.manage");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as never as { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any
    const code = data.code.toUpperCase().replace(/[^A-Z0-9-]/g, "");
    const { data: dc } = await db.from("discount_codes").select("id, max_uses, used_count").ilike("code", code).maybeSingle();
    if (!dc) throw new Error("Code not found.");
    const max = dc.max_uses ?? 1;
    const { error } = await db.from("discount_codes").update({ max_uses: max, used_count: Math.max(max, dc.used_count ?? 0) }).eq("id", dc.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
