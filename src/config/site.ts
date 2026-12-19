/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  SITE CONFIG — the one file to edit for this city / brand / domain.
 * ─────────────────────────────────────────────────────────────────────────────
 *  Every URL, e-mail sender, timezone, phone number and SEO tag on the site is
 *  built from these values. To go live on your own domain, change SITE_DOMAIN
 *  below (no "https://", no "www.") and redeploy. Nothing else needs touching.
 *
 *  Values the owner can also change later in Admin → Settings (stored in the
 *  database) take priority over the contact defaults here.
 */

/** Your domain, e.g. "amsterdamprivatetours.com". */
export const SITE_DOMAIN = "queholland.com";
export const SITE_URL = `https://${SITE_DOMAIN}`;
/** Domain used for outgoing e-mail (authenticated in Brevo). */
export const EMAIL_SENDER_DOMAIN = SITE_DOMAIN;

export const CITY = "Amsterdam";
/** City name as locals write it (used in addresses). */
export const CITY_LOCAL = "Amsterdam";
export const COUNTRY = "Netherlands";
export const COUNTRY_CODE = "NL";
export const TIMEZONE = "Europe/Amsterdam";
export const CURRENCY = "EUR";
export const LATITUDE = 52.3676;
export const LONGITUDE = 4.9041;

/** Business name, used in every page title, e-mail and invoice. */
export const BRAND_NAME = "QUE Holland";
export const BRAND_TAGLINE = "Private day tours by car";

/** Private tours are priced per group. One price covers 1 up to this many guests. */
export const GROUP_MAX_GUESTS = 6;

/** Defaults until set in Admin → Settings. Replace with your real details. */
export const CONTACT_EMAIL = `info@${SITE_DOMAIN}`;
/* Empty = not shown anywhere on the site. Set the real values in Admin → Settings
   (or here). Phone and WhatsApp buttons appear automatically once a number is set. */
export const CONTACT_PHONE: string = ""; // e.g. "+31 6 1234 5678"
export const WHATSAPP_PHONE: string = ""; // e.g. "+31612345678"
export const ADDRESS_LINE1: string = ""; // e.g. street and number
export const ADDRESS_LINE2 = "Amsterdam, Netherlands";
export const POSTAL_CODE: string = "";
/** Shown in the footer. Dutch businesses show their KvK and BTW numbers. */
export const LEGAL_LINE: string = ""; // e.g. "KvK 12345678 · BTW NL123456789B01"

/** Cruise-ship arrivals source (Admin → Cruise arrivals). */
export const CRUISE_PORT_NAME = "Amsterdam Cruise Port (PTA)";
export const CRUISE_SOURCE_URL = "https://cruisedig.com/ports/amsterdam-netherlands";

/** Path of the city travel guide section. */
export const GUIDE_PATH = "/amsterdam-guide";
export const GUIDE_TITLE = "Amsterdam Travel Guide";

export const PHONE_TEL = CONTACT_PHONE ? `tel:${CONTACT_PHONE.replace(/\s+/g, "")}` : "";
export const WHATSAPP_DIGITS = WHATSAPP_PHONE.replace(/\D/g, "");

/** True when a phone value is a real number (not empty or a 0000 placeholder). */
export function isRealPhone(v?: string | null): v is string {
  const d = (v || "").replace(/\D/g, "");
  return d.length >= 8 && !/0{6,}/.test(d);
}

/** Absolute URL on this site. */
export const siteUrl = (path = "/") => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
