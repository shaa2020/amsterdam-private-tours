import { Clock, Loader2, Mail, MapPin, MessageCircle, Phone, StickyNote, Users, Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { euro, type BookingLedger } from "@/lib/booking-ledger";

type SummaryBooking = {
  id: string;
  booking_reference?: string | null;
  customer_name: string;
  email: string;
  phone: string | null;
  tour_title: string | null;
  tour_slug: string | null;
  travel_date: string | null;
  travel_time?: string | null;
  guests: number;
  option_duration_label?: string | null;
  notes: string | null;
  status: string;
  auto_confirmed?: boolean | null;
  pickup_type?: string | null;
  pickup_place_name?: string | null;
  pickup_address?: string | null;
  meetup_point_name?: string | null;
  meetup_point_address?: string | null;
  tip_cents?: number | null;
  created_at: string;
};

/** Splits the automatic lines out of the booking notes so only real info is shown once. */
export function parseNotes(notes: string | null) {
  const out = { extras: [] as string[], promo: "", deposit: "", pickup: "", guestNote: "" };
  if (!notes) return out;
  const rest: string[] = [];
  for (const raw of notes.split(/\n\s*\n|\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (/^Preferred time:|^Duration:/i.test(line)) continue;
    if (/^Meetup point( —|:)|^Hotel pickup( —|:)/i.test(line)) {
      if (!out.pickup) out.pickup = line.replace(/^(Meetup point|Hotel pickup)( —|:)\s*/i, "");
      continue;
    }
    if (/^Extras:/i.test(line)) {
      out.extras = line
        .replace(/^Extras:\s*/i, "")
        .split(/,\s*(?![^()]*\))/)
        .map((x) => x.trim())
        .filter(Boolean);
      continue;
    }
    if (/^Promo code /i.test(line)) {
      out.promo = line;
      continue;
    }
    if (/^Deposit \d+%/i.test(line)) {
      out.deposit = line;
      continue;
    }
    rest.push(line);
  }
  out.guestNote = rest.join("\n");
  return out;
}

function statusInfo(b: SummaryBooking, l?: BookingLedger) {
  if (b.status === "cancelled" || l?.tourStage === "cancelled")
    return { label: "Cancelled", cls: "bg-muted text-muted-foreground border-border" };
  if (b.status === "new") return { label: "Needs your reply", cls: "bg-primary text-primary-foreground border-primary" };
  if (b.status === "quoted") return { label: "Offer sent", cls: "bg-amber-500/10 text-amber-800 border-amber-500/30" };
  if (b.status === "done" || l?.tourStage === "completed")
    return { label: "Completed", cls: "bg-muted text-foreground border-border" };
  if (b.status === "archived") return { label: "Archived", cls: "bg-muted text-muted-foreground border-border" };
  return {
    label: b.auto_confirmed ? "Confirmed · automatic" : "Confirmed",
    cls: "bg-emerald-600/10 text-emerald-800 border-emerald-600/30",
  };
}

function relDay(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  const diff = Math.round((d.getTime() - t.getTime()) / 86_400_000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 1 && diff < 7) return `In ${diff} days`;
  if (diff < -1 && diff > -7) return `${-diff} days ago`;
  return "";
}

function Row({ icon: Icon, children }: { icon: typeof Phone; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 min-w-0">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0 text-sm text-foreground break-words">{children}</div>
    </div>
  );
}

export function BookingSummary({
  b,
  ledger,
  waLink,
  onConfirm,
  confirming,
}: {
  b: SummaryBooking;
  ledger?: BookingLedger;
  waLink: string | null;
  onConfirm: () => void | Promise<void>;
  confirming?: boolean;
}) {
  const n = parseNotes(b.notes);
  const st = statusInfo(b, ledger);
  const date = b.travel_date ? new Date(`${b.travel_date}T12:00:00`) : null;
  const rel = b.travel_date ? relDay(b.travel_date) : "";
  const pickup =
    b.pickup_type === "hotel"
      ? [b.pickup_place_name, b.pickup_address].filter(Boolean).join(", ")
      : b.pickup_type === "meetup"
        ? [b.meetup_point_name, b.meetup_point_address].filter(Boolean).join(", ")
        : n.pickup;
  const ref = b.booking_reference || b.id.slice(0, 8).toUpperCase();
  const total = ledger?.totalCents ?? 0;
  const due = ledger?.dueCents ?? 0;

  return (
    <div>
      {/* Top: date tile, guest, money */}
      <div className="flex items-start gap-3">
        <div className="w-14 shrink-0 overflow-hidden rounded-xl border border-border text-center">
          {date ? (
            <>
              <div className="bg-foreground py-0.5 text-[10px] font-bold uppercase tracking-wider text-background">
                {date.toLocaleDateString("en-GB", { month: "short" })}
              </div>
              <div className="font-display text-2xl font-bold leading-8">{date.getDate()}</div>
              <div className="pb-1 text-[10px] font-semibold uppercase text-muted-foreground">
                {date.toLocaleDateString("en-GB", { weekday: "short" })}
              </div>
            </>
          ) : (
            <div className="py-3 text-[10px] font-semibold uppercase text-muted-foreground">No date</div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${st.cls}`}>{st.label}</span>
            {rel ? <span className="text-[11px] font-semibold text-primary">{rel}</span> : null}
          </div>
          <h3 className="mt-1 truncate font-display text-lg font-bold leading-tight">{b.customer_name}</h3>
          <p className="truncate text-[13px] text-muted-foreground">{b.tour_title || "Custom request"}</p>
        </div>

        {total > 0 ? (
          <div className="shrink-0 text-right">
            <p className="font-display text-lg font-bold tabular-nums leading-tight">{euro(total)}</p>
            {due > 0 ? (
              <p className="text-[11px] font-semibold text-primary tabular-nums">{euro(due)} to collect</p>
            ) : (
              <p className="text-[11px] font-semibold text-emerald-700">Paid</p>
            )}
            {Number(b.tip_cents || 0) > 0 ? (
              <p className="text-[11px] text-muted-foreground">+ {euro(Number(b.tip_cents))} tip</p>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Key facts */}
      <div className="mt-4 grid gap-2.5 rounded-xl bg-muted/40 p-3 sm:grid-cols-2">
        <Row icon={Clock}>
          {b.travel_time ? <strong>{String(b.travel_time).slice(0, 5)}</strong> : "Time not set"}
          {b.option_duration_label ? <span className="text-muted-foreground"> · {b.option_duration_label}</span> : null}
        </Row>
        <Row icon={Users}>
          <strong>{b.guests}</strong> guest{b.guests === 1 ? "" : "s"}
          <span className="text-muted-foreground"> · {b.guests > 4 ? "Van" : "Car"}</span>
        </Row>
        <Row icon={MapPin}>
          {pickup ? (
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pickup)}`}
              target="_blank"
              rel="noreferrer"
              className="hover:text-primary hover:underline"
            >
              {pickup}
            </a>
          ) : (
            <span className="text-muted-foreground">Pick-up not given yet</span>
          )}
        </Row>
      </div>

      {n.extras.length > 0 || n.promo || n.deposit ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {n.extras.map((x) => (
            <span key={x} className="rounded-full border border-border bg-card px-2 py-0.5 text-[11.5px]">
              {x}
            </span>
          ))}
          {n.promo ? (
            <span className="rounded-full border border-primary/30 bg-primary/5 px-2.5 py-1 text-[12px] text-primary">{n.promo}</span>
          ) : null}
          {n.deposit ? (
            <span className="rounded-full border border-border bg-card px-2.5 py-1 text-[12px]">{n.deposit}</span>
          ) : null}
        </div>
      ) : null}

      {n.guestNote ? (
        <div className="mt-3 flex gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
          <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p className="whitespace-pre-wrap text-sm">{n.guestNote}</p>
        </div>
      ) : null}

      {/* Quick actions */}
      <div className={`mt-4 grid grid-cols-3 gap-2 ${b.status === "new" || b.status === "quoted" ? "sm:grid-cols-4" : ""}`}>
        {b.status === "new" || b.status === "quoted" ? (
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={confirming}
            className="col-span-3 sm:col-span-1 inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {confirming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Confirm & email guest
          </button>
        ) : null}
        <a
          href={b.phone ? `tel:${b.phone}` : undefined}
          aria-disabled={!b.phone}
          className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-border text-sm font-semibold ${b.phone ? "hover:bg-muted" : "pointer-events-none opacity-40"}`}
        >
          <Phone className="h-4 w-4" /> Call
        </a>
        <a
          href={waLink ?? undefined}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-border text-sm font-semibold ${waLink ? "hover:bg-muted" : "pointer-events-none opacity-40"}`}
        >
          <MessageCircle className="h-4 w-4" /> WhatsApp
        </a>
        <a
          href={`mailto:${b.email}`}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-border text-sm font-semibold hover:bg-muted"
        >
          <Mail className="h-4 w-4" /> Email
        </a>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(ref);
            toast.success("Reference copied");
          }}
          className="inline-flex items-center gap-1 font-mono hover:text-foreground"
        >
          {ref} <Copy className="h-3 w-3" />
        </button>
        {b.phone ? <span>{b.phone}</span> : null}
        <span className="truncate">{b.email}</span>
        <span>Booked {new Date(b.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
      </div>
    </div>
  );
}
