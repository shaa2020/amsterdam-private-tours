import React from "react";
import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
  Row,
  Column,
} from "@react-email/components";
import type { TemplateEntry } from "./registry";

import { SITE_URL, BRAND_NAME, BRAND_TAGLINE } from "@/config/site";

export interface BookingNoticeProps {
  brandName?: string;
  heading?: string;
  intro?: string;
  outro?: string;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  rows?: { label: string; value: string }[];
  previewText?: string;
  contactEmail?: string;
  contactPhone?: string;
  whatsappUrl?: string;
  addressLine?: string;
  legalLine?: string;
  /** Small label above the heading, e.g. "Booking confirmed". */
  eyebrow?: string;
  /** "guest" mails carry help and footer links; "team" mails are internal alerts. */
  audience?: "guest" | "team" | "account";
}

/* Brand: black, red and white. Inline styles only: email clients ignore <style>. */
const INK = "#0a0a0a";
const RED = "#d71920";
const MUTED = "#6b6b6b";
const LINE = "#e8e8e6";
const font = "'Helvetica Neue', Helvetica, Arial, sans-serif";

const main = { backgroundColor: "#f3f3f1", fontFamily: font, margin: 0, padding: "24px 0" };
const container = { maxWidth: "600px", margin: "0 auto", padding: "0 12px" };
const header = { backgroundColor: INK, borderRadius: "14px 14px 0 0", padding: "22px 28px" };
const card = { backgroundColor: "#ffffff", borderRadius: "0 0 14px 14px", padding: "34px 28px 30px" };
const eyebrowStyle = {
  display: "inline-block",
  backgroundColor: "#fdecec",
  color: RED,
  borderRadius: "999px",
  fontSize: "11px",
  fontWeight: 700,
  letterSpacing: "1.2px",
  textTransform: "uppercase" as const,
  padding: "5px 12px",
  margin: "0 0 16px",
};
const h1 = { color: INK, fontSize: "26px", lineHeight: "32px", fontWeight: 700, margin: "0 0 14px", letterSpacing: "-0.3px" };
const p = { color: "#333333", fontSize: "15px", lineHeight: "24px", margin: "0 0 14px" };
const detailsWrap = { border: `1px solid ${LINE}`, borderRadius: "12px", margin: "22px 0 26px", overflow: "hidden" as const };
const detailsHead = { backgroundColor: INK, padding: "14px 18px" };
const rowLabel = { color: MUTED, fontSize: "13px", lineHeight: "20px", margin: 0 };
const rowValue = { color: INK, fontSize: "14px", lineHeight: "20px", fontWeight: 600, margin: 0, textAlign: "right" as const };
const btn = {
  backgroundColor: RED,
  color: "#ffffff",
  borderRadius: "999px",
  display: "inline-block",
  fontSize: "15px",
  fontWeight: 700,
  padding: "14px 30px",
  textDecoration: "none",
};
const helpBox = { backgroundColor: "#f7f7f5", borderRadius: "12px", padding: "18px 20px", margin: "26px 0 0" };
const small = { color: MUTED, fontSize: "12px", lineHeight: "19px", margin: "0 0 4px" };
const footerLink = { color: INK, fontSize: "12px", fontWeight: 600, textDecoration: "none" };

const paragraphs = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((block, i) => (
      <Text key={i} style={p}>
        {block}
      </Text>
    ));

const BookingNotice = ({
  brandName = BRAND_NAME,
  heading = "Your booking",
  intro = "",
  outro = "",
  ctaLabel,
  ctaUrl,
  rows = [],
  previewText,
  contactEmail,
  contactPhone,
  whatsappUrl,
  addressLine,
  legalLine,
  eyebrow,
  audience = "guest",
}: BookingNoticeProps) => {
  const ref = rows.find((r) => /reference/i.test(r.label));
  const detailRows = rows.filter((r) => r !== ref);
  const guest = audience === "guest";
  const account = audience === "account";

  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>{previewText || heading}</Preview>
      <Body style={main}>
        <Container style={container}>
          {/* Header */}
          <Section style={header}>
            <Row>
              <Column>
                <Link href={SITE_URL}>
                  <Img src={`${SITE_URL}/email/logo-white.png`} width="88" height="60" alt={brandName} style={{ display: "block" }} />
                </Link>
              </Column>
              <Column align="right" style={{ verticalAlign: "middle" }}>
                <Text style={{ color: "#bdbdbd", fontSize: "12px", lineHeight: "18px", margin: 0 }}>
                  {guest ? BRAND_TAGLINE : account ? "Admin account" : "Team alert"}
                  <br />
                  <span style={{ color: "#ffffff" }}>from Amsterdam</span>
                </Text>
              </Column>
            </Row>
          </Section>
          <Section style={{ backgroundColor: RED, height: "4px", lineHeight: "4px", fontSize: "1px" }}>&nbsp;</Section>

          {/* Body */}
          <Section style={card}>
            {eyebrow ? <Text style={eyebrowStyle}>{eyebrow}</Text> : null}
            <Heading style={h1}>{heading}</Heading>
            {intro ? paragraphs(intro) : null}

            {rows.length > 0 ? (
              <Section style={detailsWrap}>
                <Section style={detailsHead}>
                  <Row>
                    <Column>
                      <Text style={{ color: "#bdbdbd", fontSize: "11px", letterSpacing: "1.2px", margin: 0, textTransform: "uppercase" }}>
                        {guest ? "Your booking" : "Details"}
                      </Text>
                    </Column>
                    {ref ? (
                      <Column align="right">
                        <Text style={{ color: "#ffffff", fontSize: "15px", fontWeight: 700, letterSpacing: "1px", margin: 0 }}>
                          {ref.value}
                        </Text>
                      </Column>
                    ) : null}
                  </Row>
                </Section>
                {detailRows.map((r, i) => (
                  <Section
                    key={r.label + i}
                    style={{ padding: "12px 18px", borderTop: i === 0 ? "0" : `1px solid ${LINE}` }}
                  >
                    <Row>
                      <Column style={{ width: "42%", verticalAlign: "top" }}>
                        <Text style={rowLabel}>{r.label}</Text>
                      </Column>
                      <Column style={{ verticalAlign: "top" }}>
                        <Text
                          style={
                            /total|due|refund/i.test(r.label)
                              ? { ...rowValue, fontSize: "16px", fontWeight: 700 }
                              : rowValue
                          }
                        >
                          {r.value}
                        </Text>
                      </Column>
                    </Row>
                  </Section>
                ))}
              </Section>
            ) : null}

            {ctaLabel && ctaUrl ? (
              <Section style={{ margin: "4px 0 24px" }}>
                <Link href={ctaUrl} style={btn}>
                  {ctaLabel} →
                </Link>
              </Section>
            ) : null}

            {outro ? paragraphs(outro) : null}

            {guest ? (
              <Section style={helpBox}>
                <Text style={{ ...p, fontWeight: 700, color: INK, margin: "0 0 4px" }}>Questions about your day?</Text>
                <Text style={{ ...p, fontSize: "14px", margin: 0 }}>
                  Just reply to this email
                  {whatsappUrl ? (
                    <>
                      {" "}or{" "}
                      <Link href={whatsappUrl} style={{ color: RED, fontWeight: 600 }}>
                        message us on WhatsApp
                      </Link>
                    </>
                  ) : null}
                  . A real person from our local team will answer.
                </Text>
              </Section>
            ) : null}
          </Section>

          {/* Footer */}
          <Section style={{ padding: "26px 16px 8px", textAlign: "center" as const }}>
            <Img
              src={`${SITE_URL}/email/logo-black.png`}
              width="58"
              height="39"
              alt={brandName}
              style={{ display: "block", margin: "0 auto 12px" }}
            />
            {guest ? (
              <Text style={{ ...small, margin: "0 0 12px" }}>
                <Link href={`${SITE_URL}/tours`} style={footerLink}>Day tours</Link>
                {"   ·   "}
                <Link href={`${SITE_URL}/booking/manage`} style={footerLink}>Manage booking</Link>
                {"   ·   "}
                <Link href={`${SITE_URL}/contact`} style={footerLink}>Contact</Link>
              </Text>
            ) : null}
            <Text style={small}>
              {brandName} · Private day tours from Amsterdam by car
            </Text>
            {addressLine ? <Text style={small}>{addressLine}</Text> : null}
            {contactEmail || contactPhone ? (
              <Text style={small}>{[contactEmail, contactPhone].filter(Boolean).join("  ·  ")}</Text>
            ) : null}
            {legalLine ? <Text style={small}>{legalLine}</Text> : null}
            <Text style={{ ...small, color: "#9a9a9a", marginTop: "10px" }}>
              {guest
                ? `You are receiving this email because you booked or contacted ${brandName}.`
                : account
                  ? `Sent because of a request for your ${brandName} admin account.`
                  : `Internal alert from your ${brandName} website.`}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
};

export const template = {
  component: BookingNotice,
  subject: (data: Record<string, any>) =>
    (data["subject"] as string) || "A message about your booking",
  displayName: "Booking notice",
  previewData: {
    brandName: BRAND_NAME,
    eyebrow: "Booking confirmed",
    heading: "Your day tour is confirmed",
    intro: "Hi Maria, thank you for booking with us. Your private car and driver-guide are reserved.",
    outro: "Free cancellation up to 24 hours before your tour.",
    ctaLabel: "Manage my booking",
    ctaUrl: `${SITE_URL}/booking/manage`,
    contactEmail: "info@queholland.com",
    rows: [
      { label: "Booking reference", value: "A1B2C3D4" },
      { label: "Tour", value: "Zaanse Schans Windmills" },
      { label: "Date", value: "Friday, 12 September 2026" },
      { label: "Pickup time", value: "09:00" },
      { label: "Guests", value: "3" },
      { label: "Total (whole group)", value: "€329.00" },
    ],
  },
} satisfies TemplateEntry;

export default BookingNotice;
