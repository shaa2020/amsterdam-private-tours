/**
 * Hourly automation: everything that should happen without the owner lifting
 * a finger. Each job is idempotent (guarded by a "sent" column or a date) so
 * running the hourly cron twice never sends anything twice.
 */
import { SITE_URL, TIMEZONE } from "@/config/site";
import { sendBrandedEmail, type EmailRow } from "@/lib/email/dispatch.server";
import { notifyOwner } from "@/lib/email/owner-notify.server";
import { loadBrand, logEvent, BOOKING_SELECT } from "@/lib/bookings-admin.server";
import { parseNotes } from "@/lib/booking-notes";

type Db = any; // eslint-disable-line @typescript-eslint/no-explicit-any

const ACTIVE = ["new", "quoted", "confirmed"];

export function localParts(d = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TIMEZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
      weekday: "short",
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
    weekday: String(parts.weekday),
  };
}

export function localDay(offset: number) {
  return localParts(new Date(Date.now() + offset * 86_400_000)).date;
}

const euro = (n: number) =>
  `€${n.toLocaleString("en-GB", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

function bookingEuros(b: { amount_total?: number | null; total_estimate?: number | null }) {
  if (b.amount_total != null) return b.amount_total / 100;
  if (b.total_estimate != null) return Number(b.total_estimate);
  return 0;
}

function niceDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

function firstName(name?: string | null) {
  return (name || "").trim().split(/\s+/)[0] || "there";
}

function pickupText(b: any) {
  if (b.pickup_type === "hotel") return [b.pickup_place_name, b.pickup_address].filter(Boolean).join(", ");
  if (b.pickup_type === "meetup") return [b.meetup_point_name, b.meetup_point_address].filter(Boolean).join(", ");
  return "";
}

function mapsLink(b: any) {
  const q = b.pickup_latitude != null && b.pickup_longitude != null
    ? `${b.pickup_latitude},${b.pickup_longitude}`
    : pickupText(b);
  return q ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}` : "";
}

async function loadSettings(db: Db) {
  const { data } = await db.from("site_settings").select("*").eq("id", true).maybeSingle();
  return (data ?? {}) as Record<string, any>;
}

/* ------------------------------------------------------------------ */
/* Unique codes                                                        */
/* ------------------------------------------------------------------ */

function randomCode(prefix: string) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return prefix + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

async function createCode(
  db: Db,
  row: { prefix: string; description: string; value: number; kind: string; months: number; maxUses: number | null; referrer?: string },
) {
  const exp = new Date();
  exp.setMonth(exp.getMonth() + row.months);
  for (let i = 0; i < 5; i++) {
    const code = randomCode(row.prefix);
    const { data, error } = await db
      .from("discount_codes")
      .insert({
        code,
        description: row.description,
        discount_type: "percent",
        value: row.value,
        min_guests: 1,
        max_uses: row.maxUses,
        used_count: 0,
        expires_at: exp.toISOString(),
        active: true,
        kind: row.kind,
        referrer_booking_id: row.referrer ?? null,
      })
      .select("code")
      .single();
    if (data?.code) return data.code as string;
    if (error && !/duplicate|unique/i.test(error.message)) throw new Error(error.message);
  }
  throw new Error("Could not create a unique code");
}

/** A guest's personal "give your friends X% off" code, created once. */
export async function ensureReferralCode(db: Db, booking: { id: string; customer_name?: string | null; referral_code?: string | null }, percent: number) {
  if (booking.referral_code) return booking.referral_code;
  const base = firstName(booking.customer_name).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6) || "FRIEND";
  const code = await createCode(db, {
    prefix: `${base}-`,
    description: `Referral from ${booking.customer_name || "a past guest"} (${percent}% off for friends)`,
    value: percent,
    kind: "referral",
    months: 18,
    maxUses: null,
    referrer: booking.id,
  });
  await db.from("bookings").update({ referral_code: code }).eq("id", booking.id);
  return code;
}

/* ------------------------------------------------------------------ */
/* Jobs                                                                */
/* ------------------------------------------------------------------ */

/** Unfinished bookings: a friendly nudge after 1 hour, a last one after 24 hours. */
async function recoverAbandoned(db: Db, s: Record<string, any>, brand: any) {
  if (s.auto_recovery_enabled === false) return 0;
  const now = Date.now();
  const { data: leads } = await db
    .from("leads")
    .select("id,name,email,phone,tour_slug,preferred_date,preferred_time,number_of_people,message,status,created_at,recovery_count,last_recovery_at")
    .eq("lead_kind", "abandoned_checkout")
    .in("status", ["new", "contacted"])
    .lt("recovery_count", 2)
    .not("email", "is", null)
    .gte("created_at", new Date(now - 4 * 86_400_000).toISOString())
    .lte("created_at", new Date(now - 3_600_000).toISOString())
    .limit(40);
  let sent = 0;
  for (const lead of leads ?? []) {
    const age = now - new Date(lead.created_at).getTime();
    const step = lead.recovery_count ?? 0;
    if (step === 1 && age < 24 * 3_600_000) continue;
    if (lead.preferred_date && lead.preferred_date < localDay(0)) continue;
    const email = String(lead.email).trim().toLowerCase();
    const { count } = await db
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .ilike("email", email)
      .gte("created_at", lead.created_at);
    if ((count ?? 0) > 0) {
      await db.from("leads").update({ status: "won" }).eq("id", lead.id);
      continue;
    }
    const params = new URLSearchParams({ resume: "1" });
    if (lead.name) params.set("name", lead.name);
    params.set("email", lead.email);
    if (lead.phone) params.set("phone", lead.phone);
    if (lead.preferred_date) params.set("date", lead.preferred_date);
    if (lead.preferred_time) params.set("time", lead.preferred_time);
    if (lead.number_of_people) params.set("guests", String(lead.number_of_people));
    const link = `${SITE_URL}${lead.tour_slug ? `/tours/${lead.tour_slug}` : "/tours"}?${params}`;
    const tour = String(lead.message || "").split("·")[0].trim();
    const rows: EmailRow[] = [];
    if (tour) rows.push({ label: "Tour", value: tour });
    if (lead.preferred_date) rows.push({ label: "Date", value: niceDate(lead.preferred_date) });
    if (lead.preferred_time) rows.push({ label: "Time", value: String(lead.preferred_time).slice(0, 5) });
    if (lead.number_of_people) rows.push({ label: "Guests", value: String(lead.number_of_people) });
    const first = step === 0;
    await sendBrandedEmail(db, {
      to: lead.email,
      subject: first ? "Your private tour is still waiting for you" : "Last chance to keep your date",
      heading: first ? `Still planning your day, ${firstName(lead.name)}?` : "Your date may not stay free for long",
      intro: first
        ? "You started booking a private tour with us but didn't finish. We kept your details, so it only takes a minute to complete. Any questions? Just reply to this email."
        : "We only run one private tour at a time, so popular dates go quickly. Your details are still saved: press the button to finish in a minute.",
      outro: "Not for you anymore? No problem, you won't hear from us about this again.",
      ctaLabel: "Finish my booking",
      ctaUrl: link,
      rows,
      label: "booking_recovery",
      idempotencyKey: `recovery-${lead.id}-${step}`,
      brandName: brand.brandName,
      contactEmail: brand.contactEmail,
      contactPhone: brand.contactPhone,
      addressLine: brand.addressLine,
      whatsappPhone: brand.whatsappPhone,
    });
    await db
      .from("leads")
      .update({ recovery_count: step + 1, last_recovery_at: new Date().toISOString(), status: "contacted" })
      .eq("id", lead.id);
    sent++;
  }
  return sent;
}

/** "Your trip is in 3 days": what to bring, pick-up and contact. */
async function sendPretrip(db: Db, s: Record<string, any>, brand: any) {
  if (s.auto_pretrip_enabled === false) return 0;
  const target = localDay(3);
  const { data: rows } = await db
    .from("bookings")
    .select(`${BOOKING_SELECT},pretrip_sent_at`)
    .eq("travel_date", target)
    .eq("status", "confirmed")
    .eq("auto_emails_opt_out", false)
    .is("pretrip_sent_at", null)
    .limit(20);
  let sent = 0;
  for (const b of rows ?? []) {
    const info: EmailRow[] = [
      { label: "Tour", value: b.tour_title || "Private tour" },
      { label: "Date", value: niceDate(b.travel_date) },
    ];
    if (b.travel_time) info.push({ label: "Pick-up time", value: String(b.travel_time).slice(0, 5) });
    const where = pickupText(b);
    info.push({ label: "Pick-up", value: where || "Reply with your hotel or address and we'll collect you there" });
    info.push({ label: "Guests", value: String(b.guests ?? "") });
    info.push({ label: "What to bring", value: "Comfortable shoes, a light rain jacket, your phone charger. Water is in the car." });
    if (brand.whatsappPhone || brand.contactPhone)
      info.push({ label: "Driver on the day", value: brand.whatsappPhone || brand.contactPhone });
    await sendBrandedEmail(db, {
      to: b.email,
      subject: `3 days to go: your ${b.tour_title || "private tour"}`,
      heading: `Almost time, ${firstName(b.customer_name)}!`,
      intro: "Here's everything for your private tour in 3 days. Any wishes (a stop you'd love, a child seat, a dinner tip)? Just reply and we'll plan it in.",
      outro: "We'll send a short reminder the day before.",
      ctaLabel: brand.whatsappPhone ? "Message us on WhatsApp" : null,
      ctaUrl: brand.whatsappPhone ? `https://wa.me/${String(brand.whatsappPhone).replace(/\D/g, "")}` : null,
      rows: info,
      label: "pretrip_info",
      idempotencyKey: `pretrip-${b.id}`,
      brandName: brand.brandName,
      contactEmail: brand.contactEmail,
      contactPhone: brand.contactPhone,
      addressLine: brand.addressLine,
      whatsappPhone: brand.whatsappPhone,
    });
    await db.from("bookings").update({ pretrip_sent_at: new Date().toISOString() }).eq("id", b.id);
    await logEvent(db, b.id, "email", `Sent "3 days to go" email to ${b.email}`, { template: "pretrip_info" }, null);
    sent++;
  }
  return sent;
}

/** 14 days after the tour: a come-back code plus their friends' code. */
async function sendComeback(db: Db, s: Record<string, any>, brand: any) {
  if (s.auto_comeback_enabled === false) return 0;
  const pct = Math.max(1, Math.min(50, Number(s.comeback_discount_percent ?? 10)));
  const refPct = Math.max(1, Math.min(50, Number(s.referral_discount_percent ?? 10)));
  const { data: rows } = await db
    .from("bookings")
    .select("id,customer_name,email,tour_title,travel_date,referral_code,status")
    .eq("travel_date", localDay(-14))
    .in("status", ["confirmed", "done"])
    .eq("auto_emails_opt_out", false)
    .is("comeback_sent_at", null)
    .limit(20);
  let sent = 0;
  for (const b of rows ?? []) {
    const code = await createCode(db, {
      prefix: "BACK-",
      description: `Come-back offer for ${b.customer_name || b.email}`,
      value: pct,
      kind: "comeback",
      months: 12,
      maxUses: 1,
    });
    const referral = await ensureReferralCode(db, b, refPct);
    await sendBrandedEmail(db, {
      to: b.email,
      subject: `${pct}% off your next private tour`,
      heading: `Thank you again, ${firstName(b.customer_name)}`,
      intro: `We hope you still smile about your ${b.tour_title || "tour"}. Coming back to Holland? Here's ${pct}% off your next private tour, valid for 12 months. Know someone planning a trip? Give them your friends' code: they get ${refPct}% off.`,
      outro: "Codes are entered in the booking form under \"Promo code\".",
      ctaLabel: "See all tours",
      ctaUrl: `${SITE_URL}/tours`,
      rows: [
        { label: "Your code", value: code },
        { label: "Your friends' code", value: referral },
      ],
      label: "comeback_offer",
      idempotencyKey: `comeback-${b.id}`,
      brandName: brand.brandName,
      contactEmail: brand.contactEmail,
      contactPhone: brand.contactPhone,
      addressLine: brand.addressLine,
      whatsappPhone: brand.whatsappPhone,
    });
    await db.from("bookings").update({ comeback_sent_at: new Date().toISOString() }).eq("id", b.id);
    await logEvent(db, b.id, "email", `Sent come-back offer ${code} to ${b.email}`, { template: "comeback_offer", code, referral }, null);
    sent++;
  }
  return sent;
}

/** 07:00 brief to the owner: today's (and tomorrow's) tours. */
async function dailyBrief(db: Db, s: Record<string, any>, now: ReturnType<typeof localParts>, force = false) {
  if (!force && (s.owner_daily_brief_enabled === false || now.hour < 7 || s.last_daily_brief_on === now.date)) return false;
  const { data: today } = await db
    .from("bookings")
    .select(BOOKING_SELECT)
    .eq("travel_date", now.date)
    .in("status", ACTIVE)
    .order("travel_time", { ascending: true });
  const { data: tomorrow } = await db
    .from("bookings")
    .select("id,customer_name,tour_title,travel_time,guests")
    .eq("travel_date", localDay(1))
    .in("status", ACTIVE)
    .order("travel_time", { ascending: true });
  const { count: waiting } = await db
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("status", "new");

  const rows: EmailRow[] = [];
  for (const b of today ?? []) {
    const parts = [
      b.tour_title,
      `${b.guests ?? "?"} guests`,
      b.customer_name,
      b.phone,
      pickupText(b) ? `Pick-up: ${pickupText(b)}` : "Pick-up: not given yet",
      mapsLink(b),
      parseNotes(b.notes).extras.length ? `Extras: ${parseNotes(b.notes).extras.join(", ")}` : "",
      parseNotes(b.notes).guestNote ? `Note: ${parseNotes(b.notes).guestNote}` : "",
    ].filter(Boolean);
    rows.push({ label: b.travel_time ? String(b.travel_time).slice(0, 5) : "Time?", value: parts.join(" · ") });
  }
  if ((tomorrow ?? []).length) {
    rows.push({
      label: "Tomorrow",
      value: (tomorrow ?? [])
        .map((b: any) => `${b.travel_time ? String(b.travel_time).slice(0, 5) : "?"} ${b.tour_title} (${b.customer_name}, ${b.guests} guests)`)
        .join(" · "),
    });
  }
  if (waiting) rows.push({ label: "Waiting for you", value: `${waiting} booking request(s) still marked "new"` });

  const n = (today ?? []).length;
  await notifyOwner(db, {
    subject: n ? `Today: ${n} tour${n > 1 ? "s" : ""} · ${niceDate(now.date)}` : `No tours today · ${niceDate(now.date)}`,
    heading: n ? `Good morning! ${n} tour${n > 1 ? "s" : ""} today` : "Good morning! No tours today",
    intro: n
      ? "Here's your day. Tap an address to open the route in Google Maps."
      : "A free day. Share a tour link on social media or with your hotel partners to fill the next ones.",
    rows,
    label: "owner_brief",
    ctaLabel: "Open bookings",
    ctaUrl: `${SITE_URL}/admin/bookings`,
    idempotencyKey: `brief-${now.date}`,
  });
  if (!force) await db.from("site_settings").update({ last_daily_brief_on: now.date }).eq("id", true);
  return true;
}

/** Monday 08:00 report: last week in numbers and the free days ahead. */
async function weeklyReport(db: Db, s: Record<string, any>, now: ReturnType<typeof localParts>, force = false) {
  if (!force && (s.owner_weekly_report_enabled === false || now.weekday !== "Mon" || now.hour < 8 || s.last_weekly_report_on === now.date)) return false;
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const { data: created } = await db
    .from("bookings")
    .select("id,status,tour_title,amount_total,total_estimate")
    .gte("created_at", weekAgo);
  const { data: toured } = await db
    .from("bookings")
    .select("id,amount_total,total_estimate")
    .gte("travel_date", localDay(-7))
    .lt("travel_date", now.date)
    .in("status", ["confirmed", "done"]);
  const { data: upcoming } = await db
    .from("bookings")
    .select("travel_date")
    .gte("travel_date", now.date)
    .lte("travel_date", localDay(13))
    .in("status", ACTIVE);
  const { count: leadCount } = await db
    .from("leads")
    .select("id", { count: "exact", head: true })
    .gte("created_at", weekAgo);
  const { count: reviewCount } = await db
    .from("reviews")
    .select("id", { count: "exact", head: true })
    .gte("created_at", weekAgo);

  const valid = (created ?? []).filter((b: any) => b.status !== "cancelled");
  const value = valid.reduce((t: number, b: any) => t + bookingEuros(b), 0);
  const earned = (toured ?? []).reduce((t: number, b: any) => t + bookingEuros(b), 0);
  const tourCount: Record<string, number> = {};
  for (const b of valid) tourCount[b.tour_title || "Other"] = (tourCount[b.tour_title || "Other"] ?? 0) + 1;
  const top = Object.entries(tourCount).sort((a, b) => b[1] - a[1]).slice(0, 3);

  const booked = new Set((upcoming ?? []).map((b: any) => b.travel_date));
  const blocked = new Set<string>(s.blocked_dates ?? []);
  const free: string[] = [];
  for (let i = 0; i < 14; i++) {
    const d = localDay(i);
    if (!booked.has(d) && !blocked.has(d)) free.push(new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }));
  }

  const rows: EmailRow[] = [
    { label: "New bookings", value: `${valid.length} (worth ${euro(value)})` },
    { label: "Tours driven", value: `${(toured ?? []).length} (${euro(earned)})` },
    { label: "Unfinished bookings", value: String(leadCount ?? 0) },
    { label: "New reviews", value: String(reviewCount ?? 0) },
    { label: "Most booked", value: top.length ? top.map(([t, c]) => `${t} (${c})`).join(", ") : "—" },
    { label: "Booked, next 14 days", value: `${booked.size} day(s)` },
    { label: "Still free", value: free.length ? free.join(", ") : "Fully booked!" },
    { label: "Website visitors", value: "Cloudflare dashboard → Analytics & Logs → Web Analytics" },
  ];
  await notifyOwner(db, {
    subject: `Your week: ${valid.length} new booking${valid.length === 1 ? "" : "s"}, ${euro(value)}`,
    heading: "Your weekly report",
    intro: `The last 7 days at a glance, and the days still free in the next two weeks.`,
    rows,
    label: "owner_report",
    ctaLabel: "Open dashboard",
    ctaUrl: `${SITE_URL}/admin`,
    idempotencyKey: `weekly-${now.date}`,
  });
  if (!force) await db.from("site_settings").update({ last_weekly_report_on: now.date }).eq("id", true);
  return true;
}

export async function runAutomation(db: Db, opts: { forceBrief?: boolean; forceReport?: boolean } = {}) {
  const s = await loadSettings(db);
  const brand = await loadBrand(db);
  const now = localParts();
  const out: Record<string, unknown> = { local: now };
  const run = async (name: string, fn: () => Promise<unknown>) => {
    try {
      out[name] = await fn();
    } catch (err) {
      console.error(`automation ${name} failed`, err);
      out[name] = `error: ${err instanceof Error ? err.message : String(err)}`;
    }
  };
  await run("recovery", () => recoverAbandoned(db, s, brand));
  await run("pretrip", () => sendPretrip(db, s, brand));
  await run("comeback", () => sendComeback(db, s, brand));
  await run("brief", () => dailyBrief(db, s, now, !!opts.forceBrief));
  await run("report", () => weeklyReport(db, s, now, !!opts.forceReport));
  return out;
}
