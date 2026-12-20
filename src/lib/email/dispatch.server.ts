import * as React from "react";
import { render } from "@react-email/render";
import BookingNotice from "@/lib/email-templates/booking-notice";
import { fromHeader, REPLY_TO } from "./mailboxes";
import { getOrCreateUnsubscribeToken } from "./unsubscribe-token.server";

import {
  EMAIL_SENDER_DOMAIN,
  SITE_URL,
  BRAND_NAME,
  CONTACT_EMAIL,
  CONTACT_PHONE,
  WHATSAPP_PHONE,
  LEGAL_LINE,
  GROUP_MAX_GUESTS,
} from "@/config/site";
const SITE_NAME = `${BRAND_NAME}`;
const SENDER_DOMAIN = EMAIL_SENDER_DOMAIN;

export type EmailRow = { label: string; value: string };

export type BookingRecord = {
  id: string;
  tour_title: string | null;
  customer_name: string;
  email: string;
  phone: string | null;
  travel_date: string | null;
  travel_time?: string | null;
  option_duration_label?: string | null;
  guests: number;
  total_estimate: number | null;
  amount_total: number | null;
  refund_cents?: number | null;
  status: string;
  payment_status: string | null;
  notes: string | null;
  booking_reference?: string | null;
  pickup_place_name?: string | null;
  pickup_address?: string | null;
  meetup_point_name?: string | null;
  meetup_point_address?: string | null;
};

/** Placeholder values from site config ("+31 20 000 0000", "KvK 00000000") never go into emails. */
const isPlaceholder = (v?: string | null) => !v || /0{4,}/.test(v.replace(/\D/g, ""));

/** Label above the heading of each email, keyed by template / label. */
const EYEBROWS: Record<string, string> = {
  booking_received: "Request received",
  direct_message: "Message",
  password_reset: "Account",
  team_invite: "Team invite",
  booking_confirmation: "Booking confirmed",
  payment_request: "Payment",
  tour_reminder: "See you tomorrow",
  booking_updated: "Booking updated",
  booking_cancelled: "Booking cancelled",
  refund_issued: "Refund issued",
  invoice: "Invoice",
  review_request: "Thank you",
  custom_message: "Message from our team",
  owner_alert: "New activity",
  gift_voucher_request: "Gift voucher",
  gift_voucher: "A gift for you",
  booking_recovery: "Your booking",
  pretrip_info: "3 days to go",
  comeback_offer: "Welcome back",
  owner_brief: "Today's tours",
  owner_report: "Weekly report",
};

export function bookingRef(id: string, reference?: string | null) {
  return (reference || id.slice(0, 8)).toUpperCase();
}

function money(cents: number | null | undefined) {
  if (cents == null) return "—";
  return `€${(cents / 100).toFixed(2)}`;
}

export function bookingRows(b: BookingRecord): EmailRow[] {
  const rows: EmailRow[] = [{ label: "Booking reference", value: bookingRef(b.id, b.booking_reference) }];
  if (b.tour_title) rows.push({ label: "Tour", value: b.tour_title });
  if (b.customer_name) rows.push({ label: "Lead guest", value: b.customer_name });
  if (b.travel_date) {
    const d = new Date(b.travel_date);
    rows.push({
      label: "Date",
      value: d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    });
  }
  if (b.travel_time) rows.push({ label: "Pickup time", value: b.travel_time.slice(0, 5) });
  if (b.option_duration_label) rows.push({ label: "Duration", value: b.option_duration_label });
  const pickup = [b.pickup_place_name || b.meetup_point_name, b.pickup_address || b.meetup_point_address]
    .filter(Boolean)
    .join(", ");
  if (pickup) rows.push({ label: "Pickup", value: pickup });
  rows.push({
    label: "Guests",
    value: `${b.guests} · private ${b.guests <= 4 ? "car" : "van"}`,
  });
  const totalCents =
    b.amount_total != null
      ? b.amount_total
      : b.total_estimate != null
        ? b.total_estimate * 100
        : null;
  if (totalCents != null)
    rows.push({ label: `Total (whole group, up to ${GROUP_MAX_GUESTS})`, value: money(totalCents) });
  if (b.refund_cents) rows.push({ label: "Refunded", value: money(b.refund_cents) });
  return rows;
}

export function fillPlaceholders(text: string, vars: Record<string, string>) {
  return (text || "").replace(/\{\{\s*(\w+)\s*\}\}/g, (_m, k: string) => vars[k] ?? "");
}

export function bookingVars(b: BookingRecord, extra: Record<string, string> = {}) {
  const totalCents =
    b.amount_total != null
      ? b.amount_total
      : b.total_estimate != null
        ? b.total_estimate * 100
        : null;
  return {
    customer_name: (b.customer_name || "there").split(" ")[0],
    full_name: b.customer_name || "",
    booking_ref: bookingRef(b.id, b.booking_reference),
    tour: b.tour_title || "your day tour",
    date: b.travel_date
      ? new Date(b.travel_date).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        })
      : "",
    guests: String(b.guests),
    time: b.travel_time || "",
    total: money(totalCents),
    refund_amount: money(b.refund_cents ?? 0),
    site_url: SITE_URL,
    ...extra,
  };
}

type SupabaseLike = {
  from: (t: string) => any;
  rpc: (fn: string, args: Record<string, unknown>) => Promise<{ error: unknown }>;
};

/**
 * Renders the branded booking email and pushes it onto the transactional queue.
 * Used by authenticated admin server functions and the automated reminder job.
 */
export async function sendBrandedEmail(
  supabase: SupabaseLike,
  input: {
    to: string;
    subject: string;
    heading: string;
    intro: string;
    outro?: string;
    ctaLabel?: string | null;
    ctaUrl?: string | null;
    rows?: EmailRow[];
    label?: string;
    idempotencyKey?: string;
    brandName?: string;
    contactEmail?: string | null;
    contactPhone?: string | null;
    addressLine?: string | null;
    whatsappPhone?: string | null;
    /** Reply-To header; owner alerts use the customer's address. */
    replyTo?: string | null;
    /** Sender mailbox on the site domain (e.g. info@…); defaults by label. */
    fromAddress?: string | null;
    /** Earlier message quoted under a personal email. */
    quote?: string | null;
  },
) {
  const to = input.to.trim().toLowerCase();
  const messageId = crypto.randomUUID();

  const { data: suppressed, error: suppressionError } = await supabase
    .from("suppressed_emails")
    .select("id")
    .eq("email", to)
    .maybeSingle();
  if (suppressionError) throw new Error("Could not verify the recipient's email status");
  if (suppressed) {
    await supabase.from("email_send_log").insert({
      message_id: messageId,
      template_name: input.label || "booking-notice",
      recipient_email: to,
      status: "suppressed",
    });
    return { sent: false, reason: "email_suppressed" as const };
  }

  const preferences = await getOrCreateUnsubscribeToken(supabase, to);
  if (preferences.suppressed || !preferences.token) {
    await supabase.from("email_send_log").insert({
      message_id: messageId,
      template_name: input.label || "booking-notice",
      recipient_email: to,
      status: "suppressed",
    });
    return { sent: false, reason: "email_suppressed" as const };
  }

  const label = input.label || "booking-notice";
  const phone = !isPlaceholder(input.contactPhone) ? input.contactPhone : !isPlaceholder(CONTACT_PHONE) ? CONTACT_PHONE : null;
  const wa = !isPlaceholder(input.whatsappPhone) ? input.whatsappPhone : !isPlaceholder(WHATSAPP_PHONE) ? WHATSAPP_PHONE : null;
  const element = React.createElement(BookingNotice, {
    audience: label === "owner_alert" ? "team" : label === "password_reset" || label === "team_invite" ? "account" : "guest",
    eyebrow: EYEBROWS[label],
    variant: label === "direct_message" ? "letter" : "notice",
    quote: input.quote || undefined,
    whatsappUrl: wa ? `https://wa.me/${wa.replace(/\D/g, "")}` : undefined,
    legalLine: isPlaceholder(LEGAL_LINE) ? undefined : LEGAL_LINE,
    brandName: input.brandName || SITE_NAME,
    heading: input.heading,
    intro: input.intro,
    outro: input.outro || "",
    ctaLabel: input.ctaLabel ?? null,
    ctaUrl: input.ctaUrl ?? null,
    rows: input.rows || [],
    previewText: input.subject,
    contactEmail: input.contactEmail || CONTACT_EMAIL,
    contactPhone: phone || undefined,
    addressLine: input.addressLine || undefined,
  });
  const html = await render(element);
  const text = await render(element, { plainText: true });

  await supabase.from("email_send_log").insert({
    message_id: messageId,
    template_name: input.label || "booking-notice",
    recipient_email: to,
    status: "pending",
  });

  const { error: enqueueError } = await supabase.rpc("enqueue_email", {
    queue_name: "transactional_emails",
    payload: {
      message_id: messageId,
      to,
      from: input.fromAddress
        ? `${input.brandName || SITE_NAME} <${input.fromAddress}>`
        : fromHeader(input.brandName || SITE_NAME, input.label || "booking-notice"),
      reply_to: input.replyTo || REPLY_TO,
      sender_domain: SENDER_DOMAIN,
      subject: input.subject,
      html,
      text,
      purpose: "transactional",
      label: input.label || "booking-notice",
      idempotency_key: input.idempotencyKey || messageId,
      unsubscribe_token: preferences.token,
      queued_at: new Date().toISOString(),
    },
  });

  if (enqueueError) {
    await supabase.from("email_send_log").insert({
      message_id: messageId,
      template_name: input.label || "booking-notice",
      recipient_email: to,
      status: "failed",
      error_message: "Failed to enqueue email",
    });
    throw new Error("Could not queue the email");
  }

  // Send now instead of waiting for the 30-second job (which stays as the retry backup).
  try {
    await (supabase as unknown as { rpc: (fn: string) => Promise<unknown> }).rpc("email_queue_dispatch");
  } catch {
    /* the scheduled job will pick it up */
  }

  return { sent: true as const, queued: true as const, messageId };
}
