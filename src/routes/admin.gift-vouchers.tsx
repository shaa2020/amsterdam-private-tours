import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CheckCircle2, Copy, ExternalLink, Gift, Search, XCircle, Link2, MessageCircle, RefreshCw, Send, X } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminListGiftVouchers,
  adminIssueGiftVoucher,
  adminCancelGiftVoucher,
  adminResetGiftLink,
  adminCheckGiftCode,
  adminMarkGiftUsed,
  type GiftCheck,
  giftCardUrl,
  type GiftVoucher,
} from "@/lib/gift-vouchers.functions";

export const Route = createFileRoute("/admin/gift-vouchers")({
  component: AdminGiftVouchers,
  head: () => ({ meta: [{ title: "Gift vouchers · Admin" }] }),
});

const STATUS: Record<GiftVoucher["status"], { label: string; cls: string }> = {
  requested: { label: "Waiting for payment", cls: "bg-amber-100 text-amber-900" },
  issued: { label: "Issued", cls: "bg-emerald-100 text-emerald-900" },
  cancelled: { label: "Cancelled", cls: "bg-muted text-muted-foreground" },
};

const btnDark =
  "inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3.5 py-2 text-xs font-semibold text-background disabled:opacity-50";
const btnLight = "inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs disabled:opacity-50";

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

function AdminGiftVouchers() {
  const qc = useQueryClient();
  const list = useServerFn(adminListGiftVouchers);
  const issue = useServerFn(adminIssueGiftVoucher);
  const cancel = useServerFn(adminCancelGiftVoucher);
  const resetLink = useServerFn(adminResetGiftLink);
  const [busy, setBusy] = useState<string | null>(null);
  const { data = [], isLoading } = useQuery({ queryKey: ["admin-gift-vouchers"], queryFn: () => list() });

  const copy = async (text: string, what = "Link copied") => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(what);
    } catch {
      window.prompt("Copy this link:", text);
    }
  };

  const whatsappText = (v: GiftVoucher, url: string) =>
    `Hi ${v.recipient_name}! ${v.buyer_name} has given you a QUE Holland gift card for a private day tour. Open your gift card here: ${url}`;

  const run = async (v: GiftVoucher, kind: "issue" | "email" | "cancel" | "reset") => {
    const id = v.id;
    if (kind === "issue" && !confirm("Has this voucher been paid? This creates the one-time code and the private gift card link.")) return;
    if (kind === "cancel" && !confirm(v.status === "issued" ? "Cancel this voucher? The code and the gift card link stop working." : "Cancel this voucher request?")) return;
    if (kind === "reset" && !confirm("Make a new link? The old link stops working at once. Use this if the link was sent to the wrong person.")) return;
    setBusy(id);
    try {
      if (kind === "issue") {
        const r = await issue({ data: { id, email: false } });
        if (r.link) await copy(r.link, `Voucher ${r.code} issued. Gift card link copied`);
        else toast.success(`Voucher ${r.code} issued`);
      } else if (kind === "email") {
        const r = await issue({ data: { id, email: true } });
        if (r.emailed) toast.success(`Gift card emailed to ${r.sentTo}`);
        else toast.error("The email could not be sent. Share the link by WhatsApp instead.");
      } else if (kind === "reset") {
        const r = await resetLink({ data: { id } });
        await copy(r.url, "New link made and copied. The old link no longer works");
      } else {
        await cancel({ data: { id } });
        toast.success("Cancelled");
      }
      qc.invalidateQueries({ queryKey: ["admin-gift-vouchers"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(null);
    }
  };

  const open = data.filter((v) => v.status === "requested").length;

  return (
    <AdminShell requires="discounts.manage">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Gift vouchers</h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Requests from the gift voucher page. Once the buyer has paid, press <strong>Issue voucher</strong>. That creates a
            one-time code (valid 24 months) and a private gift card page. Share that page by WhatsApp or copy the link.
            Only someone with the exact link can open it, and the code disappears from it once it has been used.
          </p>
        </div>

        <GiftChecker onChange={() => qc.invalidateQueries({ queryKey: ["admin-gift-vouchers"] })} />

        {open > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {open} request{open > 1 ? "s" : ""} waiting for payment.
          </div>
        )}

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : data.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-10 text-center">
            <Gift className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">No gift voucher requests yet.</p>
          </div>
        ) : (
          <div className="grid gap-3">
            {data.map((v) => (
              <div key={v.id} className="rounded-xl border border-border bg-card p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xl font-semibold">€{(v.amount_cents / 100).toFixed(0)}</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${STATUS[v.status].cls}`}>
                        {STATUS[v.status].label}
                      </span>
                      {v.code && <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs">{v.code}</span>}
                    </div>
                    <p className="mt-1 text-sm">
                      For <strong>{v.recipient_name}</strong> from {v.buyer_name}{" "}
                      <a href={`mailto:${v.buyer_email}`} className="text-primary underline">
                        {v.buyer_email}
                      </a>
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Requested {fmt(v.created_at)} · Ref {v.id.slice(0, 8).toUpperCase()} · Send to{" "}
                      {v.send_to === "recipient" ? v.recipient_email : "buyer"}
                      {v.expires_at ? ` · Valid until ${fmt(v.expires_at)}` : ""}
                    </p>
                    {v.message && <p className="mt-2 text-sm italic text-muted-foreground">“{v.message}”</p>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {v.status === "requested" && (
                      <button onClick={() => run(v, "issue")} disabled={busy === v.id} className={btnDark}>
                        <Send className="h-3.5 w-3.5" /> Issue voucher
                      </button>
                    )}
                    {v.status === "requested" && (
                      <button onClick={() => run(v, "cancel")} disabled={busy === v.id} className={btnLight}>
                        <X className="h-3.5 w-3.5" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
                {v.status === "issued" && v.access_token && (
                  <div className="mt-4 rounded-lg border border-border bg-muted/40 p-3">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <Link2 className="h-3.5 w-3.5" /> Private gift card link
                      <span className="ml-auto font-normal normal-case tracking-normal">
                        {v.code_revealed_at
                          ? `Code scratched ${fmt(v.code_revealed_at)}`
                          : v.link_viewed_at
                            ? `Opened ${fmt(v.link_viewed_at)} · not scratched yet`
                            : "Not opened yet"}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(whatsappText(v, giftCardUrl(v.access_token)))}`}
                        target="_blank"
                        rel="noreferrer"
                        className={btnDark}
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> Send on WhatsApp
                      </a>
                      <button onClick={() => copy(giftCardUrl(v.access_token!))} className={btnLight}>
                        <Copy className="h-3.5 w-3.5" /> Copy link
                      </button>
                      <a href={giftCardUrl(v.access_token)} target="_blank" rel="noreferrer" className={btnLight}>
                        <ExternalLink className="h-3.5 w-3.5" /> Open
                      </a>
                      <button onClick={() => run(v, "email")} disabled={busy === v.id} className={btnLight}>
                        <Send className="h-3.5 w-3.5" /> Email it
                      </button>
                      <button onClick={() => run(v, "reset")} disabled={busy === v.id} className={btnLight}>
                        <RefreshCw className="h-3.5 w-3.5" /> New link
                      </button>
                      <button onClick={() => run(v, "cancel")} disabled={busy === v.id} className={btnLight}>
                        <X className="h-3.5 w-3.5" /> Cancel voucher
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}

const STATE: Record<Extract<GiftCheck, { found: true }>["state"], { label: string; note: string; ok: boolean }> = {
  valid: { label: "Valid", note: "This gift card can be used.", ok: true },
  used: { label: "Already used", note: "This gift card has been used and can't be used again.", ok: false },
  expired: { label: "Expired", note: "This gift card is past its end date.", ok: false },
  cancelled: { label: "Cancelled", note: "This gift card was cancelled.", ok: false },
  not_issued: { label: "Not paid yet", note: "This voucher was requested but never issued.", ok: false },
};

function GiftChecker({ onChange }: { onChange: () => void }) {
  const check = useServerFn(adminCheckGiftCode);
  const markUsed = useServerFn(adminMarkGiftUsed);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<GiftCheck | null>(null);

  const run = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (code.trim().length < 3) return;
    setBusy(true);
    try {
      setRes(await check({ data: { code } }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const use = async () => {
    if (!res?.found) return;
    if (!confirm(`Mark ${res.code} as used? It will stop working on the website.`)) return;
    setBusy(true);
    try {
      await markUsed({ data: { code: res.code } });
      toast.success("Marked as used");
      setRes(await check({ data: { code: res.code } }));
      onChange();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const st = res?.found ? STATE[res.state] : null;

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center gap-2 font-semibold">
        <Search className="h-4 w-4" /> Check a gift card
      </div>
      <p className="mt-1 text-sm text-muted-foreground">Type the code a guest gives you to see if it is real and can still be used.</p>
      <form onSubmit={run} className="mt-3 flex gap-2">
        <input
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase());
            setRes(null);
          }}
          placeholder="GIFT-XXXXXXXX"
          autoCapitalize="characters"
          spellCheck={false}
          className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2.5 font-mono text-sm uppercase tracking-wider outline-none focus:border-foreground"
        />
        <button type="submit" disabled={busy || code.trim().length < 3} className={btnDark}>
          {busy ? "Checking…" : "Check"}
        </button>
      </form>

      {res && !res.found && (
        <div className="mt-4 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <div className="font-semibold">Not a QUE Holland gift card</div>
            <div className="mt-0.5">No gift card has this code. Check the spelling with the guest.</div>
          </div>
        </div>
      )}

      {res?.found && st && (
        <div className={`mt-4 rounded-lg border p-4 text-sm ${st.ok ? "border-emerald-200 bg-emerald-50" : "border-red-200 bg-red-50"}`}>
          <div className="flex items-start gap-3">
            {st.ok ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            ) : (
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`font-semibold ${st.ok ? "text-emerald-900" : "text-red-900"}`}>{st.label}</span>
                <span className="font-mono text-xs">{res.code}</span>
              </div>
              <div className={st.ok ? "text-emerald-900" : "text-red-900"}>{st.note}</div>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-foreground sm:grid-cols-3">
                <Info k="Value" v={`€${Math.round(res.amountCents / 100)}`} />
                <Info k="For" v={res.recipientName} />
                <Info k="From" v={res.buyerName} />
                <Info k="Issued" v={fmt(res.issuedAt)} />
                <Info k="Valid until" v={fmt(res.expiresAt)} />
                <Info k="Scratched" v={res.scratchedAt ? fmt(res.scratchedAt) : "Not yet"} />
              </dl>
              {res.usedOn && (
                <div className="mt-3 rounded-md bg-white/70 p-3 text-foreground">
                  Used on {fmt(res.usedOn.at)}
                  {res.usedOn.guest ? ` by ${res.usedOn.guest}` : ""}
                  {res.usedOn.tour ? ` for ${res.usedOn.tour}` : ""}
                  {res.usedOn.date ? ` on ${fmt(res.usedOn.date)}` : ""}
                  {res.usedOn.reference ? ` (booking ${res.usedOn.reference})` : ""}.
                </div>
              )}
              {res.markedUsedByHand && <div className="mt-3 text-foreground">Marked as used by hand in the admin.</div>}
              {res.state === "valid" && (
                <button onClick={use} disabled={busy} className={`${btnLight} mt-3`}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Mark as used (paid in person)
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{k}</dt>
      <dd className="truncate font-medium">{v}</dd>
    </div>
  );
}
