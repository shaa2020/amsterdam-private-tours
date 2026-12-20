import { createContext, createElement, useContext, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getPublicSiteSettings } from "./cms.functions";
import { DEFAULT_GROUP_TIERS, parseGroupTiers, type GroupTier } from "./pricing";
import { versionedUrl } from "./media";

import {
  ADDRESS_LINE1,
  ADDRESS_LINE2,
  BRAND_NAME,
  BRAND_TAGLINE,
  CITY,
  CITY_LOCAL,
  CONTACT_EMAIL,
  CONTACT_PHONE,
  COUNTRY,
  LEGAL_LINE,
  WHATSAPP_PHONE,
  isRealPhone,
} from "@/config/site";
export const DEFAULT_BRAND_NAME = BRAND_NAME;
export const DEFAULT_BRAND_TAGLINE = BRAND_TAGLINE;
/** No bundled logo: the business name is shown as text until a logo is uploaded in Admin → Settings. */
export const DEFAULT_BRAND_LOGO: string | null = null;

export const DEFAULT_BUSINESS = {
  contactEmail: CONTACT_EMAIL,
  contactPhone: CONTACT_PHONE,
  whatsappPhone: WHATSAPP_PHONE,
  addressLine1: ADDRESS_LINE1,
  addressLine2: ADDRESS_LINE2,
  city: CITY_LOCAL,
  country: COUNTRY,
  instagramUrl: "",
  facebookUrl: "",
  twitterUrl: "",
  footerTagline: "",
  footerLegal: LEGAL_LINE,
};

export const DEFAULT_CUSTOM_TOUR = {
  eyebrow: "Build your own",
  title: `Design Your Private ${CITY} Tour`,
  subtitle:
    "Pick your vehicle, destinations, and extras. Live pricing — book now or request a quote.",
};

export const DEFAULT_HOTEL_PICKUP_FEE_CENTS = 0;

export const DEFAULT_OFFER_BAR = {
  enabled: false,
  text: "Book direct and save",
  code: null as string | null,
};

export const DEFAULT_WHATSAPP_REPLY_LINE = "We usually reply within minutes";

export type OfferBar = typeof DEFAULT_OFFER_BAR;

export type ExitPopup = {
  enabled: boolean;
  headline: string;
  subtext: string | null;
  code: string | null;
  ctaLabel: string;
};

export const DEFAULT_EXIT_POPUP: ExitPopup = {
  enabled: false,
  headline: `Before you go — ${CITY} is better with a local driver`,
  subtext:
    "Book direct with a small local team. One price for your group, free cancellation up to 24h before your tour.",
  code: null,
  ctaLabel: "See tours",
};

function mapExitPopup(d: any): ExitPopup {
  return {
    enabled: d?.exit_popup_enabled === true,
    headline: (d?.exit_popup_headline || "").trim() || DEFAULT_EXIT_POPUP.headline,
    subtext: (d?.exit_popup_subtext || "").trim() || null,
    code: (d?.exit_popup_code || "").trim() || null,
    ctaLabel: (d?.exit_popup_cta_label || "").trim() || DEFAULT_EXIT_POPUP.ctaLabel,
  };
}

export type PromoBannerTheme = "gold" | "ink" | "sunset";

export type PromoBanner = {
  enabled: boolean;
  headline: string;
  subtext: string | null;
  code: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  theme: PromoBannerTheme;
  startsAt: string | null;
  endsAt: string | null;
};

export const DEFAULT_PROMO_BANNER: PromoBanner = {
  enabled: false,
  headline: `Summer in ${CITY} — 10% off private tours`,
  subtext: null,
  code: null,
  ctaLabel: "See tours",
  ctaUrl: "/tours",
  theme: "gold",
  startsAt: null,
  endsAt: null,
};

function mapPromoBanner(d: any): PromoBanner {
  const theme = String(d?.promo_banner_theme || "gold");
  return {
    enabled: d?.promo_banner_enabled === true,
    headline: (d?.promo_banner_headline || "").trim() || DEFAULT_PROMO_BANNER.headline,
    subtext: (d?.promo_banner_subtext || "").trim() || null,
    code: (d?.promo_banner_code || "").trim() || null,
    ctaLabel: (d?.promo_banner_cta_label || "").trim() || null,
    ctaUrl: (d?.promo_banner_cta_url || "").trim() || null,
    theme: (["gold", "ink", "sunset"].includes(theme) ? theme : "gold") as PromoBannerTheme,
    startsAt: d?.promo_banner_starts_at ?? null,
    endsAt: d?.promo_banner_ends_at ?? null,
  };
}

/** True when the banner is on and inside its scheduled window. */
export function isPromoBannerLive(p: PromoBanner, now: Date = new Date()): boolean {
  if (!p.enabled) return false;
  if (p.startsAt && now < new Date(p.startsAt)) return false;
  if (p.endsAt && now > new Date(p.endsAt)) return false;
  return true;
}


function mapOfferBar(d: any): OfferBar {
  return {
    enabled: d?.offer_bar_enabled === true,
    text: d?.offer_bar_text || DEFAULT_OFFER_BAR.text,
    code: (d?.offer_bar_code || "").trim() || null,
  };
}

export type BusinessInfo = typeof DEFAULT_BUSINESS;
export type CustomTourHero = typeof DEFAULT_CUSTOM_TOUR;

export type HeroSlide = { label: string; image_url: string | null };

function mapHeroSlides(d: any, stamp?: string | number | null): HeroSlide[] {
  const raw = (d as any)?.hero_slides;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((s: any) => s && typeof s === "object")
    .map((s: any) => ({
      label: String(s.label ?? "").trim(),
      image_url: versionedUrl(s.image_url ? String(s.image_url) : null, stamp),
    }))
    .filter((s: HeroSlide) => s.label || s.image_url);
}

export type SiteBrand = {
  brandName: string;
  logoUrl: string | null;
  heroImageUrl: string | null;
  aboutImageUrl: string | null;
  heroSlides: HeroSlide[];
  business: BusinessInfo;
  customTour: CustomTourHero;
  hotelPickupFeeCents: number;
  /** True when visitors can pay online (a payment provider is connected). */
  onlinePayments: boolean;
  /** "Meet your driver" profile; null until a photo and text are set. */
  driver: { name: string; photoUrl: string; bio: string } | null;
  bookingCutoffHours: number;
  offerBar: OfferBar;
  promoBanner: PromoBanner;
  exitPopup: ExitPopup;
  groupTiers: GroupTier[];
  groupDiscountEnabled: boolean;
  whatsappReplyLine: string;
  googleReviewUrl: string | null;
};

function mapBusiness(d: any): BusinessInfo {
  return {
    contactEmail: d?.contact_email || DEFAULT_BUSINESS.contactEmail,
    contactPhone: isRealPhone(d?.contact_phone) ? d.contact_phone : isRealPhone(DEFAULT_BUSINESS.contactPhone) ? DEFAULT_BUSINESS.contactPhone : "",
    whatsappPhone: isRealPhone(d?.whatsapp_phone) ? d.whatsapp_phone : isRealPhone(DEFAULT_BUSINESS.whatsappPhone) ? DEFAULT_BUSINESS.whatsappPhone : "",
    addressLine1: d?.address_line1 || DEFAULT_BUSINESS.addressLine1,
    addressLine2: d?.address_line2 || DEFAULT_BUSINESS.addressLine2,
    city: d?.city || DEFAULT_BUSINESS.city,
    country: d?.country || DEFAULT_BUSINESS.country,
    instagramUrl: d?.instagram_url || DEFAULT_BUSINESS.instagramUrl,
    facebookUrl: d?.facebook_url || DEFAULT_BUSINESS.facebookUrl,
    twitterUrl: d?.twitter_url || DEFAULT_BUSINESS.twitterUrl,
    footerTagline: d?.footer_tagline || DEFAULT_BUSINESS.footerTagline,
    footerLegal: d?.footer_legal || DEFAULT_BUSINESS.footerLegal,
  };
}

function mapCustomTour(d: any): CustomTourHero {
  return {
    eyebrow: d?.custom_tour_eyebrow || DEFAULT_CUSTOM_TOUR.eyebrow,
    title: d?.custom_tour_title || DEFAULT_CUSTOM_TOUR.title,
    subtitle: d?.custom_tour_subtitle || DEFAULT_CUSTOM_TOUR.subtitle,
  };
}

export const SITE_BRAND_KEY = ["site-brand"] as const;

/** Shapes the raw settings row into the brand object used across the site. */
export function mapSiteBrand(data: any): SiteBrand {
  const stamp = (data as any)?.updated_at ?? null;
  return {
    brandName: (data as any)?.brand_name || DEFAULT_BRAND_NAME,
    logoUrl: versionedUrl((data as any)?.logo_url, stamp) ?? DEFAULT_BRAND_LOGO,
    heroImageUrl: versionedUrl((data as any)?.hero_image_url, stamp),
    aboutImageUrl: versionedUrl((data as any)?.about_image_url, stamp),
    heroSlides: mapHeroSlides(data, stamp),
    business: mapBusiness(data),
    customTour: mapCustomTour(data),
    hotelPickupFeeCents:
      Number((data as any)?.hotel_pickup_fee_cents ?? DEFAULT_HOTEL_PICKUP_FEE_CENTS) || 0,
    onlinePayments: (data as any)?.online_payments === true,
    driver:
      (data as any)?.driver_photo_url && (data as any)?.driver_bio
        ? {
            name: String((data as any)?.driver_name || ""),
            photoUrl: versionedUrl((data as any).driver_photo_url, stamp) as string,
            bio: String((data as any).driver_bio),
          }
        : null,
    bookingCutoffHours: Number.isFinite(Number((data as any)?.booking_cutoff_hours)) ? Number((data as any)?.booking_cutoff_hours) : 3,
    offerBar: mapOfferBar(data),
    promoBanner: mapPromoBanner(data),
    exitPopup: mapExitPopup(data),
    groupTiers: parseGroupTiers((data as any)?.group_discount_tiers),
    groupDiscountEnabled: (data as any)?.group_discount_enabled !== false,
    whatsappReplyLine: (data as any)?.whatsapp_reply_line || DEFAULT_WHATSAPP_REPLY_LINE,
    googleReviewUrl: extractGoogleReviewUrl((data as any)?.google_review_url),
  };
}

/** Extracts the first Google review/maps URL from pasted text. */
function extractGoogleReviewUrl(raw: unknown): string | null {
  if (!raw || typeof raw !== "string") return null;
  const url = raw.match(
    /https:\/\/(?:g\.page\/[^\s<>"']+|search\.google\.com\/local\/writereview\?[^\s<>"']+|maps\.app\.goo\.gl\/[^\s<>"']+|(?:www\.)?google\.com\/maps[^\s<>"']*)/i,
  )?.[0];
  return url || null;
}

const SiteBrandContext = createContext<SiteBrand | null>(null);

/**
 * Seeds the site brand synchronously from route loader data so the server
 * render and the client's first render are identical (no hydration mismatch,
 * no logo/hero flash).
 */
export function SiteBrandProvider({ brand, children }: { brand: SiteBrand; children: ReactNode }) {
  return createElement(SiteBrandContext.Provider, { value: brand }, children);
}

export function useSiteBrand() {
  const fetchBrand = useServerFn(getPublicSiteSettings);
  const seeded = useContext(SiteBrandContext);

  const query = useQuery({
    queryKey: SITE_BRAND_KEY,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<SiteBrand> => mapSiteBrand(await fetchBrand()),
    initialData: seeded ?? undefined,

    placeholderData: {
      brandName: DEFAULT_BRAND_NAME,
      logoUrl: DEFAULT_BRAND_LOGO,
      heroImageUrl: null,
      aboutImageUrl: null,
      heroSlides: [],
      business: DEFAULT_BUSINESS,
      customTour: DEFAULT_CUSTOM_TOUR,
      hotelPickupFeeCents: DEFAULT_HOTEL_PICKUP_FEE_CENTS,
      onlinePayments: false,
      driver: null,
      bookingCutoffHours: 3,
      offerBar: DEFAULT_OFFER_BAR,
      promoBanner: DEFAULT_PROMO_BANNER,
      exitPopup: DEFAULT_EXIT_POPUP,
      groupTiers: DEFAULT_GROUP_TIERS,
      groupDiscountEnabled: true,
      whatsappReplyLine: DEFAULT_WHATSAPP_REPLY_LINE,
      googleReviewUrl: null,
    },
  });

  return {
    ...query,
    brandName: query.data?.brandName ?? DEFAULT_BRAND_NAME,
    logoUrl: query.data?.logoUrl ?? DEFAULT_BRAND_LOGO,
    heroImageUrl: query.data?.heroImageUrl ?? null,
    aboutImageUrl: query.data?.aboutImageUrl ?? null,
    heroSlides: query.data?.heroSlides ?? [],
    business: query.data?.business ?? DEFAULT_BUSINESS,
    customTour: query.data?.customTour ?? DEFAULT_CUSTOM_TOUR,
    hotelPickupFeeCents: query.data?.hotelPickupFeeCents ?? DEFAULT_HOTEL_PICKUP_FEE_CENTS,
    onlinePayments: query.data?.onlinePayments ?? false,
    driver: query.data?.driver ?? null,
    bookingCutoffHours: query.data?.bookingCutoffHours ?? 3,
    offerBar: query.data?.offerBar ?? DEFAULT_OFFER_BAR,
    promoBanner: query.data?.promoBanner ?? DEFAULT_PROMO_BANNER,
    exitPopup: query.data?.exitPopup ?? DEFAULT_EXIT_POPUP,
    groupTiers: query.data?.groupTiers ?? DEFAULT_GROUP_TIERS,
    groupDiscountEnabled: query.data?.groupDiscountEnabled ?? true,
    whatsappReplyLine: query.data?.whatsappReplyLine ?? DEFAULT_WHATSAPP_REPLY_LINE,
    googleReviewUrl: query.data?.googleReviewUrl ?? null,
  };
}
