import { SITE_DOMAIN } from "@/config/site";
/**
 * Sends one e-mail through whichever free provider is configured.
 *
 *  - RESEND_API_KEY: Resend (free: 3,000 e-mails/month, 100/day). Needs your
 *    own domain verified in Resend before it can mail customers.
 *  - BREVO_API_KEY: Brevo (free: 300 e-mails/day). Can start with a single
 *    verified sender address while you have no domain yet.
 *  - Otherwise Cloudflare Email Sending through the EMAIL binding in
 *    wrangler.jsonc. Free, but on the free plan it only delivers to addresses
 *    verified in Cloudflare Email Routing (the owner's inbox), so owner alerts
 *    work and guest e-mails need Brevo or Resend.
 *
 * Errors carry `status` so the queue worker can tell rate limits (429) and
 * refusals (403) apart, as it did with the previous provider.
 */
export type OutgoingEmail = {
  to: string;
  from: string;
  reply_to?: string | null;
  subject: string;
  html: string;
  text?: string | null;
  idempotency_key?: string | null;
  unsubscribe_url?: string | null;
};

export class EmailProviderError extends Error {
  constructor(
    message: string,
    public status: number,
    public retryAfterSeconds: number | null = null,
  ) {
    super(message);
  }
}

export function emailProviderConfigured() {
  return Boolean(
    process.env["RESEND_API_KEY"] || process.env["BREVO_API_KEY"] || process.env["CF_EMAIL_BINDING"],
  );
}

function parseFrom(from: string) {
  const m = from.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  return m ? { name: m[1].trim() || undefined, email: m[2].trim() } : { email: from.trim() };
}

async function fail(res: Response): Promise<never> {
  const body = await res.text().catch(() => "");
  const ra = Number(res.headers.get("retry-after"));
  throw new EmailProviderError(
    `Email provider error ${res.status}: ${body.slice(0, 300)}`,
    res.status,
    Number.isFinite(ra) && ra > 0 ? ra : null,
  );
}

export async function sendEmail(mail: OutgoingEmail): Promise<void> {
  const headers: Record<string, string> = {};
  if (mail.unsubscribe_url) {
    headers["List-Unsubscribe"] = `<${mail.unsubscribe_url}>`;
  }

  // Try every configured service in turn: if one refuses (paused account,
  // daily limit, outage), the next one sends the email instead.
  const attempts: Array<() => Promise<void>> = [];
  const resendKey = process.env["RESEND_API_KEY"];
  if (resendKey) {
    attempts.push(async () => {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
          ...(mail.idempotency_key ? { "Idempotency-Key": mail.idempotency_key.slice(0, 256) } : {}),
        },
        body: JSON.stringify({
          from: mail.from,
          to: [mail.to],
          reply_to: mail.reply_to || undefined,
          subject: mail.subject,
          html: mail.html,
          text: mail.text || undefined,
          headers,
        }),
      });
      if (!res.ok) await fail(res);
    });
  }

  const brevoKey = process.env["BREVO_API_KEY"];
  if (brevoKey) {
    attempts.push(async () => {
      // Any address on our own domain is authenticated in Brevo; otherwise use BREVO_SENDER.
      const requested = parseFrom(mail.from);
      const ownDomain = requested.email.toLowerCase().endsWith(`@${SITE_DOMAIN}`);
      const sender = ownDomain ? requested : parseFrom(process.env["BREVO_SENDER"] || mail.from);
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": brevoKey, "Content-Type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          sender: { email: sender.email, name: sender.name ?? parseFrom(mail.from).name },
          to: [{ email: mail.to }],
          replyTo: mail.reply_to ? parseFrom(mail.reply_to) : undefined,
          subject: mail.subject,
          htmlContent: mail.html,
          textContent: mail.text || undefined,
          // Brevo rejects an empty headers object ("headers is blank").
          headers: Object.keys(headers).length ? headers : undefined,
        }),
      });
      if (!res.ok) await fail(res);
    });
  }

  // Cloudflare's own sending: on the free plan it only reaches verified
  // addresses (the owner's inbox), so it is the last resort for team alerts.
  if (process.env["CF_EMAIL_BINDING"]) {
    attempts.push(() => sendWithCloudflare(mail, headers));
  }

  let firstError: unknown = null;
  for (const attempt of attempts) {
    try {
      await attempt();
      return;
    } catch (e) {
      firstError ??= e;
    }
  }
  if (firstError) throw firstError;

  throw new EmailProviderError(
    "No email provider configured (RESEND_API_KEY, BREVO_API_KEY or the Cloudflare EMAIL binding).",
    503,
  );
}

/* ----------------------------- Cloudflare ----------------------------- */

const b64 = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/.{1,76}/g, "$&\r\n");
};
const encodeWord = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s).replace(/\r\n/g, "")}?=`);

function buildMime(mail: OutgoingEmail, from: { name?: string; email: string }, extra: Record<string, string>) {
  const boundary = `qh-${crypto.randomUUID()}`;
  const lines = [
    `From: ${from.name ? `"${encodeWord(from.name)}" ` : ""}<${from.email}>`,
    `To: <${mail.to}>`,
    ...(mail.reply_to ? [`Reply-To: ${mail.reply_to}`] : []),
    `Subject: ${encodeWord(mail.subject)}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${from.email.split("@")[1]}>`,
    "MIME-Version: 1.0",
    ...Object.entries(extra).map(([k, v]) => `${k}: ${v}`),
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(mail.text || mail.html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()),
    `--${boundary}`,
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(mail.html),
    `--${boundary}--`,
    "",
  ];
  return lines.join("\r\n");
}

async function sendWithCloudflare(mail: OutgoingEmail, extra: Record<string, string>) {
  // Runtime-only modules of the Workers platform; kept out of the bundler's reach.
  const workersMod = "cloudflare:workers";
  const emailMod = "cloudflare:email";
  const { env } = (await import(/* @vite-ignore */ workersMod)) as { env: Record<string, any> };
  const { EmailMessage } = (await import(/* @vite-ignore */ emailMod)) as { EmailMessage: any };
  const binding = env[process.env["CF_EMAIL_BINDING"] as string];
  if (!binding) throw new EmailProviderError("Cloudflare EMAIL binding missing.", 503);
  const from = parseFrom(mail.from);
  try {
    await binding.send(new EmailMessage(from.email, mail.to, buildMime(mail, from, extra)));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // Free plan: only verified addresses. Treat as a refusal, not something to retry.
    throw new EmailProviderError(`Cloudflare email refused: ${msg.slice(0, 200)}`, 403);
  }
}
