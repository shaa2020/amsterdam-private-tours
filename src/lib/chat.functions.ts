import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";

const input = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(800) }))
    .min(1)
    .max(14),
  page: z.string().max(200).optional(),
});

// Per-isolate soft limit; enough to stop one visitor burning the free AI allowance.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 20;
}

let cachedKnowledge: { at: number; text: string } | null = null;

async function knowledge() {
  if (cachedKnowledge && Date.now() - cachedKnowledge.at < 5 * 60_000) return cachedKnowledge.text;
  const { fetchPublishedTours, fetchSiteSettings } = await import("./cms.server");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { SITE_URL, BRAND_NAME } = await import("@/config/site");
  const [tours, settings, faqsRes] = await Promise.all([
    fetchPublishedTours("en"),
    fetchSiteSettings(),
    supabaseAdmin.from("faqs").select("question,answer").eq("active", true).order("sort_order").limit(40),
  ]);
  const s = (settings ?? {}) as Record<string, any>;
  const tourLines = (tours ?? []).map((t: any) => {
    const opts = ((t.tour_options ?? []) as any[])
      .filter((o) => o.is_active !== false)
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((o) => `${o.duration_label || `${Math.round((o.duration_minutes || 0) / 60)}h`}: €${o.sale_price ?? o.price}`)
      .join(", ");
    return `- ${t.title} (${SITE_URL}/tours/${t.slug}) — ${t.category || ""}, ${t.duration || ""}. Group price${opts ? `: ${opts}` : ` from €${t.price_from}`}. ${String(t.tagline || "").slice(0, 160)}`;
  });
  const faqLines = ((faqsRes.data ?? []) as any[]).map((f) => `Q: ${f.question}\nA: ${String(f.answer).slice(0, 400)}`);
  const text = [
    `Company: ${s.brand_name || BRAND_NAME}, private day tours by car from Amsterdam with a local driver-guide.`,
    "Pricing: ONE price per group (not per person), 1–6 guests. 1–4 guests travel in a comfortable car, 5–6 in a van. Pick-up from any Amsterdam hotel or address is included.",
    `Contact: WhatsApp ${s.whatsapp_phone || s.contact_phone || "via the website"}, email ${s.contact_email || "info@queholland.com"}.`,
    `Booking: on each tour page choose date, time and guests, then send the booking. Gift vouchers: ${SITE_URL}/gift-vouchers. Custom trips: ${SITE_URL}/contact.`,
    "Tours:",
    ...tourLines,
    "FAQ:",
    ...faqLines,
  ].join("\n");
  cachedKnowledge = { at: Date.now(), text };
  return text;
}

export const askAssistant = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => input.parse(d))
  .handler(async ({ data }) => {
    const ip =
      getRequestHeader("cf-connecting-ip") || getRequestHeader("x-forwarded-for") || "unknown";
    if (limited(ip)) {
      return { reply: "You've sent a lot of questions. Please message us on WhatsApp and we'll answer personally!" };
    }
    const { aiText } = await import("./ai-provider.server");
    const system = `You are the friendly booking assistant on the website of a small private tour company in Amsterdam. Answer in the visitor's language, in 1–4 short sentences, warm and clear. Use ONLY the facts below; never invent prices, times, availability or policies. If you don't know, say so and suggest WhatsApp or email. When a tour fits, name it and give its link. Encourage booking on the tour page. Never ask for card details. Plain text, no markdown headings.\n\n${await knowledge()}`;
    try {
      const reply = await aiText(
        [{ role: "system", content: system }, ...data.messages.slice(-10)],
        350,
      );
      return { reply: reply || "Sorry, I couldn't answer that. Please message us on WhatsApp." };
    } catch (err) {
      console.error("assistant failed", err);
      return {
        reply: "I'm taking a short break. Please message us on WhatsApp or email and we'll reply quickly!",
      };
    }
  });
