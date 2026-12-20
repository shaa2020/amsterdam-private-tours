import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Gift, Send, X } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminListGiftVouchers,
  adminIssueGiftVoucher,
  adminCancelGiftVoucher,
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

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";

function AdminGiftVouchers() {
  const qc = useQueryClient();
  const list = useServerFn(adminListGiftVouchers);
  const issue = useServerFn(adminIssueGiftVoucher);
  const cancel = useServerFn(adminCancelGiftVoucher);
  const [busy, setBusy] = useState<string | null>(null);
  const { data = [], isLoading } = useQuery({ queryKey: ["admin-gift-vouchers"], queryFn: () => list() });

  const run = async (id: string, kind: "issue" | "cancel") => {
    if (kind === "issue" && !confirm("Has this voucher been paid? This creates the code and emails the voucher.")) return;
    if (kind === "cancel" && !confirm("Cancel this voucher request?")) return;
    setBusy(id);
    try {
      if (kind === "issue") {
        const r = await issue({ data: { id } });
        toast.success(`Voucher ${r.code} sent to ${r.sentTo}`);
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
            Requests from the gift voucher page. Send the buyer payment details by email; once paid, press{" "}
            <strong>Issue voucher</strong>. That creates a one-time code (valid 24 months) and emails the voucher. The code
            also appears under Discount codes.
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
                  <div className="flex gap-2">
                    {v.status !== "cancelled" && (
                      <button
                        onClick={() => run(v.id, "issue")}
                        disabled={busy === v.id}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3.5 py-2 text-xs font-semibold text-background disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {v.status === "issued" ? "Resend voucher" : "Issue voucher"}
                      </button>
                    )}
                    {v.status === "requested" && (
                      <button
                        onClick={() => run(v.id, "cancel")}
                        disabled={busy === v.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
