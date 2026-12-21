import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, Loader2, Printer } from "lucide-react";
import { getGiftCard, revealGiftCode } from "@/lib/gift-vouchers.functions";
import { Wordmark, QMark } from "@/components/site/BrandLogo";
import { BRAND_NAME, SITE_URL } from "@/config/site";

export const Route = createFileRoute("/gift/$token")({
  component: GiftCardPage,
  head: () => ({
    meta: [
      { title: `Your gift card · ${BRAND_NAME}` },
      { name: "robots", content: "noindex,nofollow,noarchive" },
      // Never send this private address to other sites.
      { name: "referrer", content: "no-referrer" },
      { property: "og:title", content: `A gift for you · ${BRAND_NAME}` },
      { property: "og:description", content: "Open your gift card for a private day tour in Holland." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: `${SITE_URL}/photos/zaanse-schans.jpg` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const longDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
const shortDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { month: "2-digit", year: "2-digit" }) : "";

const CSS = `
@keyframes giftIn{from{opacity:0;transform:translateY(24px) rotateX(14deg) scale(.96)}to{opacity:1;transform:none}}
@keyframes giftSheen{0%{transform:translateX(-120%) skewX(-18deg)}55%,100%{transform:translateX(260%) skewX(-18deg)}}
@keyframes confetti{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--r))}}
@keyframes codeIn{from{opacity:0;letter-spacing:.5em;filter:blur(6px)}to{opacity:1;filter:none}}
.gc-emboss{text-shadow:0 1px 0 rgba(255,255,255,.18),0 -1px 0 rgba(0,0,0,.6)}
.gc-texture{background-image:radial-gradient(rgba(255,255,255,.035) 1px,transparent 1px);background-size:4px 4px}
@media print{
  header,footer,nav,.no-print{display:none!important}
  body{background:#fff!important}
  .gift-card{box-shadow:none!important;transform:none!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}
}
@media (prefers-reduced-motion:reduce){.gift-card,.gc-sheen,.gc-holo{animation:none!important}}
`;

function GiftCardPage() {
  const { token } = Route.useParams();
  const fetchCard = useServerFn(getGiftCard);
  const valid = /^[a-f0-9]{48}$/.test(token);
  const { data, isLoading } = useQuery({
    queryKey: ["gift-card", token],
    queryFn: () => fetchCard({ data: { token } }),
    enabled: valid,
    retry: false,
    staleTime: Infinity,
  });
  const [copied, setCopied] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [justRevealed, setJustRevealed] = useState(false);


  if (valid && isLoading) {
    return (
      <main className="min-h-[80vh] grid place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  if (!valid || !data || !data.found) {
    return (
      <Shell>
        <div className="mx-auto max-w-md text-center">
          <h1 className="font-display text-3xl font-bold">Gift card not found</h1>
          <p className="mt-3 text-muted-foreground">
            This link is not valid. Please check that you opened the whole link, or ask the person who gave you the gift
            card to send it again.
          </p>
          <Link to="/contact" className="mt-6 inline-flex rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white">
            Contact us
          </Link>
        </div>
      </Shell>
    );
  }

  const amount = `€${Math.round(data.amountCents / 100)}`;
  const inactive = data.state !== "valid";
  const shownCode = code ?? data.code ?? null;
  const revealed = !!shownCode;
  const stateText = {
    valid: null,
    used: "This gift card has been used. We hope you enjoyed your day out!",
    expired: `This gift card expired on ${longDate(data.expiresAt)}. Contact us and we'll see what we can do.`,
    cancelled: "This gift card is no longer valid. Please contact us if you think this is a mistake.",
  }[data.state];

  const copyCode = async () => {
    if (!shownCode) return;
    try {
      await navigator.clipboard.writeText(shownCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Your code:", shownCode);
    }
  };

  return (
    <Shell>
      <div className="mx-auto max-w-[620px]">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.3em] text-gold">
          {inactive ? "Gift card" : `A gift for you, ${data.recipientName}`}
        </p>
        <h1 className="mt-3 text-center font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          {inactive ? "Your gift card" : revealed ? "Enjoy your day out" : "Scratch to reveal your code"}
        </h1>

        <TiltCard inactive={inactive} overlay={justRevealed ? <Confetti /> : null}>
          {/* Card face */}
          <div className="gc-texture absolute inset-0" />
          <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_100%_0%,rgba(215,25,32,.28),transparent_55%)]" />
          <QMark className="pointer-events-none absolute -bottom-[38%] -right-[14%] h-[95%] w-auto text-white opacity-[0.05] grayscale" />
          {!inactive && (
            <div className="gc-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/[0.09] to-transparent animate-[giftSheen_6s_ease-in-out_1.2s_infinite]" />
          )}
          <div className="absolute inset-x-0 top-0 h-[5px] bg-[#d71920]" />

          <div className="relative flex h-full flex-col p-[5.5%]">
            <div className="flex items-start justify-between">
              <Wordmark name={BRAND_NAME} className="text-[clamp(22px,6vw,34px)]" />
              <div className="flex items-center gap-2">
                <span className="text-[clamp(8px,1.9vw,10px)] font-semibold uppercase tracking-[0.3em] text-white/70">Gift card</span>
                {/* Hologram seal */}
                <span className="relative grid h-[clamp(30px,8vw,44px)] w-[clamp(30px,8vw,44px)] place-items-center overflow-hidden rounded-full shadow-[inset_0_0_0_1px_rgba(255,255,255,.6),0_2px_8px_rgba(0,0,0,.5)]">
                  <span className="gc-holo absolute inset-[-20%] bg-[conic-gradient(from_0deg,#f4f4f4,#bdbdbd,#ffd9da,#ececec,#a9a9a9,#fff1f1,#f4f4f4)] animate-[spin_7s_linear_infinite]" />
                  <QMark className="relative h-[62%] w-[62%] text-ink/85" />
                </span>
              </div>
            </div>

            <div className="mt-auto">
              <div className="gc-emboss font-display text-[clamp(44px,13vw,84px)] font-extrabold leading-[0.9] tracking-tight">
                {amount}
              </div>
              <div className="mt-[3%] flex items-end justify-between gap-4">
                <div className="min-w-0 flex-1">
                  {inactive ? (
                    <div className="inline-flex -rotate-3 rounded-md border-2 border-[#d71920] px-3 py-1 font-display text-[clamp(14px,4vw,22px)] font-extrabold uppercase tracking-widest text-[#d71920]">
                      {data.state === "used" ? "Used" : data.state === "expired" ? "Expired" : "Not valid"}
                    </div>
                  ) : (
                    <ScratchStrip
                      token={token}
                      code={shownCode}
                      onCode={(c) => setCode(c)}
                      onDone={() => setJustRevealed(true)}
                    />
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-[clamp(7px,1.8vw,9px)] font-semibold uppercase tracking-[0.25em] text-white/50">Valid thru</div>
                  <div className="gc-emboss font-mono text-[clamp(13px,3.4vw,17px)] font-semibold">{shortDate(data.expiresAt)}</div>
                </div>
              </div>
            </div>
          </div>
        </TiltCard>

        {revealed && !inactive && (
          <div className="no-print mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={copyCode}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition active:scale-95"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copied" : "Copy code"}
            </button>
            <span className="text-xs text-muted-foreground">
              {data.revealedAt && !justRevealed ? `Scratched on ${longDate(data.revealedAt)}` : "Your code is saved on this page"}
            </span>
          </div>
        )}

        {/* The note */}
        <div className="relative mx-auto mt-10 max-w-[560px] rounded-2xl border border-border bg-card px-6 py-7 shadow-[0_20px_50px_-35px_rgba(0,0,0,.45)] sm:px-9">
          <div className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-[-2deg] rounded-sm bg-[#d71920]/90" />
          <div className="text-[10px] font-semibold uppercase tracking-[0.3em] text-muted-foreground">To</div>
          <div className="font-display text-xl font-bold">{data.recipientName}</div>
          {data.message && (
            <p className="mt-4 font-display text-lg italic leading-relaxed text-foreground/90">“{data.message}”</p>
          )}
          <div className="mt-5 text-right">
            <div className="text-[10px] font-semibold uppercase tracking-[0.3em] text-muted-foreground">With love from</div>
            <div className="font-display text-lg font-bold">{data.buyerName}</div>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-5 text-sm">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-muted-foreground">Value</div>
              <div className="font-semibold">{amount}</div>
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.25em] text-muted-foreground">Valid until</div>
              <div className="font-semibold">{longDate(data.expiresAt)}</div>
            </div>
          </div>
        </div>

        {stateText && (
          <div className="mt-6 rounded-xl border border-border bg-card px-5 py-4 text-center text-sm">{stateText}</div>
        )}

        {!inactive && (
          <>
            <div className="mt-12">
              <h2 className="text-center font-display text-xl font-bold">How to use it</h2>
              <ol className="mt-5 grid gap-3 sm:grid-cols-3">
                {[
                  ["Choose a tour", "Windmills, tulips, canal villages, Bruges and more, for up to 6 people."],
                  ["Pick your date", "Any date before your gift card expires."],
                  ["Enter the code", "Type it in the Promo code box when you book."],
                ].map(([t, d], i) => (
                  <li key={t} className="rounded-xl border border-border bg-card p-4">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-[#d71920] text-xs font-bold text-white">
                      {i + 1}
                    </span>
                    <div className="mt-3 font-semibold">{t}</div>
                    <p className="mt-1 text-sm text-muted-foreground">{d}</p>
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-center text-xs text-muted-foreground">
                The code works once. If your tour costs more than the gift card, you pay the difference. Keep this link
                private: anyone who has it can see the code.
              </p>
            </div>

            <div className="no-print mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/tours"
                className="inline-flex flex-1 items-center justify-center rounded-full bg-[#d71920] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#b51217]"
              >
                Choose your tour
              </Link>
              {revealed && (
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-6 py-3.5 text-sm font-semibold"
                >
                  <Printer className="h-4 w-4" /> Print or save as PDF
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </Shell>
  );
}

/** A credit-card shaped card that tilts towards the mouse. */
function TiltCard({
  children,
  inactive,
  overlay,
}: {
  children: React.ReactNode;
  inactive: boolean;
  overlay?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`;
  };
  const reset = () => {
    if (ref.current) ref.current.style.transform = "";
  };
  return (
    <div className="relative mt-8 [perspective:1200px]">
      <div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={reset}
        className={`gift-card relative mx-auto aspect-[1.586] w-full max-w-[560px] overflow-hidden rounded-[clamp(14px,3.6vw,22px)] bg-[#0b0b0b] text-white shadow-[0_40px_80px_-30px_rgba(0,0,0,.65),0_0_0_1px_rgba(255,255,255,.06)_inset] transition-transform duration-300 ease-out [transform-style:preserve-3d] ${
          inactive ? "opacity-70 grayscale" : "animate-[giftIn_.9s_cubic-bezier(.2,.8,.2,1)_both]"
        }`}
      >
        {children}
      </div>
      {overlay}
    </div>
  );
}

/**
 * Silver scratch-off strip. The code is fetched from the server only when the
 * guest starts scratching; after that it stays shown on this page.
 */
function ScratchStrip({
  token,
  code,
  onCode,
  onDone,
}: {
  token: string;
  code: string | null;
  onCode: (c: string) => void;
  onDone: () => void;
}) {
  const reveal = useServerFn(revealGiftCode);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scratching, setScratching] = useState(!code);
  const [fading, setFading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const strokes = useRef(0);

  // Paint the silver foil.
  useEffect(() => {
    if (!scratching) return;
    const c = canvasRef.current;
    const w = wrapRef.current;
    if (!c || !w) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { width, height } = w.getBoundingClientRect();
    c.width = Math.round(width * dpr);
    c.height = Math.round(height * dpr);
    const ctx = c.getContext("2d")!;
    ctx.scale(dpr, dpr);
    const g = ctx.createLinearGradient(0, 0, width, height);
    g.addColorStop(0, "#9a9a9a");
    g.addColorStop(0.25, "#e9e9e9");
    g.addColorStop(0.5, "#a8a8a8");
    g.addColorStop(0.75, "#f2f2f2");
    g.addColorStop(1, "#8f8f8f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < width * height * 0.08; i++) {
      ctx.fillStyle = `rgba(${Math.random() < 0.5 ? "255,255,255" : "0,0,0"},${Math.random() * 0.12})`;
      ctx.fillRect(Math.random() * width, Math.random() * height, 1, 1);
    }
    ctx.fillStyle = "rgba(40,40,40,.75)";
    ctx.font = `700 ${Math.max(10, Math.min(13, height * 0.3))}px Poppins, system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SCRATCH HERE", width / 2, height / 2);
  }, [scratching]);

  const finish = useCallback(() => {
    setFading(true);
    setTimeout(() => {
      setScratching(false);
      onDone();
    }, 600);
  }, [onDone]);

  const startReveal = useCallback(async () => {
    if (started.current) return;
    started.current = true;
    try {
      const r = await reveal({ data: { token } });
      onCode(r.code);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      started.current = false;
    }
  }, [reveal, token, onCode]);

  const pos = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const scratchAt = (p: { x: number; y: number }) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    const size = Math.max(18, c.getBoundingClientRect().height * 0.55);
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = size;
    ctx.beginPath();
    const from = last.current ?? p;
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
    if (++strokes.current % 6 === 0) {
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      let clear = 0;
      for (let i = 3; i < data.length; i += 32) if (data[i] === 0) clear++;
      if (clear / (data.length / 32) > 0.45) finish();
    }
  };

  const onDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = null;
    startReveal();
    scratchAt(pos(e));
  };
  const onMove = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (drawing.current) scratchAt(pos(e));
  };
  const onUp = () => {
    drawing.current = false;
    last.current = null;
  };

  return (
    <div>
      <div
        ref={wrapRef}
        className="relative h-[clamp(38px,10vw,56px)] w-full max-w-[300px] overflow-hidden rounded-md bg-white text-ink"
      >
        <div className="absolute inset-0 grid place-items-center px-3">
          {code ? (
            <span className="whitespace-nowrap font-mono text-[clamp(14px,4.2vw,22px)] font-bold tracking-[0.12em] animate-[codeIn_.6s_ease-out_both]">
              {code}
            </span>
          ) : (
            <Loader2 className={`h-4 w-4 animate-spin text-muted-foreground ${started.current ? "" : "opacity-0"}`} />
          )}
        </div>
        {scratching && (
          <canvas
            ref={canvasRef}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            aria-label="Scratch to reveal your gift card code"
            className={`absolute inset-0 h-full w-full cursor-grab touch-none transition-opacity duration-500 active:cursor-grabbing ${
              fading ? "opacity-0" : "opacity-100"
            }`}
          />
        )}
      </div>
      {scratching && !fading && (
        <button
          onClick={() => {
            startReveal();
            finish();
          }}
          className="no-print mt-1.5 text-[clamp(9px,2.2vw,11px)] text-white/55 underline underline-offset-2 hover:text-white"
        >
          Can't scratch? Tap to reveal
        </button>
      )}
      {error && <p className="mt-1 text-[11px] text-[#ff8a8e]">{error}</p>}
    </div>
  );
}

function Confetti() {
  const bits = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    const d = 140 + Math.random() * 160;
    return {
      x: `${Math.cos(a) * d}px`,
      y: `${Math.sin(a) * d - 60}px`,
      r: `${Math.random() * 720 - 360}deg`,
      c: i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? "#d71920" : "#d9d9d9",
      delay: Math.random() * 0.15,
    };
  });
  return (
    <div className="pointer-events-none absolute left-[28%] top-[72%] z-20">
      {bits.map((b, i) => (
        <span
          key={i}
          className="absolute block h-2 w-1.5 rounded-[1px]"
          style={
            {
              background: b.c,
              "--x": b.x,
              "--y": b.y,
              "--r": b.r,
              animation: `confetti 1.3s cubic-bezier(.15,.7,.3,1) ${b.delay}s both`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-[80vh] overflow-x-clip bg-background px-5 pb-20 pt-28 sm:pt-36">
      <style>{CSS}</style>
      {children}
    </main>
  );
}
