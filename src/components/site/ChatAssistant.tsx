import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { MessageCircle, Send, X } from "lucide-react";
import { askAssistant } from "@/lib/chat.functions";
import { useSiteBrand } from "@/lib/brand";
import { whatsappHref } from "@/components/site/Whatsapp";

type Msg = { role: "user" | "assistant"; content: string };

const HIDDEN = ["/admin", "/booking", "/invoice", "/trip", "/tip", "/guide/", "/unsubscribe", "/email", "/login", "/auth", "/reset"];
const SUGGESTIONS = [
  "Which tour is best for a first visit?",
  "How much is a tour for 5 people?",
  "Can you pick us up at our hotel?",
];
const STORE = "qh_chat_v1";

/** Linkify plain URLs in assistant replies. */
function Rich({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s)]+)/g);
  return (
    <>
      {parts.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <a key={i} href={p.replace(/[.,]$/, "")} className="underline text-gold break-all">
            {p.replace(/^https?:\/\/(www\.)?/, "").replace(/[.,]$/, "")}
          </a>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export function ChatAssistant() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { business } = useSiteBrand();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const selfRef = useRef<HTMLDivElement>(null);
  const [lift, setLift] = useState(0);

  // Sit above whatever bar is fixed to the bottom of the screen (book bars,
  // offer strips) on any page, so the bubble never covers a button.
  useEffect(() => {
    const measure = () => {
      let h = 0;
      const vh = window.innerHeight;
      document.querySelectorAll<HTMLElement>(".fixed, .sticky, #tt24-bottom-stack").forEach((el) => {
        if (selfRef.current?.contains(el)) return;
        const cs = getComputedStyle(el);
        if (cs.position !== "fixed" && cs.position !== "sticky") return;
        if (cs.display === "none" || cs.visibility === "hidden") return;
        const r = el.getBoundingClientRect();
        if (r.height <= 0 || r.height > vh * 0.4 || r.width < window.innerWidth * 0.5) return;
        if (r.bottom >= vh - 2) h = Math.max(h, vh - r.top);
      });
      setLift(Math.round(h));
    };
    measure();
    const t = window.setInterval(measure, 1200);
    window.addEventListener("resize", measure);
    return () => {
      window.clearInterval(t);
      window.removeEventListener("resize", measure);
    };
  }, [path]);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORE);
      if (saved) setMsgs(JSON.parse(saved));
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(STORE, JSON.stringify(msgs.slice(-14)));
    } catch {
      /* ignore */
    }
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, open]);

  if (HIDDEN.some((p) => path.startsWith(p))) return null;

  const send = async (q: string) => {
    const content = q.trim().slice(0, 800);
    if (!content || busy) return;
    const next = [...msgs, { role: "user" as const, content }];
    setMsgs(next);
    setText("");
    setBusy(true);
    try {
      const res = await askAssistant({ data: { messages: next.slice(-10), page: path } });
      setMsgs((m) => [...m, { role: "assistant", content: res.reply }]);
    } catch {
      setMsgs((m) => [
        ...m,
        { role: "assistant", content: "Sorry, something went wrong. Please message us on WhatsApp or email." },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const bottom = `${lift + 12}px`;

  return (
    <div ref={selfRef}>
      {open ? (
        <div
          role="dialog"
          aria-label="Ask us anything"
          style={{ bottom }}
          className="fixed right-3 left-3 sm:left-auto sm:right-6 z-50 sm:w-[370px] max-h-[min(560px,calc(100dvh-120px))] flex flex-col bg-white border border-ink/10 rounded-2xl shadow-[0_24px_60px_rgba(10,10,10,0.25)] overflow-hidden animate-fade-in"
        >
          <div className="flex items-center justify-between px-4 py-3 bg-ink text-white">
            <div>
              <p className="text-sm font-semibold">Ask us anything</p>
              <p className="text-[11px] text-white/70">Instant answers about tours, prices & pick-up</p>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="p-1.5 rounded-full hover:bg-white/10">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3 text-[13.5px] leading-relaxed">
            <div className="bg-cloud/60 text-ink rounded-2xl rounded-tl-sm px-3.5 py-2.5 max-w-[88%]">
              Hi! 👋 I can help you choose a tour, explain prices (one price per group, up to 6 people) or answer questions.
            </div>
            {msgs.length === 0 ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => void send(s)}
                    className="text-[12px] border border-ink/15 rounded-full px-3 py-1.5 text-ink hover:border-gold hover:text-gold transition-colors text-left"
                  >
                    {s}
                  </button>
                ))}
              </div>
            ) : null}
            {msgs.map((m, i) => (
              <div
                key={i}
                className={
                  m.role === "user"
                    ? "ml-auto bg-ink text-white rounded-2xl rounded-tr-sm px-3.5 py-2.5 max-w-[85%] whitespace-pre-line"
                    : "bg-cloud/60 text-ink rounded-2xl rounded-tl-sm px-3.5 py-2.5 max-w-[88%] whitespace-pre-line"
                }
              >
                {m.role === "assistant" ? <Rich text={m.content} /> : m.content}
              </div>
            ))}
            {busy ? (
              <div className="bg-cloud/60 rounded-2xl rounded-tl-sm px-3.5 py-3 w-16 flex gap-1">
                {[0, 1, 2].map((d) => (
                  <span key={d} className="size-1.5 rounded-full bg-ink/50 animate-pulse" style={{ animationDelay: `${d * 150}ms` }} />
                ))}
              </div>
            ) : null}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void send(text);
            }}
            className="border-t border-ink/10 p-2.5 flex gap-2"
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type your question…"
              maxLength={800}
              className="flex-1 min-w-0 px-3 py-2.5 text-[16px] sm:text-sm rounded-xl bg-cloud/40 border border-transparent focus:border-ink/20 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !text.trim()}
              aria-label="Send"
              className="shrink-0 size-11 rounded-xl bg-gold text-white flex items-center justify-center disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          {business.whatsappPhone ? (
            <a
              href={whatsappHref(business.whatsappPhone, "Hi! I have a question about your private tours.")}
              target="_blank"
              rel="noreferrer"
              className="text-center text-[11px] text-body pb-2.5 hover:text-gold"
            >
              Prefer a person? Message us on WhatsApp
            </a>
          ) : null}
        </div>
      ) : null}
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          aria-label="Ask us a question"
          style={{ bottom }}
          className="fixed right-4 lg:right-24 z-40 h-12 pl-4 pr-5 transition-[bottom] duration-300 rounded-full bg-gold text-white flex items-center gap-2 shadow-[0_10px_30px_rgba(10,10,10,0.28)] hover:scale-105 transition-transform duration-300 text-[13px] font-semibold"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="hidden sm:inline">Ask us</span>
        </button>
      ) : null}
    </div>
  );
}
