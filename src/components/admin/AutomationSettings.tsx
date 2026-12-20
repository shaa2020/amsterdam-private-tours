import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CalendarDays, Copy, Plus, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SITE_URL } from "@/config/site";

const input =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary";

type Settings = {
  auto_confirm_bookings: boolean;
  booking_buffer_minutes: number;
  daily_slot_capacity: number;
  blocked_dates: string[];
  auto_recovery_enabled: boolean;
  auto_pretrip_enabled: boolean;
  auto_reminder_enabled: boolean;
  auto_review_request_enabled: boolean;
  auto_comeback_enabled: boolean;
  owner_daily_brief_enabled: boolean;
  owner_weekly_report_enabled: boolean;
  comeback_discount_percent: number;
  referral_discount_percent: number;
  google_review_url: string;
  tripadvisor_review_url: string;
  calendar_feed_token: string;
};

const FIELDS =
  "auto_confirm_bookings, booking_buffer_minutes, daily_slot_capacity, blocked_dates, auto_recovery_enabled, auto_pretrip_enabled, auto_reminder_enabled, auto_review_request_enabled, auto_comeback_enabled, owner_daily_brief_enabled, owner_weekly_report_enabled, comeback_discount_percent, referral_discount_percent, google_review_url, tripadvisor_review_url, calendar_feed_token";

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-start justify-between gap-4 py-3 border-b border-border last:border-0 cursor-pointer">
      <span>
        <span className="block text-sm font-semibold text-foreground">{label}</span>
        <span className="block text-xs text-muted-foreground mt-0.5">{hint}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-5 w-5 accent-primary shrink-0"
      />
    </label>
  );
}

/** Everything the site does by itself: confirmations, emails, reports, calendar. */
export function AutomationSettings({ cardClass }: { cardClass: string }) {
  const [s, setS] = useState<Settings | null>(null);
  const [newDate, setNewDate] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase
      .from("site_settings")
      .select(FIELDS as never)
      .eq("id", true)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) return toast.error(error.message);
        const d = (data ?? {}) as Partial<Settings>;
        setS({
          auto_confirm_bookings: d.auto_confirm_bookings !== false,
          booking_buffer_minutes: Number(d.booking_buffer_minutes ?? 60),
          daily_slot_capacity: Number(d.daily_slot_capacity ?? 1),
          blocked_dates: Array.isArray(d.blocked_dates) ? d.blocked_dates : [],
          auto_recovery_enabled: d.auto_recovery_enabled !== false,
          auto_pretrip_enabled: d.auto_pretrip_enabled !== false,
          auto_reminder_enabled: d.auto_reminder_enabled !== false,
          auto_review_request_enabled: d.auto_review_request_enabled !== false,
          auto_comeback_enabled: d.auto_comeback_enabled !== false,
          owner_daily_brief_enabled: d.owner_daily_brief_enabled !== false,
          owner_weekly_report_enabled: d.owner_weekly_report_enabled !== false,
          comeback_discount_percent: Number(d.comeback_discount_percent ?? 10),
          referral_discount_percent: Number(d.referral_discount_percent ?? 10),
          google_review_url: d.google_review_url ?? "",
          tripadvisor_review_url: d.tripadvisor_review_url ?? "",
          calendar_feed_token: d.calendar_feed_token ?? "",
        });
      });
  }, []);

  if (!s) return <div className={cardClass}>Loading…</div>;

  const set = (patch: Partial<Settings>) => setS((v) => (v ? { ...v, ...patch } : v));

  const save = async () => {
    setBusy(true);
    const { calendar_feed_token: _t, ...rest } = s;
    const { error } = await supabase
      .from("site_settings")
      .update({
        ...rest,
        google_review_url: rest.google_review_url.trim() || null,
        tripadvisor_review_url: rest.tripadvisor_review_url.trim() || null,
      } as never)
      .eq("id", true);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Automation saved");
  };

  const addDate = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate)) return;
    if (!s.blocked_dates.includes(newDate)) {
      set({ blocked_dates: [...s.blocked_dates, newDate].sort() });
    }
    setNewDate("");
  };

  const today = new Date().toISOString().slice(0, 10);
  const upcomingBlocked = s.blocked_dates.filter((d) => d >= today);
  const feedUrl = s.calendar_feed_token
    ? `${SITE_URL}/api/public/calendar/${s.calendar_feed_token}.ics`
    : "";

  return (
    <div className="space-y-5">
      <div className={cardClass}>
        <h3 className="text-base font-bold">Bookings</h3>
        <p className="text-xs text-muted-foreground mb-2">How new bookings are handled without you.</p>
        <Toggle
          label="Confirm bookings automatically"
          hint="When the date and time are free, the guest is confirmed at once and gets the confirmation email. Turn off to approve every booking yourself."
          checked={s.auto_confirm_bookings}
          onChange={(v) => set({ auto_confirm_bookings: v })}
        />
        <div className="grid sm:grid-cols-2 gap-4 pt-3">
          <label className="block space-y-1">
            <span className="text-xs font-medium">Tours at the same time</span>
            <input
              type="number"
              min={1}
              max={20}
              value={s.daily_slot_capacity}
              onChange={(e) => set({ daily_slot_capacity: Math.max(1, Math.round(Number(e.target.value) || 1)) })}
              className={input}
            />
            <span className="block text-[11px] text-muted-foreground">
              1 = one driver. A tour blocks its whole length, so no double bookings.
            </span>
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium">Break between tours (minutes)</span>
            <input
              type="number"
              min={0}
              max={240}
              step={15}
              value={s.booking_buffer_minutes}
              onChange={(e) => set({ booking_buffer_minutes: Math.max(0, Math.round(Number(e.target.value) || 0)) })}
              className={input}
            />
            <span className="block text-[11px] text-muted-foreground">
              Time to drive back and pick up the next guests.
            </span>
          </label>
        </div>
      </div>

      <div className={cardClass}>
        <h3 className="text-base font-bold">Days off</h3>
        <p className="text-xs text-muted-foreground mb-3">
          Guests can't book these dates (holidays, car service, personal days).
        </p>
        <div className="flex gap-2">
          <input type="date" min={today} value={newDate} onChange={(e) => setNewDate(e.target.value)} className={input} />
          <button
            type="button"
            onClick={addDate}
            className="inline-flex items-center gap-1 rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {upcomingBlocked.length === 0 && <p className="text-xs text-muted-foreground">No days off planned.</p>}
          {upcomingBlocked.map((d) => (
            <span key={d} className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1 text-xs">
              {new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
              <button
                type="button"
                aria-label={`Remove ${d}`}
                onClick={() => set({ blocked_dates: s.blocked_dates.filter((x) => x !== d) })}
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className={cardClass}>
        <h3 className="text-base font-bold">Guest emails</h3>
        <p className="text-xs text-muted-foreground mb-2">Sent automatically, each one only once per booking.</p>
        <Toggle
          label="Unfinished booking reminders"
          hint="Guests who leave the booking form get a friendly reminder after 1 hour and again after 1 day."
          checked={s.auto_recovery_enabled}
          onChange={(v) => set({ auto_recovery_enabled: v })}
        />
        <Toggle
          label="Trip info 3 days before"
          hint="Pick-up details, what to bring and how to reach you."
          checked={s.auto_pretrip_enabled}
          onChange={(v) => set({ auto_pretrip_enabled: v })}
        />
        <Toggle
          label="Reminder the day before"
          hint="Time and pick-up place for tomorrow."
          checked={s.auto_reminder_enabled}
          onChange={(v) => set({ auto_reminder_enabled: v })}
        />
        <Toggle
          label="Thank you & review request the day after"
          hint="Asks for a review and gives the guest a personal code for friends."
          checked={s.auto_review_request_enabled}
          onChange={(v) => set({ auto_review_request_enabled: v })}
        />
        <Toggle
          label="Come back offer"
          hint="Two weeks after the tour: a discount code for their next tour."
          checked={s.auto_comeback_enabled}
          onChange={(v) => set({ auto_comeback_enabled: v })}
        />
        <div className="grid sm:grid-cols-2 gap-4 pt-3">
          <label className="block space-y-1">
            <span className="text-xs font-medium">Come back discount (%)</span>
            <input
              type="number"
              min={5}
              max={50}
              value={s.comeback_discount_percent}
              onChange={(e) => set({ comeback_discount_percent: Math.max(5, Math.min(50, Math.round(Number(e.target.value) || 10))) })}
              className={input}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium">Friends discount from referral codes (%)</span>
            <input
              type="number"
              min={5}
              max={50}
              value={s.referral_discount_percent}
              onChange={(e) => set({ referral_discount_percent: Math.max(5, Math.min(50, Math.round(Number(e.target.value) || 10))) })}
              className={input}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium">Google review link</span>
            <input
              value={s.google_review_url}
              onChange={(e) => set({ google_review_url: e.target.value })}
              placeholder="https://g.page/r/…/review"
              className={input}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium">Tripadvisor review link</span>
            <input
              value={s.tripadvisor_review_url}
              onChange={(e) => set({ tripadvisor_review_url: e.target.value })}
              placeholder="https://www.tripadvisor.com/…"
              className={input}
            />
          </label>
        </div>
        <p className="text-[11px] text-muted-foreground mt-2">
          Guests who give 5 stars on your site are asked to share the same review on Google and Tripadvisor.
        </p>
      </div>

      <div className={cardClass}>
        <h3 className="text-base font-bold">For you</h3>
        <p className="text-xs text-muted-foreground mb-2">Sent to your notification email.</p>
        <Toggle
          label="Morning brief at 7:00"
          hint="Today's guests, pick-up places, phone numbers and a map route."
          checked={s.owner_daily_brief_enabled}
          onChange={(v) => set({ owner_daily_brief_enabled: v })}
        />
        <Toggle
          label="Monday report"
          hint="Last week's bookings and money, website visitors, and free days coming up."
          checked={s.owner_weekly_report_enabled}
          onChange={(v) => set({ owner_weekly_report_enabled: v })}
        />
      </div>

      <div className={cardClass}>
        <h3 className="text-base font-bold flex items-center gap-2">
          <CalendarDays className="h-4 w-4" /> Bookings in your phone calendar
        </h3>
        <p className="text-xs text-muted-foreground mb-3">
          Add this link once and every booking appears in your calendar by itself. Keep it private: it shows guest
          names and phone numbers.
        </p>
        <div className="flex gap-2">
          <input readOnly value={feedUrl} className={`${input} font-mono text-xs`} onFocus={(e) => e.currentTarget.select()} />
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(feedUrl);
              toast.success("Calendar link copied");
            }}
            className="inline-flex items-center gap-1 rounded-md border border-border px-3 text-sm"
          >
            <Copy className="h-4 w-4" /> Copy
          </button>
        </div>
        <ul className="mt-3 space-y-1 text-xs text-muted-foreground list-disc pl-4">
          <li>
            <b>iPhone:</b> Settings → Calendar → Accounts → Add Account → Other → Add Subscribed Calendar → paste the
            link.
          </li>
          <li>
            <b>Google Calendar (computer):</b> Other calendars → + → From URL → paste the link. It then shows on your
            Android phone too.
          </li>
        </ul>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className="rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {busy ? "Saving…" : "Save automation"}
        </button>
      </div>
    </div>
  );
}
