import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { sendDirectEmail, SEND_FROM } from "@/lib/direct-email.functions";
import { SITE_DOMAIN } from "@/config/site";

export type ComposeDraft = { to?: string; subject?: string; message?: string; quote?: string };

/** "Write email" window: sends from info@ (or bookings@ / hello@) in the branded layout. */
export function ComposeEmail({
  open,
  onOpenChange,
  draft,
  onSent,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  draft?: ComposeDraft;
  onSent?: () => void;
}) {
  const send = useServerFn(sendDirectEmail);
  const [from, setFrom] = useState<(typeof SEND_FROM)[number]>("info");
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTo(draft?.to ?? "");
    setSubject(draft?.subject ?? "");
    setMessage(draft?.message ?? "");
  }, [open, draft?.to, draft?.subject, draft?.message]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await send({ data: { to, subject, message, from, quote: draft?.quote } });
      toast.success(`Sent from ${r.from}`);
      onOpenChange(false);
      onSent?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send the email.");
    } finally {
      setBusy(false);
    }
  };

  const field =
    "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:border-foreground focus:outline-none";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Write email</DialogTitle>
          <DialogDescription>
            Sent as a branded letter with your logo and signature. Replies arrive in your Gmail.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">From</span>
            <select value={from} onChange={(e) => setFrom(e.target.value as typeof from)} className={`${field} mt-1`}>
              {SEND_FROM.map((m) => (
                <option key={m} value={m}>
                  {m}@{SITE_DOMAIN}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">To</span>
            <input type="email" required value={to} onChange={(e) => setTo(e.target.value)} placeholder="guest@example.com" className={`${field} mt-1`} />
          </label>
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Subject</span>
            <input required maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} className={`${field} mt-1`} />
          </label>
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Message</span>
            <textarea required rows={9} value={message} onChange={(e) => setMessage(e.target.value)} className={`${field} mt-1 resize-y`} />
            <span className="mt-1 block text-xs text-muted-foreground">
              Your signature (The QUE Holland team, website and email) is added automatically.
              {draft?.quote ? " Their original message is shown below yours." : ""}
            </span>
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => onOpenChange(false)} className="rounded-full border border-border px-4 py-2 text-sm">
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {busy ? "Sending…" : "Send"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
