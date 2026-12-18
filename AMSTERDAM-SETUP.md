# Amsterdam Private Tours — go-live guide

This branch is the **Amsterdam edition** of the Lisbon website, rebuilt for **private day tours
by car**: one price per group of up to 6 guests. It has the same booking engine, admin panel,
payments, driver app and e-mails as the Lisbon site, and runs **without Lovable**: free
Cloudflare Workers for the website and a free Supabase project for the database.

> Do **not** merge this branch into the Lisbon `main` branch: that would turn the Lisbon site into
> the Amsterdam site. It belongs in its own project.

---

## What is already done

| Area | Status |
|---|---|
| Business name, domain, city, timezone, phone, address, legal line, max group size | One file: `src/config/site.ts` |
| Group pricing | Tours are priced per group (1–6 guests) by default; tick "per person" on a tour in Admin → Tours to change one |
| SEO: titles, canonical URLs, schema.org, sitemap, robots.txt, hreflang | Built from `SITE_DOMAIN` |
| Landing pages | `/amsterdam-private-tours`, `/zaanse-schans-private-tours`, `/volendam-marken-private-tours`, `/keukenhof-tulip-tours`, `/amsterdam-cruise-port-tours` |
| Travel guide section | `/amsterdam-guide` |
| Home, About, Tours, FAQ, Contact, Pricing guide, Terms, Privacy | Amsterdam copy, Dutch law, Dutch record retention |
| Hotel pick-up search | Limited to central Amsterdam (inside the A10 ring) |
| Cruise arrivals (admin) | Amsterdam port source |
| Invoices | "AMSTERDAM" header, Dutch VAT (BTW) wording |
| AI blog writer, AI tour builder, web research | Amsterdam prompts and categories |
| Starter content | `supabase/seed/amsterdam-seed.sql`: 9 group-priced tours (8 day tours + Schiphol transfer), 3 meeting points, FAQs, custom-tour options, destinations, travel-guide categories, AI knowledge |
| Social sharing image | `public/social-banner.jpg` |
| Languages | English live; Dutch and German ready to switch on (step 7) |

---

## Before you start: things only you can confirm

1. **Permission to operate.** Amsterdam is strict about motorised vehicles in the centre and
   about paid passenger transport. Driving guests for money in a car or van needs a taxi/passenger
   transport licence (Kiwa register, chauffeur's card, blue plates) or a licensed partner. Check
   that each pickup point in the seed is a legal place to stop.
2. **Business registration.** You need a KvK number and a BTW (VAT) number. Ask an accountant
   which VAT rate applies to your tours. The invoice text says prices include Dutch VAT and has
   no rate breakdown.
3. **Prices.** The seed prices (€85–€520 per group) are starting suggestions. Review them all.

---

## Step 1 — Fill in your details (2 minutes)

Open `src/config/site.ts` and change the lines marked `TODO`:

```ts
export const SITE_DOMAIN = "your-domain.com"; // your domain, no https://, no www
export const BRAND_NAME = "Amsterdam Private Tours"; // your business name
export const CONTACT_PHONE = "+31 20 000 0000";
export const WHATSAPP_PHONE = "+31200000000";
export const ADDRESS_LINE1 = "Prins Hendrikkade 1";
export const ADDRESS_LINE2 = "1012 JD Amsterdam, Netherlands";
export const LEGAL_LINE = "KvK 00000000 · BTW NL000000000B01";
```

Everything else (links, e-mails, SEO, robots.txt, sitemap) follows automatically. Also replace
"Amsterdam Private Tours" in `public/llms.txt`, `public/manifest*.json` and
`supabase/seed/amsterdam-seed.sql` (static files that can't read the config).

## Step 2 — Database: a free Supabase project ✅ done

Already set up: Supabase project **amsterdam-tours** (`neezvtlvsyvqsitvsccu`, Frankfurt, free
plan) with every table, security rule, the `media` storage bucket, the scheduled jobs and the
Amsterdam starter content. The cron secret is stored in its Vault.

Its public URL and publishable key are already in `.env` and `wrangler.jsonc`. The one value you
need from it is the **service_role key**: Supabase → Project Settings → API Keys → *Legacy API
keys* → `service_role` → Reveal. It is secret: it only goes into Cloudflare.

For another fresh install: run `supabase/install/install.sql`, then
`supabase/seed/amsterdam-seed.sql`, in the SQL Editor (rebuild the first with
`python3 scripts/make-install-sql.py` after changing migrations).

## Step 3 — Website: free Cloudflare Workers

Cloudflare's free plan allows commercial use and 100,000 requests a day.

1. Sign up at [cloudflare.com](https://dash.cloudflare.com/sign-up) (free).
2. **Workers & Pages → Create → Import a repository**, connect GitHub and pick the Amsterdam
   repository.
3. Build settings: build command `bun run build`, deploy command `npx wrangler deploy`.
4. **Settings → Variables and secrets**. The Supabase URL and publishable key are already in the
   code. Add these as **secrets** (type *Secret*):

   | Name | Value |
   |---|---|
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role key |
   | `CRON_SECRET` | the value Claude gave you (it must match the `cron_secret` stored in Supabase Vault) |
   | `GUIDE_SESSION_SECRET` | another long random string |
   | `GATEWAY_SECRET_ENC_KEY` | another long random string (encrypts payment keys) |
   | `RESEND_API_KEY` *or* `BREVO_API_KEY` | e-mail, see step 5 |
   | `AI_API_KEY` | optional: free Google Gemini key for the admin AI tools ([get one](https://aistudio.google.com/apikey)) |

5. Deploy. The site is live at `https://amsterdam-tours.<your-account>.workers.dev`.
6. Back in Supabase → SQL Editor, tell the scheduled jobs where the site is (the matching
   `cron_secret` is already stored):
   ```sql
   select vault.create_secret('https://amsterdam-tours.<your-account>.workers.dev', 'site_url');
   ```
   Until then e-mails stay queued and reminders don't run. When you move to your own domain,
   update it: `select vault.update_secret((select id from vault.secrets where name = 'site_url'), 'https://<your domain>');`
7. Supabase → **Authentication → URL Configuration**: set the Site URL to the site address and
   add `https://<site address>/**` to the redirect URLs.

## Step 4 — Your admin account

1. Supabase → **Authentication → Users → Add user**: your e-mail and a strong password
   (tick *Auto confirm*).
2. SQL Editor:
   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'owner' from auth.users where email = 'you@example.com';
   ```
3. Sign in at `/admin/login`. Add the rest of your team under **Admin → Team**.

No account is created by the migrations: the old Lisbon admin login is not part of this install.

## Step 5 — E-mail (free)

Booking confirmations, reminders and team alerts go out through one of:

- **Resend** (free: 3,000 e-mails/month): needs your own domain, verified in Resend
  (Domains → Add). Use this once you have a domain. Secret: `RESEND_API_KEY`.
- **Brevo** (free: 300 e-mails/day): works before you have a domain, with one verified sender
  address. Secrets: `BREVO_API_KEY`, and `BREVO_SENDER` = `Your Name <you@yourmail.com>`.
  Mail from a gmail/outlook address via Brevo often lands in spam; switch to Resend with your
  domain as soon as you can.

Login and password-reset e-mails for the admin come from Supabase itself (free, a few per hour).

## Step 6 — Settings, photos and payments (Admin panel)

- **Admin → Settings**: contact e-mail, phone, WhatsApp, Google review link, owner notification
  e-mail, footer legal line, and the **hero slides and photos**. The site ships with no photos:
  upload them for the hero, the About page and each tour (**Admin → Tours**). Upload a logo
  here too; until then your business name is shown as text.
- **Admin → Meetup points**: check the pickup points.
- **Payments**: **Mollie** (iDEAL, cards; no monthly fee, you pay per transaction) or PayPal.
  Stripe in this code ran through Lovable and is not available on this install.

## Your own domain (later)

Buy a domain (about €10/year), then in Cloudflare: **Workers & Pages → amsterdam-tours →
Settings → Domains & Routes → Add → Custom domain**. Put the domain in `src/config/site.ts`
(`SITE_DOMAIN`), update `site_url` in Vault (step 3.6) and the Supabase URL configuration
(step 3.7), and verify the domain in Resend for e-mail. Then check:

- `https://<your domain>/robots.txt` shows your domain in the Sitemap line
- `https://<your domain>/sitemap.xml` lists the Amsterdam pages
- Submit the sitemap in Google Search Console.

## Step 7 — Turn on Dutch and German (optional, recommended)

The translation scripts use the same free Gemini key (`AI_API_KEY`). On your computer (or ask
Claude Code), with `AI_API_KEY`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` set:

```bash
node scripts/i18n-extract.mjs > /tmp/strings.json
node scripts/i18n-translate.mjs nl && node scripts/i18n-translate.mjs de
node scripts/i18n-content.mjs nl && node scripts/i18n-content.mjs de
```

Then in `src/lib/i18n/core.ts` set `export const LOCALES: readonly Locale[] = ["en", "nl", "de"];`

That adds `/nl` and `/de` versions of every page, the language switcher, and hreflang tags.
Until then the site is English only and the switcher stays hidden.

## Step 8 — TeamInbox (optional)

To handle Amsterdam WhatsApp, Instagram and e-mail in TeamInbox, and see Amsterdam bookings
there, follow `docs/guides/amsterdam-workspace.md` in the `tuktuk-connect-hub` repository.

---

## Final check before announcing

- [ ] Book a test tour end to end (payment, confirmation e-mail, booking in Admin → Bookings)
- [ ] Hotel pick-up search finds an Amsterdam hotel
- [ ] WhatsApp button opens your number
- [ ] Footer shows your KvK/BTW
- [ ] Every tour has a photo and a price you agree with
- [ ] Old Lisbon admin password changed on the Lisbon site (it is visible in the public Lisbon repo)
