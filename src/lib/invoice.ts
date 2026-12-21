import jsPDF from "jspdf";
import type { BusinessInfo } from "./brand";

export type InvoiceOrder = {
  id: string;
  created_at: string;
  amount_total: number; // cents — total value of the booking
  currency: string;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone?: string | null;
  tour_title: string | null;
  guests: number | null;
  travel_date: string | null;
  travel_time?: string | null;
  stripe_payment_intent_id?: string | null;
  stripe_session_id?: string | null;
  payment_status: string;
  /** Amount already received, when different from amount_total (deposits). */
  paid_cents?: number | null;
  refund_cents?: number | null;
  payment_method?: string | null;
  reference?: string | null;
};

export type InvoiceBrand = {
  brandName: string;
  business: BusinessInfo;
  logoUrl?: string | null;
};

type RGB = [number, number, number];
const INK: RGB = [10, 10, 10];
const RED: RGB = [215, 25, 32];
const WHITE: RGB = [255, 255, 255];
const MUTED: RGB = [118, 118, 118];
const BODY: RGB = [58, 58, 58];
const LINE: RGB = [228, 228, 226];
const SOFT: RGB = [246, 246, 245];

function invoiceNumber(o: InvoiceOrder) {
  const d = new Date(o.created_at);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `INV-${yyyy}${mm}-${(o.reference || o.id).replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}

function money(cents: number) {
  return `€ ${(cents / 100).toLocaleString("en-GB", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function longDate(value: string | Date) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/* ---------- Brand fonts (loaded once, from /fonts/invoice) ---------- */

const FONT_FILES = {
  display: "Poppins-ExtraBold.ttf",
  displaySemi: "Poppins-SemiBold.ttf",
  body: "FiraSans-Regular.ttf",
  bodySemi: "FiraSans-SemiBold.ttf",
} as const;
type FontKey = keyof typeof FONT_FILES;

let fontCache: Promise<Record<FontKey, string> | null> | null = null;

function toBase64(buf: ArrayBuffer) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + 0x8000)));
  }
  return btoa(bin);
}

function loadFonts() {
  if (!fontCache) {
    fontCache = (async () => {
      try {
        const entries = await Promise.all(
          (Object.keys(FONT_FILES) as FontKey[]).map(async (k) => {
            const res = await fetch(`/fonts/invoice/${FONT_FILES[k]}`);
            if (!res.ok) throw new Error(`font ${k}`);
            return [k, toBase64(await res.arrayBuffer())] as const;
          }),
        );
        return Object.fromEntries(entries) as Record<FontKey, string>;
      } catch {
        fontCache = null; // try again next time; fall back to Helvetica now
        return null;
      }
    })();
  }
  return fontCache;
}

/**
 * Builds a branded, single-page A4 invoice: black header with the logo,
 * red accents, Poppins headings and Fira Sans text (Helvetica if the fonts
 * cannot be loaded). Layout flows top-down so nothing overlaps.
 */
export async function buildInvoicePdf(order: InvoiceOrder, brand: InvoiceBrand) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 48;
  const right = W - M;

  const fonts = await loadFonts();
  if (fonts) {
    (Object.keys(FONT_FILES) as FontKey[]).forEach((k) => {
      doc.addFileToVFS(FONT_FILES[k], fonts[k]);
      doc.addFont(FONT_FILES[k], `que-${k}`, "normal");
    });
  }
  const face = (k: FontKey) => {
    if (fonts) doc.setFont(`que-${k}`, "normal");
    else doc.setFont("helvetica", k === "body" ? "normal" : "bold");
  };
  const set = (k: FontKey, size: number, color: RGB) => {
    face(k);
    doc.setFontSize(size);
    doc.setTextColor(...color);
  };
  const label = (text: string, x: number, y: number, color: RGB = MUTED, align: "left" | "right" = "left") => {
    set("displaySemi", 7, color);
    doc.text(text.toUpperCase(), x, y, { align, charSpace: 1.1 });
  };

  const number = invoiceNumber(order);
  const total = Math.max(0, Math.round(order.amount_total || 0));
  const refunded = Math.max(0, Math.round(order.refund_cents || 0));
  const paid =
    order.paid_cents != null
      ? Math.max(0, Math.round(order.paid_cents))
      : order.payment_status === "paid"
        ? total
        : 0;
  const balance = Math.max(0, total - paid - refunded);
  const fullyPaid = balance === 0 && total > 0 && paid > 0;
  const status = fullyPaid ? "Paid" : paid > 0 ? "Part paid" : "Awaiting payment";

  /* ===== Header ===== */
  const HB = 132;
  doc.setFillColor(...INK);
  doc.rect(0, 0, W, HB, "F");
  doc.setFillColor(...RED);
  doc.rect(0, HB, W, 4, "F");

  // Logo: the Q with the red sun, then the rest of the first word, the rest of the name below.
  const [first, ...restWords] = brand.brandName.trim().split(/\s+/);
  const sub = restWords.join(" ").toUpperCase();
  const capPt = 30; // cap height of the big word
  const fontSize = capPt / 0.709;
  const baseY = 66;
  let x = M;
  if (/^q/i.test(first)) {
    const k = (capPt * 1.04) / 50; // mark units -> pt
    const ox = x;
    const oy = baseY - 50 * k;
    doc.setDrawColor(...WHITE);
    doc.setLineWidth(10 * k);
    doc.circle(ox + 25 * k, oy + 25 * k, 20 * k, "S");
    doc.setFillColor(...RED);
    doc.circle(ox + 25 * k, oy + 25 * k, 8.5 * k, "F");
    doc.setLineCap("butt");
    doc.line(ox + 33 * k, oy + 36 * k, ox + 47 * k, oy + 52 * k);
    x += 50 * k + fontSize * 0.01;
    set("display", fontSize, WHITE);
    doc.text(first.slice(1).toUpperCase(), x, baseY, { charSpace: -fontSize * 0.035 });
  } else {
    set("display", fontSize, WHITE);
    doc.text(first.toUpperCase(), x, baseY, { charSpace: -fontSize * 0.035 });
  }
  if (sub) {
    set("displaySemi", fontSize * 0.25, RED);
    doc.text(sub, M + fontSize * 0.05, baseY + fontSize * 0.2 + fontSize * 0.25 * 0.72, {
      charSpace: fontSize * 0.25 * 0.5,
    });
  }
  set("body", 8.5, [170, 170, 170]);
  doc.text("Private day tours by car from Amsterdam", M, 112);

  set("display", 28, WHITE);
  doc.text("Invoice", right, 62, { align: "right" });
  set("body", 9.5, [200, 200, 200]);
  doc.text(number, right, 80, { align: "right" });
  set("body", 8.5, [150, 150, 150]);
  doc.text(`Issued ${longDate(order.created_at)}`, right, 94, { align: "right" });

  /* ===== Parties and details ===== */
  let y = HB + 44;
  const col2 = M + 200;
  const col3 = right - 130;

  label("Billed to", M, y);
  set("display", 12.5, INK);
  const nameLines = doc.splitTextToSize(order.customer_name || "Guest", col2 - M - 16);
  doc.text(nameLines, M, y + 18);
  let ly = y + 18 + (nameLines.length - 1) * 15 + 15;
  set("body", 9, BODY);
  for (const line of [order.customer_email, order.customer_phone].filter(Boolean) as string[]) {
    doc.text(line, M, ly);
    ly += 13;
  }

  label("Invoice details", col2, y);
  const detail = (k: string, v: string, yy: number) => {
    set("body", 9, MUTED);
    doc.text(k, col2, yy);
    set("bodySemi", 9, INK);
    doc.text(v, col2 + 78, yy);
  };
  let dy = y + 18;
  detail("Invoice no.", number, dy); dy += 14;
  detail("Issue date", longDate(order.created_at), dy); dy += 14;
  const ref = order.reference || order.id;
  detail("Booking ref.", /^[A-Z]{2}-\d{4}-\d+$/i.test(ref) ? ref.toUpperCase() : ref.slice(0, 8).toUpperCase(), dy); dy += 14;
  detail("Payment", order.payment_method || "Online payment", dy); dy += 14;

  label("Status", col3 + 130, y, MUTED, "right");
  set("displaySemi", 9, fullyPaid ? WHITE : RED);
  const pillW = doc.getTextWidth(status.toUpperCase()) + status.length * 1 + 24;
  const pillX = right - pillW;
  if (fullyPaid) {
    doc.setFillColor(...INK);
    doc.roundedRect(pillX, y + 7, pillW, 20, 10, 10, "F");
  } else {
    doc.setDrawColor(...RED);
    doc.setLineWidth(1);
    doc.roundedRect(pillX, y + 7, pillW, 20, 10, 10, "S");
  }
  doc.text(status.toUpperCase(), pillX + pillW / 2, y + 20.5, { align: "center", charSpace: 1 });

  /* ===== Line item ===== */
  y = Math.max(ly, dy) + 26;
  const groupX = right - 150;
  doc.setFillColor(...INK);
  doc.rect(M, y, right - M, 24, "F");
  label("Description", M + 14, y + 15.5, WHITE);
  label("Group", groupX, y + 15.5, WHITE, "right");
  label("Amount", right - 14, y + 15.5, WHITE, "right");

  y += 24;
  const rowTop = y;
  const titleY = y + 24;
  set("display", 12, INK);
  const title = doc.splitTextToSize(order.tour_title || "Private tour", groupX - M - 70);
  doc.text(title, M + 14, titleY);
  set("bodySemi", 10, INK);
  const guests = Math.max(1, Number(order.guests) || 1);
  doc.text(`${guests} guest${guests === 1 ? "" : "s"}`, groupX, titleY, { align: "right" });
  set("display", 12, INK);
  doc.text(money(total), right - 14, titleY, { align: "right" });

  let iy = titleY + (title.length - 1) * 15 + 16;
  set("body", 9, MUTED);
  const lines: string[] = [];
  if (order.travel_date) {
    const d = new Date(order.travel_date);
    lines.push(
      `${d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}${
        order.travel_time ? `, pick-up ${order.travel_time.slice(0, 5)}` : ""
      }`,
    );
  }
  lines.push("Private car or van with driver-guide · one price for the whole group");
  lines.push("Includes hotel pick-up and drop-off, fuel, tolls and parking");
  for (const l of lines) {
    doc.text(l, M + 14, iy);
    iy += 13;
  }
  y = iy + 10;
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.8);
  doc.line(M, y, right, y);
  // thin red marker on the row's left edge
  doc.setFillColor(...RED);
  doc.rect(M, rowTop + 12, 3, iy - rowTop - 18, "F");

  /* ===== Totals (right) and thank-you (left) ===== */
  y += 26;
  const tx = right - 230;
  const startTotals = y;
  const row = (k: string, v: string, color: RGB = INK) => {
    set("body", 9.5, MUTED);
    doc.text(k, tx, y);
    set("bodySemi", 9.5, color);
    doc.text(v, right - 14, y, { align: "right" });
    y += 18;
  };
  row("Subtotal", money(total));
  row("VAT (BTW)", "Included");
  if (paid > 0) row("Received", `- ${money(paid)}`);
  if (refunded > 0) row("Refunded", `- ${money(refunded)}`, RED);
  y += 2;
  doc.setFillColor(...(balance === 0 ? INK : RED));
  doc.roundedRect(tx - 12, y - 4, right - tx + 12, 40, 6, 6, "F");
  set("displaySemi", 8, WHITE);
  doc.text(balance === 0 ? "TOTAL PAID" : "BALANCE DUE", tx, y + 20, { charSpace: 1 });
  set("display", 16, WHITE);
  doc.text(money(balance === 0 ? total : balance), right - 14, y + 22, { align: "right" });
  const endTotals = y + 40;

  const firstName = (order.customer_name || "").trim().split(/\s+/)[0];
  set("display", 15, INK);
  doc.text(firstName ? `Thank you, ${firstName}!` : "Thank you!", M, startTotals + 4);
  set("body", 9, BODY);
  const thanks = doc.splitTextToSize(
    balance === 0
      ? "Your tour is paid in full. Your driver's name and pick-up details follow 24 hours before the tour."
      : "Please pay the balance before or on the day of the tour. Your driver's name and pick-up details follow 24 hours before the tour.",
    tx - M - 40,
  );
  doc.text(thanks, M, startTotals + 22);

  /* ===== Terms ===== */
  y = Math.max(endTotals, startTotals + 22 + thanks.length * 12) + 34;
  doc.setFillColor(...SOFT);
  const terms = [
    "Free cancellation up to 24 hours before the tour. Later cancellations are non-refundable; for a moved booking the original date and time count.",
    "Entrance tickets, meals and tips are not included unless listed above.",
    "Prices include Dutch VAT (BTW). Need a VAT breakdown for business expenses? Just ask.",
  ];
  set("body", 8.5, BODY);
  const termLines = terms.map((t) => doc.splitTextToSize(t, right - M - 46));
  const boxH = 30 + termLines.reduce((n, l) => n + l.length * 11 + 5, 0);
  doc.roundedRect(M, y, right - M, boxH, 6, 6, "F");
  label("Good to know", M + 16, y + 18);
  let ty = y + 34;
  termLines.forEach((l) => {
    doc.setFillColor(...RED);
    doc.circle(M + 19, ty - 3, 1.6, "F");
    set("body", 8.5, BODY);
    doc.text(l, M + 28, ty);
    ty += l.length * 11 + 5;
  });

  /* ===== Footer ===== */
  const FH = 58;
  doc.setFillColor(...INK);
  doc.rect(0, H - FH, W, FH, "F");
  doc.setFillColor(...RED);
  doc.rect(0, H - FH, W, 2.5, "F");
  set("display", 10, WHITE);
  doc.text(brand.brandName, M, H - FH + 25);
  set("body", 8, [170, 170, 170]);
  const site = typeof window !== "undefined" ? window.location.host.replace(/^www\./, "") : "";
  const contact = [brand.business.contactEmail, brand.business.contactPhone, site].filter(Boolean).join("   ·   ");
  doc.text(contact, M, H - FH + 40);
  const legal = [brand.business.addressLine1, brand.business.addressLine2, brand.business.footerLegal]
    .filter(Boolean)
    .join("   ·   ");
  if (legal) doc.text(legal, right, H - FH + 25, { align: "right" });
  doc.text(number, right, H - FH + 40, { align: "right" });

  doc.setProperties({ title: `${brand.brandName} invoice ${number}`, author: brand.brandName, subject: order.tour_title || "Private tour" });
  return { doc, number };
}

export async function downloadInvoice(order: InvoiceOrder, brand: InvoiceBrand) {
  const { doc, number } = await buildInvoicePdf(order, brand);
  doc.save(`${number}.pdf`);
  return number;
}

export function invoiceRef(order: InvoiceOrder) {
  return invoiceNumber(order);
}

export function buildInvoiceMailto(order: InvoiceOrder, number: string, brandName: string) {
  const to = order.customer_email || "";
  const subject = `Your invoice ${number} — ${brandName}`;
  const firstName = (order.customer_name || "there").split(" ")[0];
  const dateLine = order.travel_date ? `Tour date: ${longDate(order.travel_date)}\n` : "";
  const body =
    `Hi ${firstName},\n\n` +
    `Thank you for booking with ${brandName}. Your invoice ${number} is attached.\n\n` +
    `Tour: ${order.tour_title || ""}\n` +
    dateLine +
    `Guests: ${order.guests || 1}\n` +
    `Amount: ${money(order.amount_total)}\n\n` +
    `We'll be in touch 24h before departure with your driver's contact and pick-up details.\n\n` +
    `Warm regards,\n${brandName} team`;
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
