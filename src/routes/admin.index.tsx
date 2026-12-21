import { useState } from "react";
import { ComposeEmail } from "@/components/admin/ComposeEmail";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Map, CalendarCheck, Mail, MailWarning, MessageSquare, Star, Users, Megaphone, Plus, ExternalLink, ArrowRight, CheckCircle2, Circle, ChevronDown, Hourglass, Ticket, Settings2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AdminShell, AdminCard } from "@/components/admin/AdminShell";
import { DashboardToday } from "@/components/admin/DashboardToday";
import { CruiseArrivals } from "@/components/admin/CruiseArrivals";
import { SiteStatus } from "@/components/admin/SiteStatus";

import { useAdminPromotions, isPromotionLive } from "@/lib/promotions";
import { useAuth } from "@/lib/auth";
import { useRevenueStats, useUpcomingThisWeek, useAdminBadges } from "@/lib/admin-stats";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

const GUEST_FAIL_IGNORE = ["owner_alert", "owner_brief", "owner_report", "auth_emails"];

/** Booked value and counts from bookings (cash and online), by travel date. */
function useBusinessSnapshot() {
  return useQuery({
    queryKey: ["admin-dashboard", "snapshot"],
    queryFn: async () => {
      const now = new Date();
      const ymd = (d: Date) =>
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const monthStart = ymd(new Date(now.getFullYear(), now.getMonth(), 1));
      const nextMonth = ymd(new Date(now.getFullYear(), now.getMonth() + 1, 1));
      const today = ymd(now);
      const in30 = ymd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30));
      const { data, error } = await supabase
        .from("bookings")
        .select("travel_date, status, amount_total, total_estimate")
        .gte("travel_date", monthStart < today ? monthStart : today)
        .lte("travel_date", in30 > nextMonth ? in30 : nextMonth);
      if (error) throw error;
      let monthCents = 0, monthCount = 0, upcomingCents = 0, upcomingCount = 0;
      for (const b of (data ?? []) as any[]) {
        if (!["confirmed", "done"].includes(b.status)) continue;
        const cents =
          Number(b.amount_total) > 0 ? Number(b.amount_total) : Math.round(Number(b.total_estimate || 0) * 100);
        if (b.travel_date >= monthStart && b.travel_date < nextMonth) {
          monthCents += cents;
          monthCount += 1;
        }
        if (b.travel_date >= today && b.travel_date <= in30) {
          upcomingCents += cents;
          upcomingCount += 1;
        }
      }
      return { month: monthCents / 100, monthCount, upcoming: upcomingCents / 100, upcomingCount };
    },
    refetchOnWindowFocus: false,
  });
}

/** Things waiting for the owner, plus a short setup checklist. */
function useAttention() {
  return useQuery({
    queryKey: ["admin-dashboard", "attention"],
    queryFn: async () => {
      const since = new Date(Date.now() - 7 * 86400_000).toISOString();
      const [requests, unfinished, failed, settings] = await Promise.all([
        supabase.from("bookings").select("id", { count: "exact", head: true }).in("status", ["new", "quoted"]),
        supabase.from("leads").select("id", { count: "exact", head: true }).eq("lead_kind", "abandoned_checkout").eq("status", "new"),
        supabase.from("email_send_log").select("message_id, template_name").eq("status", "dlq").gte("created_at", since).limit(200),
        supabase
          .from("site_settings")
          .select("google_review_url, tripadvisor_review_url, driver_photo_url, driver_name" as never)
          .eq("id", true)
          .maybeSingle(),
      ]);
      const failedIds = new Set(
        ((failed.data ?? []) as { message_id: string | null; template_name: string | null }[])
          .filter((r) => !GUEST_FAIL_IGNORE.includes(r.template_name ?? ""))
          .map((r) => r.message_id ?? Math.random().toString()),
      );
      const st = (settings.data ?? {}) as Record<string, string | null>;
      const has = (k: string) => !!(st[k] && String(st[k]).trim());
      return {
        requests: requests.count ?? 0,
        unfinished: unfinished.count ?? 0,
        failedEmails: failedIds.size,
        setup: [
          { key: "email", done: failedIds.size === 0, label: "Emails reach your guests", hint: "Connect Resend or get Brevo activated, so guests receive confirmations.", to: "/admin/emails", search: {} },
          { key: "google", done: has("google_review_url"), label: "Google review link added", hint: "Happy guests are sent straight to your Google reviews.", to: "/admin/settings", search: { tab: "automation" } },
          { key: "tripadvisor", done: has("tripadvisor_review_url"), label: "Tripadvisor review link added", hint: "Optional second place for reviews.", to: "/admin/settings", search: { tab: "automation" } },
          { key: "driver", done: has("driver_photo_url") && has("driver_name"), label: "Your photo and name on the site", hint: "Guests book faster when they see who drives them.", to: "/admin/settings", search: { tab: "homepage" } },
        ],
      };
    },
    refetchInterval: 60_000,
  });
}

function AdminDashboard() {
  const revenue = useRevenueStats();
  const snapshot = useBusinessSnapshot();
  const attention = useAttention();
  const upcoming = useUpcomingThisWeek();
  const badges = useAdminBadges();
  const { can } = useAuth();
  const { data: allPromotions } = useAdminPromotions();
  const livePromotions = (allPromotions ?? []).filter((p) => isPromotionLive(p));
  const promoLive = livePromotions.length > 0;
  const [showSetup, setShowSetup] = useState(false);

  const fmtEur = (v: number | undefined) =>
    v == null ? "—" : `€${v.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

  const att = attention.data;
  const todo = [
    { show: can("bookings.view") && (att?.requests ?? 0) > 0, n: att?.requests ?? 0, text: (n: number) => `booking request${n === 1 ? "" : "s"} waiting for your reply`, to: "/admin/bookings", Icon: CalendarCheck },
    { show: can("messages.view") && (badges.data?.messages ?? 0) > 0, n: badges.data?.messages ?? 0, text: (n: number) => `new message${n === 1 ? "" : "s"}`, to: "/admin/messages", Icon: MessageSquare },
    { show: can("reviews.manage") && (badges.data?.reviews ?? 0) > 0, n: badges.data?.reviews ?? 0, text: (n: number) => `review${n === 1 ? "" : "s"} to approve`, to: "/admin/reviews", Icon: Star },
    { show: can("bookings.view") && (att?.unfinished ?? 0) > 0, n: att?.unfinished ?? 0, text: (n: number) => `unfinished booking${n === 1 ? "" : "s"} (guest left checkout)`, to: "/admin/abandoned", Icon: Hourglass },
    { show: (att?.failedEmails ?? 0) > 0, n: att?.failedEmails ?? 0, text: (n: number) => `email${n === 1 ? "" : "s"} to guests could not be sent this week`, to: "/admin/emails", Icon: MailWarning },
  ].filter((t) => t.show);
  const setup = att?.setup ?? [];
  const setupDone = setup.filter((s) => s.done).length;

  const quick = [
    { perm: "bookings.view" as const, to: "/admin/bookings", label: "Bookings", Icon: CalendarCheck, badge: badges.data?.bookings },
    { perm: "messages.view" as const, to: "/admin/messages", label: "Messages", Icon: MessageSquare, badge: badges.data?.messages },
    { perm: "tours.manage" as const, to: "/admin/tours", label: "Tours", Icon: Map, badge: 0 },
    { perm: "reviews.manage" as const, to: "/admin/reviews", label: "Reviews", Icon: Star, badge: badges.data?.reviews },
    { perm: "discounts.manage" as const, to: "/admin/discounts", label: "Discounts", Icon: Ticket, badge: 0 },
    { perm: "settings.manage" as const, to: "/admin/settings", label: "Settings", Icon: Settings2, badge: 0 },
  ].filter((q) => can(q.perm));

  const [composeOpen, setComposeOpen] = useState(false);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const today = new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });

  return (
    <AdminShell requires="dashboard.view">
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary mb-2">{today}</p>
          <h2 className="font-display text-[28px] md:text-[34px] font-bold leading-[1.05] tracking-[-0.02em]">
            {greeting}
          </h2>
          <p className="text-sm text-muted-foreground mt-1.5">Here&apos;s your business today.</p>
        </div>
        <div className="flex items-center gap-2">
          {can("bookings.view") && (
            <Link
              to="/admin/bookings"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_6px_18px_-6px_rgba(215,25,32,0.6)] transition hover:-translate-y-px hover:shadow-[0_10px_22px_-8px_rgba(215,25,32,0.7)]"
            >
              <Plus className="w-4 h-4" /> New booking
            </Link>
          )}
          <button
            type="button"
            onClick={() => setComposeOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2.5 text-sm font-semibold transition hover:border-black/25"
          >
            <Mail className="w-4 h-4" /> Write email
          </button>
          <ComposeEmail open={composeOpen} onOpenChange={setComposeOpen} />
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2.5 text-sm font-semibold transition hover:border-black/25"
          >
            <ExternalLink className="w-4 h-4" /> <span className="hidden sm:inline">Website</span>
          </a>
        </div>
      </div>

      {/* ===== Needs your attention ===== */}
      <AdminCard className="p-5 mb-6">
        <div className="flex items-center justify-between gap-3 mb-3">
          <p className="text-sm font-semibold text-foreground">Needs your attention</p>
          {todo.length === 0 && !attention.isLoading && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4" /> All caught up
            </span>
          )}
        </div>
        {attention.isLoading ? (
          <p className="text-sm text-muted-foreground">Checking…</p>
        ) : todo.length === 0 ? (
          <p className="text-sm text-muted-foreground">No requests, messages or reviews are waiting. New ones appear here straight away.</p>
        ) : (
          <ul className="space-y-2">
            {todo.map((t) => (
              <li key={t.to}>
                <Link
                  to={t.to}
                  className="group flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/[0.04] px-3.5 py-3 transition hover:border-primary/40 hover:bg-primary/[0.07]"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-white">
                    <t.Icon className="w-4 h-4" />
                  </span>
                  <span className="min-w-0 flex-1 text-sm text-foreground">
                    <span className="font-bold tabular-nums">{t.n}</span> {t.text(t.n)}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0 text-primary transition group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        )}

        {setup.length > 0 && setupDone < setup.length && (
          <div className="mt-4 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => setShowSetup((v) => !v)}
              className="flex w-full items-center gap-3 text-left"
              aria-expanded={showSetup}
            >
              <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-black/[0.07]">
                <span
                  className="absolute inset-y-0 left-0 rounded-full bg-ink transition-[width] duration-500"
                  style={{ width: `${(setupDone / setup.length) * 100}%` }}
                />
              </span>
              <span className="shrink-0 text-xs font-semibold text-foreground">
                Setup {setupDone}/{setup.length}
              </span>
              <ChevronDown className={`w-4 h-4 shrink-0 text-muted-foreground transition ${showSetup ? "rotate-180" : ""}`} />
            </button>
            {showSetup && (
              <ul className="mt-3 space-y-1.5">
                {setup.map((s) => (
                  <li key={s.key}>
                    {s.done ? (
                      <div className="flex items-center gap-3 px-1 py-1.5 text-sm text-muted-foreground">
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                        <span className="line-through decoration-black/20">{s.label}</span>
                      </div>
                    ) : (
                      <Link
                        to={s.to}
                        search={s.search as never}
                        className="group flex items-start gap-3 rounded-lg px-1 py-1.5 hover:bg-black/[0.03]"
                      >
                        <Circle className="mt-0.5 w-4 h-4 shrink-0 text-black/25" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-foreground">{s.label}</span>
                          <span className="block text-xs text-muted-foreground">{s.hint}</span>
                        </span>
                        <ArrowRight className="mt-0.5 w-4 h-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-ink" />
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </AdminCard>

      {/* ===== Money ===== */}
      {can("revenue.view") && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          {[
            { label: "Booked this month", value: snapshot.data?.month, sub: `${snapshot.data?.monthCount ?? 0} tour${snapshot.data?.monthCount === 1 ? "" : "s"}`, dark: true, loading: snapshot.isLoading },
            { label: "Next 30 days", value: snapshot.data?.upcoming, sub: `${snapshot.data?.upcomingCount ?? 0} confirmed`, loading: snapshot.isLoading },
            { label: "Paid online · month", value: revenue.data?.month, sub: "Card and PayPal", loading: revenue.isLoading },
            { label: "Paid online · all time", value: revenue.data?.all, sub: "Since launch", loading: revenue.isLoading },
          ].map((k) => (
            <div
              key={k.label}
              className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 min-w-0 ${
                k.dark ? "bg-ink text-white" : "bg-white border border-black/[0.06]"
              }`}
            >
              <p className={`text-[10.5px] font-semibold uppercase tracking-[0.14em] leading-tight ${k.dark ? "text-white/55" : "text-muted-foreground"}`}>
                {k.label}
              </p>
              <p className="mt-2.5 font-display text-[24px] sm:text-[30px] font-bold leading-none tabular-nums tracking-[-0.02em] truncate">
                {k.loading ? "…" : fmtEur(k.value)}
              </p>
              <p className={`mt-1.5 text-[11px] ${k.dark ? "text-white/45" : "text-muted-foreground"}`}>{k.sub}</p>
              {k.dark && <span className="absolute right-4 top-4 h-2 w-2 rounded-full bg-primary" />}
            </div>
          ))}
        </div>
      )}

      {/* ===== Quick links ===== */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 mb-6">
        {quick.map((q) => (
          <Link
            key={q.to}
            to={q.to}
            className="group relative flex flex-col items-center gap-2 rounded-2xl border border-black/[0.06] bg-white px-2 py-3.5 text-center transition hover:-translate-y-0.5 hover:border-black/20 hover:shadow-[0_14px_30px_-18px_rgba(0,0,0,0.35)]"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f1f1f0] text-ink transition-colors group-hover:bg-ink group-hover:text-white">
              <q.Icon className="w-[18px] h-[18px]" />
            </span>
            <span className="text-xs font-semibold text-foreground">{q.label}</span>
            {(q.badge ?? 0) > 0 && (
              <span className="absolute right-2 top-2 min-w-5 rounded-full bg-primary px-1.5 text-center text-[10px] font-bold leading-5 text-white">
                {q.badge}
              </span>
            )}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] gap-6 items-start">
        <div className="min-w-0 space-y-6">
          {can("bookings.view") && <DashboardToday />}

          {/* ===== Upcoming this week ===== */}
          <AdminCard className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm font-semibold text-foreground">Coming up this week</p>
                <p className="text-xs text-muted-foreground">Tours from today to Sunday.</p>
              </div>
              <Link to="/admin/bookings" className="text-xs font-semibold text-primary hover:underline">
                All bookings →
              </Link>
            </div>
            {upcoming.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading…</p>
            ) : (upcoming.data ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No tours booked for the rest of this week.</p>
            ) : (
              <ul className="divide-y divide-border">
                {(upcoming.data ?? []).map((u: any) => {
                  const d = new Date(u.travel_date);
                  return (
                    <li key={u.id} className="py-2.5 flex items-center gap-3">
                      <div className="w-11 shrink-0 rounded-lg bg-[#f1f1f0] py-1 text-center">
                        <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {d.toLocaleDateString(undefined, { weekday: "short" })}
                        </p>
                        <p className="font-display text-base font-bold leading-none">{d.getDate()}</p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground truncate">{u.customer_name}</p>
                        <p className="text-xs text-muted-foreground truncate inline-flex items-center gap-1.5 max-w-full">
                          <span className="truncate">{u.tour_title || "Custom tour"}</span>
                          <span className="inline-flex shrink-0 items-center gap-0.5">
                            · <Users className="w-3 h-3" /> {u.guests}
                          </span>
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          u.status === "confirmed"
                            ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/25"
                            : "bg-primary/10 text-primary border-primary/20"
                        }`}
                      >
                        {u.status === "new" || u.status === "quoted" ? "Needs reply" : u.status}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </AdminCard>

          {can("bookings.view") && <CruiseArrivals />}
        </div>

        {/* ===== Right rail ===== */}
        <div className="min-w-0 space-y-6">
          {can("bookings.view") && <SiteStatus />}
          {can("marketing.manage") && (
          <AdminCard className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-primary" />
              <p className="text-sm font-semibold text-foreground">Promotions</p>
            </div>
            {promoLive ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 text-emerald-700 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                  {livePromotions.length} live on the site
                </span>
                <p className="text-sm text-foreground leading-snug">{livePromotions[0].headline}</p>
                {livePromotions[0].code && (
                  <p className="font-mono text-[11px] tracking-[0.2em] text-muted-foreground">{livePromotions[0].code}</p>
                )}
              </>
            ) : (
              <p className="text-xs text-muted-foreground">
                No campaign running. Create a banner and choose where it appears on the site.
              </p>
            )}
            <Link
              to="/admin/promotions"
              className="inline-flex rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground"
            >
              {promoLive ? "Manage promotions" : "Create promotion"}
            </Link>
          </AdminCard>
          )}

        </div>
      </div>
    </AdminShell>
  );
}
