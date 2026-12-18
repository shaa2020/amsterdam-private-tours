/**
 * Sends one e-mail through whichever free provider is configured.
 *
 *  - RESEND_API_KEY: Resend (free: 3,000 e-mails/month, 100/day). Needs your
 *    own domain verified in Resend before it can mail customers.
 *  - BREVO_API_KEY: Brevo (free: 300 e-mails/day). Can start with a single
 *    verified sender address while you have no domain yet.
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
  return Boolean(process.env["RESEND_API_KEY"] || process.env["BREVO_API_KEY"]);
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

  const resendKey = process.env["RESEND_API_KEY"];
  if (resendKey) {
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
    return;
  }

  const brevoKey = process.env["BREVO_API_KEY"];
  if (brevoKey) {
    // Brevo only sends from a verified sender; BREVO_SENDER overrides the From address.
    const sender = parseFrom(process.env["BREVO_SENDER"] || mail.from);
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": brevoKey,
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { email: sender.email, name: sender.name ?? parseFrom(mail.from).name },
        to: [{ email: mail.to }],
        replyTo: mail.reply_to ? parseFrom(mail.reply_to) : undefined,
        subject: mail.subject,
        htmlContent: mail.html,
        textContent: mail.text || undefined,
        headers,
      }),
    });
    if (!res.ok) await fail(res);
    return;
  }

  throw new EmailProviderError(
    "No email provider configured (RESEND_API_KEY or BREVO_API_KEY).",
    503,
  );
}
