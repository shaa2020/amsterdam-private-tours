import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DEFAULT_GROUP_TIERS, parseGroupTiers, type GroupTier } from "@/lib/pricing";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/admin/AdminShell";
import { DriverSettings } from "@/components/admin/DriverSettings";
import { AutomationSettings } from "@/components/admin/AutomationSettings";
import { BrandLogo } from "@/components/site/BrandLogo";
import { uploadMediaFile } from "@/lib/admin-helpers";
import { versionedUrl } from "@/lib/media";
import { HeroSlideshow, useSlideRotation } from "@/components/site/HeroSlideshow";
import {
  gatewayCredentialStatus,
  testGatewayConnection,
  saveGatewayKeys,
  clearGatewayKeys,
} from "@/lib/gateways.functions";

import { toast } from "sonner";
import { CheckCircle2, XCircle, CreditCard, Wallet, Banknote, HandCoins } from "lucide-react";
import { BRAND_NAME } from "@/config/site";

const TAB_IDS = ["brand", "contact", "homepage", "booking", "automation", "marketing", "payments"] as const;

export const Route = createFileRoute("/admin/settings")({
  validateSearch: (s: Record<string, unknown>): { tab?: (typeof TAB_IDS)[number] } =>
    typeof s.tab === "string" && (TAB_IDS as readonly string[]).includes(s.tab)
      ? { tab: s.tab as (typeof TAB_IDS)[number] }
      : {},
  component: AdminSettings,
  head: () => ({ meta: [{ title: "Settings · Admin" }] }),
});

type TabId = "brand" | "contact" | "homepage" | "booking" | "automation" | "marketing" | "payments";

const TABS: { id: TabId; label: string; desc: string }[] = [
  { id: "brand", label: "Brand", desc: "Name and logo" },
  { id: "contact", label: "Contact", desc: "Email, phone, socials" },
  { id: "homepage", label: "Homepage", desc: "Images and slideshow" },
  { id: "booking", label: "Booking rules", desc: "Fees and notice" },
  { id: "automation", label: "Automation", desc: "Auto-confirm, emails, calendar" },
  { id: "marketing", label: "Marketing", desc: "Offer bar and WhatsApp" },
  { id: "payments", label: "Payments", desc: "Gateways and maintenance" },
];

type HeroSlideRow = { label: string; image_url: string | null };

const input =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary";
const card = "rounded-xl border border-border bg-card p-5 space-y-4";
function toLocalInput(v: string | null | undefined) {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(v: string) {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

const btn = "rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50";

function AdminSettings() {
  const qc = useQueryClient();
  const search = Route.useSearch();
  const [tab, setTab] = useState<TabId>(search.tab ?? "brand");
  useEffect(() => {
    if (search.tab) setTab(search.tab);
  }, [search.tab]);

  const brand = useQuery({
    queryKey: ["site-brand-admin"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("*").eq("id", true).single();
      if (error) throw error;
      return data as any;
    },
  });

  // The internal alerts inbox lives in a private, owner-only table because
  // site_settings is readable by website visitors.
  const privateSettings = useQuery({
    queryKey: ["private-settings-admin"],
    queryFn: async () => {
      const { data } = await supabase
        .from("private_settings")
        .select("owner_notification_email")
        .eq("id", true)
        .maybeSingle();
      return data ?? { owner_notification_email: "" };
    },
  });

  const [brandName, setBrandName] = useState(`${BRAND_NAME}`);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [savingBrand, setSavingBrand] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [heroImage, setHeroImage] = useState<string | null>(null);
  const [aboutImage, setAboutImage] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState<string | null>(null);
  const [heroSlides, setHeroSlides] = useState<HeroSlideRow[]>([]);
  const [savingBiz, setSavingBiz] = useState(false);
  const [biz, setBiz] = useState({
    contact_email: "",
    owner_notification_email: "",
    contact_phone: "",
    whatsapp_phone: "",
    address_line1: "",
    address_line2: "",
    city: "",
    country: "",
    instagram_url: "",
    facebook_url: "",
    twitter_url: "",
    footer_legal: "",
    hotel_pickup_fee_cents: 2000,
    daily_slot_capacity: 3,
    booking_cutoff_hours: 3,
    payments_enabled: true,
    payments_maintenance_message: "",
    offer_bar_enabled: false,
    offer_bar_text: "Book direct and save",
    offer_bar_code: "",
    promo_banner_enabled: false,
    promo_banner_headline: "",
    promo_banner_subtext: "",
    promo_banner_code: "",
    promo_banner_cta_label: "See tours",
    promo_banner_cta_url: "/tours",
    promo_banner_theme: "gold",
    promo_banner_starts_at: "",
    promo_banner_ends_at: "",
    whatsapp_reply_line: "We usually reply within minutes",
    google_review_url: "",
    exit_popup_enabled: false,
    exit_popup_headline: "",
    exit_popup_subtext: "",
    exit_popup_code: "",
    exit_popup_cta_label: "See tours",
    group_discount_enabled: true,
    group_discount_tiers: DEFAULT_GROUP_TIERS as GroupTier[],
  });

  useEffect(() => {
    const d: any = brand.data;
    if (!d) return;
    setBrandName(d.brand_name || `${BRAND_NAME}`);
    setLogoUrl(d.logo_url ?? null);
    setHeroImage(d.hero_image_url ?? null);
    setAboutImage(d.about_image_url ?? null);
    setHeroSlides(Array.isArray(d.hero_slides) ? (d.hero_slides as HeroSlideRow[]) : []);
    setBiz({
      contact_email: d.contact_email ?? "",
      owner_notification_email: privateSettings.data?.owner_notification_email ?? "",
      contact_phone: d.contact_phone ?? "",
      whatsapp_phone: d.whatsapp_phone ?? "",
      address_line1: d.address_line1 ?? "",
      address_line2: d.address_line2 ?? "",
      city: d.city ?? "",
      country: d.country ?? "",
      instagram_url: d.instagram_url ?? "",
      facebook_url: d.facebook_url ?? "",
      twitter_url: d.twitter_url ?? "",
      footer_legal: d.footer_legal ?? "",
      hotel_pickup_fee_cents: Number(d.hotel_pickup_fee_cents ?? 2000) || 0,
      daily_slot_capacity: Number(d.daily_slot_capacity ?? 3) || 1,
      booking_cutoff_hours: Number.isFinite(Number(d.booking_cutoff_hours)) ? Number(d.booking_cutoff_hours) : 3,
      payments_enabled: d.payments_enabled !== false,
      payments_maintenance_message: d.payments_maintenance_message ?? "",
      offer_bar_enabled: d.offer_bar_enabled === true,
      offer_bar_text: d.offer_bar_text ?? "Book direct and save",
      offer_bar_code: d.offer_bar_code ?? "",
      promo_banner_enabled: d.promo_banner_enabled === true,
      promo_banner_headline: d.promo_banner_headline ?? "",
      promo_banner_subtext: d.promo_banner_subtext ?? "",
      promo_banner_code: d.promo_banner_code ?? "",
      promo_banner_cta_label: d.promo_banner_cta_label ?? "See tours",
      promo_banner_cta_url: d.promo_banner_cta_url ?? "/tours",
      promo_banner_theme: d.promo_banner_theme ?? "gold",
      promo_banner_starts_at: toLocalInput(d.promo_banner_starts_at),
      promo_banner_ends_at: toLocalInput(d.promo_banner_ends_at),
      whatsapp_reply_line: d.whatsapp_reply_line ?? "We usually reply within minutes",
      google_review_url: d.google_review_url ?? "",
      exit_popup_enabled: d.exit_popup_enabled === true,
      exit_popup_headline: d.exit_popup_headline ?? "",
      exit_popup_subtext: d.exit_popup_subtext ?? "",
      exit_popup_code: d.exit_popup_code ?? "",
      exit_popup_cta_label: d.exit_popup_cta_label ?? "See tours",
      group_discount_enabled: d.group_discount_enabled !== false,
      group_discount_tiers: parseGroupTiers(d.group_discount_tiers),
    });
  }, [brand.data, privateSettings.data]);

  const refreshBrand = () => {
    qc.invalidateQueries({ queryKey: ["site-brand"] });
    qc.invalidateQueries({ queryKey: ["site-brand-admin"] });
  };

  const saveBrand = async () => {
    setSavingBrand(true);
    const { error } = await supabase
      .from("site_settings")
      .upsert({ id: true, brand_name: brandName.trim() || `${BRAND_NAME}`, logo_url: logoUrl });
    setSavingBrand(false);
    if (error) return toast.error(error.message);
    toast.success("Brand updated");
    refreshBrand();
  };

  const saveBiz = async () => {
    setSavingBiz(true);
    const { owner_notification_email, ...publicBiz } = biz;
    const payload = {
      ...publicBiz,
      group_discount_tiers: [...biz.group_discount_tiers]
        .filter((t) => Number.isFinite(t.min_guests) && Number.isFinite(t.percent))
        .sort((a, b) => a.min_guests - b.min_guests),
      promo_banner_starts_at: fromLocalInput(biz.promo_banner_starts_at),
      promo_banner_ends_at: fromLocalInput(biz.promo_banner_ends_at),
    };
    const { error } = await supabase.from("site_settings").upsert({ id: true, ...payload } as any);
    // The alerts inbox is stored privately, away from the public site settings.
    const { error: privateError } = await supabase
      .from("private_settings")
      .upsert({ id: true, owner_notification_email: owner_notification_email.trim() || null });
    setSavingBiz(false);
    if (error || privateError) return toast.error((error || privateError)!.message);
    toast.success("Settings saved");
    qc.invalidateQueries({ queryKey: ["private-settings-admin"] });
    refreshBrand();
  };

  const onBrandLogo = async (file: File) => {
    setUploadingLogo(true);
    try {
      const url = await uploadMediaFile("brand", "logo", file);
      setLogoUrl(url);
      const { error } = await supabase.from("site_settings").upsert({ id: true, logo_url: url });
      if (error) throw error;
      refreshBrand();
      toast.success("Logo uploaded & saved");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setUploadingLogo(false);
    }
  };

  const onSiteImage = async (
    column: "hero_image_url" | "about_image_url",
    setter: (v: string | null) => void,
    file: File | null,
  ) => {
    setUploadingImage(column);
    try {
      const url = file ? await uploadMediaFile("site", column, file) : null;
      const { error } = await supabase.from("site_settings").upsert({ id: true, [column]: url } as any);
      if (error) throw error;
      setter(url);
      refreshBrand();
      toast.success(file ? "Image uploaded & saved" : "Reset to built-in image");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setUploadingImage(null);
    }
  };

  const saveSlides = async (next: HeroSlideRow[]) => {
    setHeroSlides(next);
    const { error } = await supabase.from("site_settings").upsert({ id: true, hero_slides: next } as any);
    if (error) return toast.error(error.message);
    refreshBrand();
    toast.success("Homepage slideshow updated");
  };

  const onSlideImage = async (index: number, file: File) => {
    setUploadingImage(`slide-${index}`);
    try {
      const url = await uploadMediaFile("site", `hero-slide-${index}`, file);
      await saveSlides(heroSlides.map((s, i) => (i === index ? { ...s, image_url: url } : s)));
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setUploadingImage(null);
    }
  };

  return (
    <AdminShell requires="settings.manage">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary mb-2">Configuration</p>
        <h1 className="text-3xl font-display font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Everything about how the website looks, charges and takes payments.
        </p>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-3 mb-6 border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            ref={(el) => {
              if (el && tab === t.id) el.scrollIntoView({ block: "nearest", inline: "center" });
            }}
            className={`shrink-0 rounded-md px-3.5 py-2 text-sm font-medium transition ${
              tab === t.id
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-accent"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "brand" && (
        <section className={`${card} max-w-xl`}>
          <div>
            <p className="text-sm font-semibold text-foreground">Brand</p>
            <p className="text-xs text-muted-foreground">Public company name and logo.</p>
          </div>
          <div className="rounded-lg border border-border bg-background p-4">
            <BrandLogo brandName={brandName} logoUrl={logoUrl} showTagline />
          </div>
          <label className="block space-y-2">
            <span className="text-xs font-medium text-foreground">Company name</span>
            <input value={brandName} onChange={(e) => setBrandName(e.target.value)} className={input} />
          </label>
          <div className="space-y-2">
            <span className="text-xs font-medium text-foreground">Logo image</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => e.target.files?.[0] && onBrandLogo(e.target.files[0])}
              className="block w-full text-xs text-muted-foreground"
            />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={saveBrand} disabled={savingBrand || uploadingLogo} className={btn}>
              {savingBrand ? "Saving…" : "Save brand"}
            </button>
            {logoUrl && (
              <button
                type="button"
                onClick={() => setLogoUrl(null)}
                className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground"
              >
                Use built-in logo
              </button>
            )}
          </div>
        </section>
      )}

      {tab === "contact" && (
        <section className={card}>
          <div>
            <p className="text-sm font-semibold text-foreground">Business information</p>
            <p className="text-xs text-muted-foreground">
              Email, phone, address and social links shown across the website.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              { k: "contact_email", label: "Contact email" },
              { k: "owner_notification_email", label: "Alerts inbox (you receive all customer messages & bookings here)" },
              { k: "contact_phone", label: "Phone (displayed)" },
              { k: "whatsapp_phone", label: "WhatsApp number (digits only ok)" },
              { k: "address_line1", label: "Address line 1" },
              { k: "address_line2", label: "Address line 2 / Postal & city" },
              { k: "city", label: "City" },
              { k: "country", label: "Country" },
              { k: "instagram_url", label: "Instagram URL" },
              { k: "facebook_url", label: "Facebook URL" },
              { k: "twitter_url", label: "Twitter / X URL" },
              { k: "footer_legal", label: "Footer legal line (KvK / BTW)" },
            ].map((f) => (
              <label key={f.k} className="block space-y-1">
                <span className="text-xs font-medium text-foreground">{f.label}</span>
                <input
                  value={(biz as any)[f.k] ?? ""}
                  onChange={(e) => setBiz((b) => ({ ...b, [f.k]: e.target.value }))}
                  className={input}
                />
              </label>
            ))}
          </div>
          <button type="button" onClick={saveBiz} disabled={savingBiz} className={btn}>
            {savingBiz ? "Saving…" : "Save contact info"}
          </button>
        </section>
      )}

      {tab === "homepage" && (
        <div className="space-y-6">
          <DriverSettings cardClass={card} />
          <section className={card}>
            <div>
              <p className="text-sm font-semibold text-foreground">Website images</p>
              <p className="text-xs text-muted-foreground">
                Homepage background and About page photo. Uploads are optimised automatically.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-5">
              {[
                { key: "hero_image_url" as const, label: "Homepage background", value: heroImage, set: setHeroImage },
                { key: "about_image_url" as const, label: "About page image", value: aboutImage, set: setAboutImage },
              ].map((f) => (
                <div key={f.key} className="space-y-2">
                  <span className="text-xs font-medium text-foreground">{f.label}</span>
                  <div className="h-36 rounded-lg border border-border bg-background overflow-hidden flex items-center justify-center">
                    {f.value ? (
                      <img src={f.value} alt={f.label} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs text-muted-foreground">Using built-in image</span>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingImage === f.key}
                    onChange={(e) => e.target.files?.[0] && onSiteImage(f.key, f.set, e.target.files[0])}
                    className="block w-full text-xs text-muted-foreground"
                  />
                  {f.value && (
                    <button
                      type="button"
                      onClick={() => onSiteImage(f.key, f.set, null)}
                      className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground"
                    >
                      Reset to built-in
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          <HomepagePreview
            slides={heroSlides}
            heroImageUrl={heroImage}
          />

          <section className={card}>

            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">Homepage slideshow</p>
                <p className="text-xs text-muted-foreground">
                  Each slide shows a destination name and its own photo. Slides rotate every 5.5s.
                </p>
              </div>
              <button
                type="button"
                onClick={() => saveSlides([...heroSlides, { label: "Amsterdam", image_url: null }])}
                className="shrink-0 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
              >
                Add slide
              </button>
            </div>

            {heroSlides.length === 0 ? (
              <p className="text-xs text-muted-foreground">No slides yet — add one to start the slideshow.</p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {heroSlides.map((s, i) => (
                  <div key={i} className="space-y-2 rounded-lg border border-border p-3">
                    <div className="h-32 rounded-md bg-background overflow-hidden flex items-center justify-center">
                      {s.image_url ? (
                        <img src={s.image_url} alt={s.label} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-xs text-muted-foreground">Using homepage background</span>
                      )}
                    </div>
                    <input
                      value={s.label}
                      onChange={(e) =>
                        setHeroSlides(heroSlides.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))
                      }
                      onBlur={() => saveSlides(heroSlides)}
                      placeholder="Destination name"
                      className={input}
                    />
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingImage === `slide-${i}`}
                      onChange={(e) => e.target.files?.[0] && onSlideImage(i, e.target.files[0])}
                      className="block w-full text-xs text-muted-foreground"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={i === 0}
                        onClick={() => {
                          const n = [...heroSlides];
                          [n[i - 1], n[i]] = [n[i], n[i - 1]];
                          saveSlides(n);
                        }}
                        className="rounded-md border border-border px-2 py-1 text-xs text-foreground disabled:opacity-40"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        disabled={i === heroSlides.length - 1}
                        onClick={() => {
                          const n = [...heroSlides];
                          [n[i + 1], n[i]] = [n[i], n[i + 1]];
                          saveSlides(n);
                        }}
                        className="rounded-md border border-border px-2 py-1 text-xs text-foreground disabled:opacity-40"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => saveSlides(heroSlides.filter((_, j) => j !== i))}
                        className="rounded-md border border-border px-2 py-1 text-xs font-medium text-destructive"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === "booking" && (
        <section className={`${card} max-w-xl`}>
          <div>
            <p className="text-sm font-semibold text-foreground">Booking rules</p>
            <p className="text-xs text-muted-foreground">Fees and daily capacity used across the booking flow.</p>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-foreground">Hotel pickup &amp; drop-off fee (€)</span>
            <input
              type="number"
              min={0}
              step="1"
              value={Math.round((biz.hotel_pickup_fee_cents ?? 0) / 100)}
              onChange={(e) =>
                setBiz((b) => ({
                  ...b,
                  hotel_pickup_fee_cents: Math.max(0, Math.round(Number(e.target.value) || 0) * 100),
                }))
              }
              className={input}
            />
            <span className="block text-[11px] text-muted-foreground">
              Added to the total when guests opt in. Set to 0 to hide the option.
            </span>
          </label>
          <p className="text-xs text-muted-foreground">
            How many tours can run at once, breaks between tours and days off are in the Automation tab.
          </p>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-foreground">Minimum notice for online bookings (hours)</span>
            <input
              type="number"
              min={0}
              max={72}
              step="0.5"
              value={biz.booking_cutoff_hours}
              onChange={(e) =>
                setBiz((b) => ({ ...b, booking_cutoff_hours: Math.max(0, Math.min(72, Number(e.target.value) || 0)) }))
              }
              className={input}
            />
            <span className="block text-[11px] text-muted-foreground">
              Guests can't book or pay online for a tour starting sooner than this; they're sent to WhatsApp instead. Set to 0 to turn off.
            </span>
          </label>
          <div className="space-y-3 pt-2 border-t border-border">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={biz.group_discount_enabled}
                onChange={(e) => setBiz((b) => ({ ...b, group_discount_enabled: e.target.checked }))}
              />
              <span className="text-xs font-medium text-foreground">
                Automatic group discounts (per-person tours only)
              </span>
            </label>
            <p className="text-[11px] text-muted-foreground">
              Larger groups get a percentage off the per-person price automatically. The highest
              matching tier wins.
            </p>
            {biz.group_discount_tiers.map((t, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-[11px] text-muted-foreground">From</span>
                <input
                  type="number"
                  min={2}
                  value={t.min_guests}
                  onChange={(e) =>
                    setBiz((b) => ({
                      ...b,
                      group_discount_tiers: b.group_discount_tiers.map((x, j) =>
                        j === i ? { ...x, min_guests: Math.max(2, Math.round(Number(e.target.value) || 2)) } : x,
                      ),
                    }))
                  }
                  className={`${input} w-20`}
                />
                <span className="text-[11px] text-muted-foreground">guests →</span>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={t.percent}
                  onChange={(e) =>
                    setBiz((b) => ({
                      ...b,
                      group_discount_tiers: b.group_discount_tiers.map((x, j) =>
                        j === i ? { ...x, percent: Math.min(50, Math.max(0, Number(e.target.value) || 0)) } : x,
                      ),
                    }))
                  }
                  className={`${input} w-20`}
                />
                <span className="text-[11px] text-muted-foreground">% off</span>
                <button
                  type="button"
                  onClick={() =>
                    setBiz((b) => ({
                      ...b,
                      group_discount_tiers: b.group_discount_tiers.filter((_, j) => j !== i),
                    }))
                  }
                  className="text-[11px] text-destructive underline"
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setBiz((b) => ({
                  ...b,
                  group_discount_tiers: [...b.group_discount_tiers, { min_guests: 3, percent: 5 }],
                }))
              }
              className="text-xs underline text-muted-foreground"
            >
              + Add tier
            </button>
            {biz.group_discount_enabled && biz.group_discount_tiers.length > 0 && (
              <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-1">
                <p className="text-[11px] font-medium text-foreground">Example — €35 per person</p>
                {[...biz.group_discount_tiers]
                  .sort((a, b) => a.min_guests - b.min_guests)
                  .map((t, i) => {
                    const gross = 35 * t.min_guests;
                    const net = gross * (1 - (t.percent || 0) / 100);
                    return (
                      <p key={i} className="text-[11px] text-muted-foreground">
                        {t.min_guests}+ guests → {t.percent}% off · {t.min_guests} guests pay €
                        {net.toFixed(2)} instead of €{gross.toFixed(2)}
                      </p>
                    );
                  })}
              </div>
            )}
          </div>
          <button type="button" onClick={saveBiz} disabled={savingBiz} className={btn}>
            {savingBiz ? "Saving…" : "Save booking rules"}
          </button>
        </section>
      )}

      {tab === "automation" && <AutomationSettings cardClass={card} />}

      {tab === "marketing" && (
        <div className="space-y-6 max-w-xl">
        <section className={card}>
          <div>
            <p className="text-sm font-semibold text-foreground">Promotional banners</p>
            <p className="text-xs text-muted-foreground">
              Campaign banners now live in Promotions, where you can pick a design, choose where it appears,
              schedule it and see how many guests clicked.
            </p>
          </div>
          <Link
            to="/admin/promotions"
            className="inline-flex rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground"
          >
            Open Promotions
          </Link>
        </section>


        <section className={card}>
          <div>
            <p className="text-sm font-semibold text-foreground">Exit popup</p>
            <p className="text-xs text-muted-foreground">
              Shown once per session when a visitor is about to leave the site (or after 45 seconds on mobile).
              Never shown on booking, invoice or admin pages.
            </p>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={biz.exit_popup_enabled}
              onChange={(e) => setBiz((b) => ({ ...b, exit_popup_enabled: e.target.checked }))}
            />
            Show the exit popup
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-foreground">Headline</span>
            <input
              value={biz.exit_popup_headline}
              onChange={(e) => setBiz((b) => ({ ...b, exit_popup_headline: e.target.value }))}
              className={input}
              placeholder="Before you go — Amsterdam is better with a local driver"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-foreground">Sub-line (optional)</span>
            <input
              value={biz.exit_popup_subtext}
              onChange={(e) => setBiz((b) => ({ ...b, exit_popup_subtext: e.target.value }))}
              className={input}
              placeholder="Instant confirmation, free cancellation up to 24h"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-foreground">Promo code (optional)</span>
              <input
                value={biz.exit_popup_code}
                onChange={(e) => setBiz((b) => ({ ...b, exit_popup_code: e.target.value.toUpperCase() }))}
                className={input}
                placeholder="DIRECT10"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-foreground">Button label</span>
              <input
                value={biz.exit_popup_cta_label}
                onChange={(e) => setBiz((b) => ({ ...b, exit_popup_cta_label: e.target.value }))}
                className={input}
                placeholder="See tours"
              />
            </label>
          </div>

          <button type="button" onClick={saveBiz} disabled={savingBiz} className={btn}>
            {savingBiz ? "Saving…" : "Save exit popup"}
          </button>
        </section>

        <section className={card}>

          <div>
            <p className="text-sm font-semibold text-foreground">Conversion tools</p>
            <p className="text-xs text-muted-foreground">
              The offer bar appears at the bottom of every public page. Create the code first in Discounts.
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={biz.offer_bar_enabled}
              onChange={(e) => setBiz((b) => ({ ...b, offer_bar_enabled: e.target.checked }))}
            />
            Show the book-direct offer bar
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-foreground">Offer message</span>
            <input
              value={biz.offer_bar_text}
              onChange={(e) => setBiz((b) => ({ ...b, offer_bar_text: e.target.value }))}
              className={input}
              placeholder="Book direct and save 10% — no booking fees"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-foreground">Promo code shown in the bar</span>
            <input
              value={biz.offer_bar_code}
              onChange={(e) => setBiz((b) => ({ ...b, offer_bar_code: e.target.value.toUpperCase() }))}
              className={input}
              placeholder="WELCOME10"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-foreground">WhatsApp reply-time line</span>
            <input
              value={biz.whatsapp_reply_line}
              onChange={(e) => setBiz((b) => ({ ...b, whatsapp_reply_line: e.target.value }))}
              className={input}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-foreground">Google review link</span>
            <input
              value={biz.google_review_url}
              onChange={(e) => setBiz((b) => ({ ...b, google_review_url: e.target.value }))}
              onBlur={(e) => {
                const url = e.target.value.match(/https:\/\/(?:g\.page\/[^\s<>"']+|search\.google\.com\/local\/writereview\?[^\s<>"']+|maps\.app\.goo\.gl\/[^\s<>"']+|(?:www\.)?google\.com\/maps[^\s<>"']*)/i)?.[0];
                if (url) setBiz((b) => ({ ...b, google_review_url: url }));
              }}
              className={input}
              placeholder="https://g.page/r/…/review"
            />
            <span className="block text-[11px] text-muted-foreground">
              Paste any text containing a Google review URL — it will be cleaned automatically.
            </span>
          </label>
          <button type="button" onClick={saveBiz} disabled={savingBiz} className={btn}>
            {savingBiz ? "Saving…" : "Save marketing settings"}
          </button>
        </section>
        </div>
      )}


      {tab === "payments" && (
        <PaymentsSettings
          maintenanceEnabled={biz.payments_enabled}
          maintenanceMessage={biz.payments_maintenance_message}
          onChange={(patch) => setBiz((b) => ({ ...b, ...patch }))}
          onSave={saveBiz}
          saving={savingBiz}
        />
      )}
    </AdminShell>
  );
}

/* ============================ Payments tab ============================ */

type GatewayRow = {
  id: string;
  provider: "stripe" | "mollie" | "paypal" | "manual";
  label: string;
  installed: boolean;
  is_active: boolean;
  mode: "test" | "live";
  sort_order: number;
  last_check_ok: boolean | null;
  last_check_message: string | null;
  last_checked_at: string | null;
};

const PROVIDER_META: Record<
  GatewayRow["provider"],
  { blurb: string; keys: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  stripe: {
    blurb: "Cards, Apple Pay and Google Pay. Already built in — no keys needed.",
    keys: "Managed by Lovable payments",
    Icon: CreditCard,
  },
  mollie: {
    blurb: "European favourite: iDEAL, Bancontact, cards, MB WAY.",
    keys: "Paste your Mollie API key below",
    Icon: Wallet,
  },
  paypal: {
    blurb: "PayPal balance and cards through PayPal checkout.",
    keys: "Paste your PayPal client ID and secret below",
    Icon: Banknote,
  },
  manual: {
    blurb: "No online payment — guests send a request and you confirm by email or WhatsApp.",
    keys: "No keys required",
    Icon: HandCoins,
  },
};

const GATEWAY_KEY_FIELDS: Record<GatewayRow["provider"], { key: string; label: string; help: string }[]> = {
  stripe: [],
  mollie: [
    {
      key: "MOLLIE_API_KEY",
      label: "Mollie API key",
      help: "Mollie dashboard → Developers → API keys. Paste the live key (live_…) while in Live mode, the test key (test_…) while in Test mode.",
    },
  ],
  paypal: [
    { key: "PAYPAL_CLIENT_ID", label: "Client ID", help: "PayPal Developer dashboard → Apps & Credentials." },
    { key: "PAYPAL_CLIENT_SECRET", label: "Secret", help: "Shown next to the client ID in the same app." },
  ],
  manual: [],
};

function GatewayKeyForm({
  provider,
  mode,
  savedFields,
  onSaved,
}: {
  provider: GatewayRow["provider"];
  mode: "test" | "live";
  savedFields: string[];
  onSaved: () => void;
}) {
  const fields = GATEWAY_KEY_FIELDS[provider];
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await saveGatewayKeys({ data: { provider, mode, values } });
      toast.success(`${mode === "live" ? "Live" : "Test"} keys saved`);
      setValues({});
      setOpen(false);
      onSaved();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const clear = async () => {
    setBusy(true);
    try {
      await clearGatewayKeys({ data: { provider, mode } });
      toast.success("Keys removed");
      onSaved();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-border/70 bg-muted/30 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold text-foreground">
          {mode === "live" ? "Live" : "Test"} keys
          {savedFields.length > 0 && (
            <span className="ml-1 font-normal text-muted-foreground">· {savedFields.length} saved</span>
          )}
        </p>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="text-[11px] font-semibold text-primary underline underline-offset-2"
        >
          {open ? "Close" : savedFields.length ? "Replace keys" : "Add keys"}
        </button>
      </div>

      {open && (
        <div className="space-y-2">
          {fields.map((f) => (
            <label key={f.key} className="block space-y-1">
              <span className="text-[11px] font-medium text-foreground">
                {f.label}
                {savedFields.includes(f.key) && (
                  <span className="ml-1 text-emerald-600">· saved</span>
                )}
              </span>
              <input
                type="password"
                autoComplete="off"
                placeholder={savedFields.includes(f.key) ? "•••••••• (leave blank to keep)" : f.key}
                value={values[f.key] ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                className={input}
              />
              <span className="block text-[10px] text-muted-foreground">{f.help}</span>
            </label>
          ))}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={save} disabled={busy} className={btn}>
              {busy ? "Saving…" : "Save keys"}
            </button>
            {savedFields.length > 0 && (
              <button
                type="button"
                onClick={clear}
                disabled={busy}
                className="rounded-md border border-border px-3 py-2 text-sm font-medium text-destructive"
              >
                Remove saved keys
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}


function PaymentsSettings({
  maintenanceEnabled,
  maintenanceMessage,
  onChange,
  onSave,
  saving,
}: {
  maintenanceEnabled: boolean;
  maintenanceMessage: string;
  onChange: (patch: { payments_enabled?: boolean; payments_maintenance_message?: string }) => void;
  onSave: () => void;
  saving: boolean;
}) {
  const qc = useQueryClient();
  const [testing, setTesting] = useState<string | null>(null);

  const gateways = useQuery({
    queryKey: ["admin-gateways"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("payment_gateways")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as unknown as GatewayRow[];
    },
  });

  const creds = useQuery({
    queryKey: ["admin-gateway-credentials"],
    queryFn: async () => gatewayCredentialStatus({ data: undefined as never }),
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-gateways"] });

  const setInstalled = async (row: GatewayRow, installed: boolean) => {
    const { error } = await supabase
      .from("payment_gateways")
      .update({ installed, ...(installed ? {} : { is_active: false }) } as never)
      .eq("id", row.id);
    if (error) return toast.error(error.message);
    toast.success(installed ? `${row.label} installed` : `${row.label} removed`);
    refresh();
  };

  const activate = async (row: GatewayRow) => {
    const off = await supabase.from("payment_gateways").update({ is_active: false } as never).neq("id", row.id);
    if (off.error) return toast.error(off.error.message);
    const on = await supabase
      .from("payment_gateways")
      .update({ is_active: true, installed: true } as never)
      .eq("id", row.id);
    if (on.error) return toast.error(on.error.message);
    const settings = await supabase
      .from("site_settings")
      .upsert({ id: true, payment_provider: row.provider } as never);
    if (settings.error) return toast.error(settings.error.message);
    toast.success(`${row.label} is now taking payments`);
    refresh();
    qc.invalidateQueries({ queryKey: ["site-brand"] });
  };

  const setMode = async (row: GatewayRow, mode: "test" | "live") => {
    const { error } = await supabase.from("payment_gateways").update({ mode } as never).eq("id", row.id);
    if (error) return toast.error(error.message);
    refresh();
  };

  const runTest = async (row: GatewayRow) => {
    setTesting(row.id);
    try {
      const result = await testGatewayConnection({ data: { provider: row.provider, mode: row.mode } });
      result.ok ? toast.success(result.message) : toast.error(result.message);
      refresh();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setTesting(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className={card}>
        <div>
          <p className="text-sm font-semibold text-foreground">Payment gateways</p>
          <p className="text-xs text-muted-foreground">
            Install a gateway, test the connection and switch which one takes money. Only one can be active at a time.
          </p>
        </div>

        {gateways.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading gateways…</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {(gateways.data ?? []).map((g) => {
              const meta = PROVIDER_META[g.provider];
              const Icon = meta.Icon;
              const credOk = creds.data?.[g.provider]?.[g.mode] ?? false;
              return (
                <div
                  key={g.id}
                  className={`rounded-xl border p-4 space-y-3 ${
                    g.is_active ? "border-primary bg-primary/5" : "border-border bg-background"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
                        <Icon className="w-4.5 h-4.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">{g.label}</p>
                        <p className="text-[11px] text-muted-foreground">{meta.keys}</p>
                      </div>
                    </div>
                    {g.is_active && (
                      <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
                        Active
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-muted-foreground">{meta.blurb}</p>

                  {g.provider !== "manual" && (
                    <div className="flex items-center gap-2">
                      {(["test", "live"] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMode(g, m)}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold border transition ${
                            g.mode === m
                              ? "bg-foreground text-background border-foreground"
                              : "border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {m === "test" ? "Test mode" : "Live mode"}
                        </button>
                      ))}
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] ${
                          credOk ? "text-emerald-600" : "text-amber-600"
                        }`}
                      >
                        {credOk ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        {credOk ? "Keys found" : "Keys missing"}
                      </span>
                    </div>
                  )}

                  {g.last_check_message && (
                    <p className={`text-[11px] ${g.last_check_ok ? "text-emerald-600" : "text-destructive"}`}>
                      {g.last_check_message}
                    </p>
                  )}

                  {GATEWAY_KEY_FIELDS[g.provider].length > 0 && (
                    <GatewayKeyForm
                      provider={g.provider}
                      mode={g.mode}
                      savedFields={creds.data?.[g.provider]?.fields?.[g.mode] ?? []}
                      onSaved={() => {
                        qc.invalidateQueries({ queryKey: ["admin-gateway-credentials"] });
                        refresh();
                      }}
                    />
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {!g.installed ? (
                      <button type="button" onClick={() => setInstalled(g, true)} className={btn}>
                        Install
                      </button>
                    ) : (
                      <>
                        {!g.is_active && (
                          <button type="button" onClick={() => activate(g)} className={btn}>
                            Use this gateway
                          </button>
                        )}
                        {g.provider !== "manual" && (
                          <button
                            type="button"
                            onClick={() => runTest(g)}
                            disabled={testing === g.id}
                            className="rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground disabled:opacity-50"
                          >
                            {testing === g.id ? "Testing…" : "Test connection"}
                          </button>
                        )}
                        {!g.is_active && (
                          <button
                            type="button"
                            onClick={() => setInstalled(g, false)}
                            className="rounded-md border border-border px-3 py-2 text-sm font-medium text-destructive"
                          >
                            Remove
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <p className="text-[11px] text-muted-foreground">
          Keys you save here are encrypted on the server and never shown again — only whether they are present. Each
          mode (test / live) keeps its own set of keys.
        </p>
      </section>


      <section className={`${card} max-w-xl`}>
        <div>
          <p className="text-sm font-semibold text-foreground">Checkout maintenance</p>
          <p className="text-xs text-muted-foreground">
            Turn payments off temporarily. Bookings are still saved as payment requests.
          </p>
        </div>
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={maintenanceEnabled}
            onChange={(e) => onChange({ payments_enabled: e.target.checked })}
            className="h-4 w-4"
          />
          <span className="text-xs font-medium text-foreground">Online payments enabled</span>
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-foreground">Maintenance message</span>
          <textarea
            rows={3}
            value={maintenanceMessage ?? ""}
            onChange={(e) => onChange({ payments_maintenance_message: e.target.value })}
            className={input}
          />
        </label>
        <button type="button" onClick={onSave} disabled={saving} className={btn}>
          {saving ? "Saving…" : "Save payment settings"}
        </button>
      </section>
    </div>
  );
}

/* ===================== Homepage preview mode ===================== */

function HomepagePreview({
  slides,
  heroImageUrl,
}: {
  slides: HeroSlideRow[];
  heroImageUrl: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [stamp, setStamp] = useState(() => Date.now());

  const resolved = (slides.length ? slides : [{ label: "Amsterdam", image_url: heroImageUrl }])
    .map((s) => ({
      label: s.label,
      image_url: versionedUrl(s.image_url ?? heroImageUrl, stamp),
    }))
    .filter((s) => !!s.image_url);

  const [active, setActive] = useSlideRotation(open ? resolved.length : 0);
  const current = resolved[active] ?? resolved[0];

  return (
    <section className={card}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">Preview mode</p>
          <p className="text-xs text-muted-foreground">
            See the live homepage hero — slides, order and freshly cache-busted images — before visitors do.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setStamp(Date.now());
              setOpen((v) => !v);
            }}
            className="rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
          >
            {open ? "Hide preview" : "Show preview"}
          </button>
          {open && (
            <button
              type="button"
              onClick={() => setStamp(Date.now())}
              className="rounded-md border border-border px-3 py-2 text-xs font-medium text-foreground"
            >
              Refresh images
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {(["desktop", "mobile"] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDevice(d)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium capitalize ${
                  device === d
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border text-muted-foreground"
                }`}
              >
                {d}
              </button>
            ))}
            <span className="text-xs text-muted-foreground">
              {resolved.length} slide{resolved.length === 1 ? "" : "s"} · cache version {stamp}
            </span>
          </div>

          <div className="flex justify-center rounded-lg border border-border bg-background p-3">
            <div
              className={`relative overflow-hidden rounded-lg bg-black ${
                device === "mobile" ? "w-[320px] h-[440px]" : "w-full h-[360px]"
              }`}
            >
              {resolved.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                  No images set yet.
                </div>
              ) : (
                <>
                  <HeroSlideshow slides={resolved} activeIndex={active} />
                  <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/25 to-black/70" />
                  <div className="relative flex h-full flex-col items-center justify-center px-4 text-center">
                    <span className="text-white/90 text-sm" style={{ fontFamily: '"Yellowtail", cursive' }}>
                      Explore Beautiful
                    </span>
                    <span
                      key={current?.label}
                      className="font-sans font-bold uppercase leading-[0.92] tracking-tight text-white animate-[fade-up_0.8s_ease-out_both]"
                      style={{ fontSize: device === "mobile" ? "42px" : "72px" }}
                    >
                      {current?.label || "Amsterdam"}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {resolved.map((s, i) => (
              <button
                key={`${s.image_url}-${i}`}
                type="button"
                onClick={() => setActive(i)}
                className={`rounded-md border px-2 py-1 text-xs ${
                  i === active ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground"
                }`}
              >
                {i + 1}. {s.label || "Untitled"}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
