import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { applyTranslations, applyTranslationsSingle } from "./i18n/content.server";
import type { Locale } from "./i18n/core";

const TOUR_SELECT = `
  id,
  slug,
  title,
  category,
  category_slug,
  duration,
  price_from,
  sale_price,
  image_url,
  tagline,
  description,
  highlights,
  itinerary,
  included,
  not_included,
  featured,
  published,
  sort_order,
  per_person_pricing,
  updated_at,
  seo_title,
  meta_description,
  primary_keyword,
  secondary_keywords,
  canonical_url,
  og_image_url,
  image_alt,
  noindex,
  tour_options (
    id,
    duration_minutes,
    duration_label,
    price,
    sale_price,
    short_description,
    badge,
    is_recommended,
    is_best_value,
    sort_order,
    is_active,
    highlights,
    itinerary,
    included,
    not_included
  )
`;

const BLOG_SELECT = `
  id,
  slug,
  title,
  excerpt,
  image_url,
  category,
  read_time,
  content,
  comments,
  shares,
  published_at,
  published,
  updated_at,
  seo_title,
  meta_description,
  primary_keyword,
  secondary_keywords,
  canonical_url,
  og_image_url,
  image_alt,
  noindex,
  author_name,
  tags,
  last_verified_at
`;

// Short in-memory cache for public content: repeated requests within a few seconds
// skip the round trip to the database.
const MEMO_MS = 15_000;
// Only finished results are kept: Cloudflare doesn't let one request wait on
// a database call that another request started.
const memo = new Map<string, { at: number; value: unknown }>();
async function remember<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < MEMO_MS) return hit.value as T;
  const value = await load();
  memo.set(key, { at: Date.now(), value });
  return value;
}
/** Forget cached public content (call after an admin edit). */
export function forgetPublicContent() {
  memo.clear();
}

export async function fetchPublishedTours(locale: Locale = "en") {
  return remember(`tours:${locale}`, async () => {
  const { data, error } = await supabaseAdmin
    .from("tours")
    .select(TOUR_SELECT)
    .eq("published", true)
    .order("sort_order", { ascending: true });

  if (error) throw new Error(error.message);
  return applyTranslations(data ?? [], "tours", locale);
  });
}

export async function fetchPublishedTourBySlug(slug: string, locale: Locale = "en") {
  return remember(`tour:${slug}:${locale}`, async () => {
  const { data, error } = await supabaseAdmin
    .from("tours")
    .select(TOUR_SELECT)
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return applyTranslationsSingle(data, "tours", locale);
  });
}

export async function fetchPublishedBlogPosts(locale: Locale = "en") {
  return remember(`posts:${locale}`, async () => {
  const { data, error } = await supabaseAdmin
    .from("blog_posts")
    .select(BLOG_SELECT)
    .eq("published", true)
    .order("published_at", { ascending: false });

  if (error) throw new Error(error.message);
  return applyTranslations(data ?? [], "blog_posts", locale);
  });
}

export async function fetchPublishedBlogPostBySlug(slug: string, locale: Locale = "en") {
  return remember(`post:${slug}:${locale}`, async () => {
  const { data, error } = await supabaseAdmin
    .from("blog_posts")
    .select(BLOG_SELECT)
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return applyTranslationsSingle(data, "blog_posts", locale);
  });
}

export async function fetchSiteSettings() {
  return remember(`settings`, async () => {
  const { data, error } = await supabaseAdmin
    .from("site_settings")
    .select("*")
    .eq("id", true)
    .maybeSingle();

  if (error) throw new Error(error.message);
  // Public flag: can visitors pay online right now? (Payment wording follows it.)
  let online = false;
  try {
    const { paymentsStatus } = await import("./payments.server");
    online = (await paymentsStatus(supabaseAdmin as never)).available;
  } catch {
    online = false;
  }
  if (!data) return data;
  // Never send private settings to visitors' browsers.
  const {
    owner_notification_email: _owner,
    calendar_feed_token: _feed,
    last_daily_brief_on: _brief,
    last_weekly_report_on: _weekly,
    commission_rate_percent: _commission,
    ...publicData
  } = data as Record<string, unknown>;
  return { ...publicData, online_payments: online } as typeof data & { online_payments: boolean };
  });
}
