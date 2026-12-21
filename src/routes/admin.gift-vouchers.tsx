import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Copy, ExternalLink, Gift, Link2, MessageCircle, RefreshCw, Send, X } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminListGiftVouchers,
  adminIssueGiftVoucher,
  adminCancelGiftVoucher,
  adminResetGiftLink,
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
