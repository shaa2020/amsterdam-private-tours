/**
 * Original artwork for the site, used wherever no photo has been uploaded yet.
 *
 * Flat, poster-style scenes of the places the tours go to, drawn in the
 * site's three colours (black, red, white and greys between them). Each scene
 * has a little quiet motion: sails turn, boats rock, the red car drives.
 * Motion stops for visitors who ask their device for reduced motion.
 *
 * As soon as a real photo is uploaded in the admin, MediaImage shows the photo
 * instead; nothing needs to be removed.
 */
import type { CSSProperties, ReactNode } from "react";

// Colours come from CSS variables (see .art / .art-dark in styles.css), so the
// same scene can be drawn by day or, for dark page headers, by night.
const INK = "var(--a-ink)";
const RED = "var(--a-red)";
const PAPER = "var(--a-paper)";
const MIST = "var(--a-mist)";
const STONE = "var(--a-stone)";
const ASH = "var(--a-ash)";
const WHITE = "var(--a-white)";
/** Large light areas (fields, roads, canals): white by day, dark grey at night. */
const LIGHT = "var(--a-light)";

export type ArtScene =
  | "amsterdam"
  | "zaanse"
  | "volendam"
  | "keukenhof"
  | "giethoorn"
  | "delft"
  | "kinderdijk"
  | "cruise"
  | "transfer"
  | "hero";

/** Picks a scene from a tour title, slug or image alt text. */
export function sceneFor(text: string | null | undefined): ArtScene {
  const t = (text ?? "").toLowerCase();
  if (/keukenhof|tulip|lisse|flower|bloem/.test(t)) return "keukenhof";
  if (/giethoorn/.test(t)) return "giethoorn";
  if (/kinderdijk|rotterdam/.test(t)) return "kinderdijk";
  if (/delft|hague|haag|scheveningen/.test(t)) return "delft";
  if (/volendam|marken|edam|fishing|harbou?r/.test(t)) return "volendam";
  if (/zaanse|windmill|countryside|cheese|clog/.test(t)) return "zaanse";
  if (/cruise|shore|ship|port|terminal/.test(t)) return "cruise";
  if (/schiphol|airport|transfer/.test(t)) return "transfer";
  return "amsterdam";
}

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

function spin(cx: number, cy: number, seconds: number, reverse = false): CSSProperties {
  return {
    transformOrigin: `${cx}px ${cy}px`,
    animationDuration: `${seconds}s`,
    animationDirection: reverse ? "reverse" : "normal",
  };
}

/** Smock windmill. (x, base) is the bottom centre; s scales it. */
function Mill({
  x,
  base,
  s = 1,
  color = INK,
  sail = color,
  speed = 14,
  phase = 0,
}: {
  x: number;
  base: number;
  s?: number;
  color?: string;
  sail?: string;
  speed?: number;
  phase?: number;
}) {
  const h = 46 * s;
  const bw = 13 * s;
  const tw = 6.5 * s;
  const top = base - h;
  const cx = x;
  const cy = top - 3 * s;
  const L = 34 * s;
  const lw = 6 * s;
  const blade = (a: number) => (
    <g key={a} transform={`rotate(${a + phase} ${cx} ${cy})`}>
      <line x1={cx} y1={cy} x2={cx} y2={cy - L} stroke={sail} strokeWidth={1.4 * s} />
      <rect
        x={cx + 0.6 * s}
        y={cy - L}
        width={lw}
        height={L - 7 * s}
        fill="none"
        stroke={sail}
        strokeWidth={0.9 * s}
      />
      {[0.25, 0.5, 0.75].map((f) => (
        <line
          key={f}
          x1={cx + 0.6 * s}
          x2={cx + 0.6 * s + lw}
          y1={cy - L + (L - 7 * s) * f}
          y2={cy - L + (L - 7 * s) * f}
          stroke={sail}
          strokeWidth={0.6 * s}
        />
      ))}
    </g>
  );
  return (
    <g>
      <path
        d={`M${x - bw} ${base} L${x - tw} ${top} L${x + tw} ${top} L${x + bw} ${base} Z`}
        fill={color}
      />
      {/* stage (gallery) */}
      <rect x={x - bw - 4 * s} y={base - 16 * s} width={(bw + 4 * s) * 2} height={1.6 * s} fill={color} />
      <path
        d={`M${x - tw - 1.5 * s} ${top} Q${x} ${top - 10 * s} ${x + tw + 1.5 * s} ${top} Z`}
        fill={color}
      />
      <rect x={x - 2 * s} y={base - 8 * s} width={4 * s} height={8 * s} fill={PAPER} opacity={0.18} />
      <g className="art-spin" style={spin(cx, cy, speed)}>
        {[0, 90, 180, 270].map(blade)}
      </g>
      <circle cx={cx} cy={cy} r={1.8 * s} fill={color} />
    </g>
  );
}

type GableKind = "step" | "neck" | "bell" | "spout";

/** Narrow Dutch canal house with a gable top. (x, base) is the bottom left. */
function House({
  x,
  base,
  w,
  h,
  kind,
  color = INK,
  win = WHITE,
  floors,
}: {
  x: number;
  base: number;
  w: number;
  h: number;
  kind: GableKind;
  color?: string;
  win?: string;
  floors?: number;
}) {
  const y0 = base - h;
  const g = w * 0.42;
  let top = "";
  if (kind === "step") {
    const st = [0.14, 0.28, 0.4];
    top = `L${x} ${y0} L${x + w * st[0]} ${y0} L${x + w * st[0]} ${y0 - g * 0.33} L${x + w * st[1]} ${y0 - g * 0.33} L${x + w * st[1]} ${y0 - g * 0.66} L${x + w * st[2]} ${y0 - g * 0.66} L${x + w * st[2]} ${y0 - g} L${x + w * (1 - st[2])} ${y0 - g} L${x + w * (1 - st[2])} ${y0 - g * 0.66} L${x + w * (1 - st[1])} ${y0 - g * 0.66} L${x + w * (1 - st[1])} ${y0 - g * 0.33} L${x + w * (1 - st[0])} ${y0 - g * 0.33} L${x + w * (1 - st[0])} ${y0} L${x + w} ${y0}`;
  } else if (kind === "neck") {
    top = `L${x} ${y0} L${x + w * 0.22} ${y0} Q${x + w * 0.32} ${y0 - g * 0.15} ${x + w * 0.32} ${y0 - g * 0.5} L${x + w * 0.32} ${y0 - g} L${x + w * 0.68} ${y0 - g} L${x + w * 0.68} ${y0 - g * 0.5} Q${x + w * 0.68} ${y0 - g * 0.15} ${x + w * 0.78} ${y0} L${x + w} ${y0}`;
  } else if (kind === "bell") {
    top = `L${x} ${y0} Q${x + w * 0.22} ${y0 - g * 0.1} ${x + w * 0.28} ${y0 - g * 0.55} Q${x + w * 0.3} ${y0 - g * 0.9} ${x + w * 0.38} ${y0 - g} L${x + w * 0.62} ${y0 - g} Q${x + w * 0.7} ${y0 - g * 0.9} ${x + w * 0.72} ${y0 - g * 0.55} Q${x + w * 0.78} ${y0 - g * 0.1} ${x + w} ${y0}`;
  } else {
    top = `L${x} ${y0} L${x + w / 2} ${y0 - g * 1.15} L${x + w} ${y0}`;
  }
  const n = floors ?? Math.max(2, Math.round(h / (w * 0.55)));
  const cols = w > 34 ? 3 : 2;
  const pad = w * 0.16;
  const cw = (w - pad * 2) / cols;
  const fh = (h - w * 0.35) / n;
  const wins: ReactNode[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < cols; c++) {
      wins.push(
        <rect
          key={`${r}-${c}`}
          x={x + pad + c * cw + cw * 0.18}
          y={y0 + w * 0.12 + r * fh + fh * 0.18}
          width={cw * 0.64}
          height={fh * 0.6}
          fill={win}
        />,
      );
    }
  }
  return (
    <g>
      <path d={`M${x} ${base} ${top} L${x + w} ${base} Z`} fill={color} />
      {wins}
      {/* hoist beam */}
      <rect x={x + w / 2 - 0.8} y={y0 - g * 0.82} width={1.6} height={g * 0.3} fill={win} opacity={0.9} />
    </g>
  );
}

/** Steep-roofed farmhouse (Giethoorn / Zaan style). */
function Farm({
  x,
  base,
  w,
  color = INK,
  door = RED,
}: {
  x: number;
  base: number;
  w: number;
  color?: string;
  door?: string;
}) {
  const wall = w * 0.32;
  const roof = w * 0.62;
  return (
    <g>
      <rect x={x + w * 0.08} y={base - wall} width={w * 0.84} height={wall} fill={color} />
      <path
        d={`M${x - w * 0.04} ${base - wall + 2} L${x + w * 0.5} ${base - wall - roof} L${x + w * 1.04} ${base - wall + 2} Z`}
        fill={color}
      />
      <rect x={x + w * 0.42} y={base - wall * 0.75} width={w * 0.16} height={wall * 0.75} fill={door} />
      <rect x={x + w * 0.18} y={base - wall * 0.7} width={w * 0.13} height={wall * 0.3} fill={WHITE} />
      <rect x={x + w * 0.69} y={base - wall * 0.7} width={w * 0.13} height={wall * 0.3} fill={WHITE} />
      <rect x={x + w * 0.45} y={base - wall - roof * 0.45} width={w * 0.1} height={roof * 0.14} fill={WHITE} />
    </g>
  );
}

/** Red car, side view, facing right. Unscaled it is 120 wide and 46 tall. */
export function Car({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={60} cy={45} rx={58} ry={3} fill={INK} opacity={0.16} />
      <path
        d="M2 37 L2 25 Q2 19 9 18 L23 16 L37 4 Q40 1 45 1 L89 1 Q94 1 97 5 L108 17 Q117 18.5 118 25 L118 37 Z"
        fill={RED}
      />
      <path d="M28 16 L40 6 Q42 4 45 4 L63 4 L63 16 Z" fill={INK} />
      <path d="M67 4 L87 4 Q91 4 93 7 L101 16 L67 16 Z" fill={INK} />
      <rect x={112} y={22} width={6} height={3} rx={1} fill={WHITE} />
      <rect x={2} y={22} width={4} height={4} fill={INK} opacity={0.5} />
      <line x1={65} y1={18} x2={65} y2={35} stroke={INK} strokeOpacity={0.35} strokeWidth={0.8} />
      <circle cx={28} cy={37} r={9} fill={INK} />
      <circle cx={28} cy={37} r={3.8} fill={STONE} />
      <circle cx={93} cy={37} r={9} fill={INK} />
      <circle cx={93} cy={37} r={3.8} fill={STONE} />
    </g>
  );
}

/** Traditional fishing boat with a red sail. */
function Boat({ x, base, s = 1, sail = RED }: { x: number; base: number; s?: number; sail?: string }) {
  return (
    <g transform={`translate(${x} ${base}) scale(${s})`}>
      <g className="art-bob">
        <path d="M-22 -6 Q-20 4 -12 6 L14 6 Q22 4 24 -6 Z" fill={INK} />
        <line x1={0} y1={-6} x2={0} y2={-52} stroke={INK} strokeWidth={1.6} />
        <path d="M1 -50 L18 -14 L1 -10 Z" fill={sail} />
        <path d="M-1 -44 L-15 -12 L-1 -10 Z" fill={sail} opacity={0.85} />
      </g>
    </g>
  );
}

function Ripples({ y0, y1, w = 400, color = STONE, step = 9 }: { y0: number; y1: number; w?: number; color?: string; step?: number }) {
  const lines: ReactNode[] = [];
  let i = 0;
  for (let y = y0 + step / 2; y < y1; y += step, i++) {
    const off = (i * 53) % 90;
    for (let x = -off; x < w; x += 90) {
      lines.push(
        <line key={`${y}-${x}`} x1={x} x2={x + 26 + (i % 3) * 8} y1={y} y2={y} stroke={color} strokeWidth={1} strokeLinecap="round" />,
      );
    }
  }
  return <g className="art-drift">{lines}</g>;
}

/* ------------------------------------------------------------------ */
/* Scenes (all 400 x 300)                                              */
/* ------------------------------------------------------------------ */

function Zaanse() {
  return (
    <>
      <rect width={400} height={300} fill={PAPER} />
      <circle cx={292} cy={92} r={46} fill={RED} />
      <rect y={192} width={400} height={10} fill={STONE} />
      <Mill x={48} base={194} s={0.55} color={ASH} speed={22} phase={20} />
      <Mill x={92} base={194} s={0.48} color={ASH} speed={18} phase={50} />
      <Farm x={118} base={200} w={44} />
      <Mill x={214} base={202} s={1.55} speed={16} />
      <Mill x={330} base={202} s={1.05} speed={12} phase={30} />
      <rect y={200} width={400} height={6} fill={INK} />
      <rect y={206} width={400} height={94} fill={MIST} />
      <g opacity={0.12} transform="translate(0 412) scale(1 -1)">
        <Mill x={214} base={206} s={1.55} speed={16} />
        <Mill x={330} base={206} s={1.05} speed={12} phase={30} />
      </g>
      <Ripples y0={210} y1={300} />
    </>
  );
}

function Volendam() {
  const houses: [number, number, number, GableKind][] = [
    [-6, 30, 30, "spout"],
    [24, 26, 24, "step"],
    [50, 30, 32, "spout"],
    [80, 24, 26, "bell"],
    [104, 30, 30, "spout"],
    [134, 26, 22, "step"],
    [160, 28, 30, "spout"],
  ];
  return (
    <>
      <rect width={400} height={300} fill={PAPER} />
      <circle cx={318} cy={118} r={36} fill={RED} />
      <rect y={168} width={400} height={6} fill={STONE} />
      {houses.map(([x, w, h, k]) => (
        <House key={x} x={x} base={176} w={w} h={h} kind={k} floors={1} />
      ))}
      <rect x={-2} y={174} width={200} height={8} fill={INK} />
      <rect y={182} width={400} height={118} fill={MIST} />
      <Ripples y0={186} y1={300} />
      <Boat x={250} base={214} s={1.1} />
      <Boat x={318} base={238} s={1.45} />
      <Boat x={110} base={262} s={0.9} sail={INK} />
    </>
  );
}

function Keukenhof() {
  const vx = 200;
  const vy = 150;
  const n = 13;
  const colors = [RED, LIGHT, INK, MIST, RED, LIGHT, RED, MIST, INK, LIGHT, RED, MIST, RED];
  const stripes = Array.from({ length: n }, (_, i) => {
    const w = 900 / n;
    const a = -250 + i * w;
    return (
      <path key={i} d={`M${vx} ${vy} L${a} 300 L${a + w} 300 Z`} fill={colors[i % colors.length]} />
    );
  });
  return (
    <>
      <rect width={400} height={300} fill={PAPER} />
      <circle cx={318} cy={78} r={30} fill={RED} />
      {stripes}
      <rect y={142} width={400} height={9} fill={INK} />
      <Mill x={86} base={144} s={0.62} speed={14} />
      <Farm x={290} base={144} w={26} door={WHITE} />
      {[30, 46, 140, 156, 250, 360].map((x, i) => (
        <circle key={x} cx={x} cy={137} r={6 + (i % 2) * 2} fill={INK} />
      ))}
    </>
  );
}

function Giethoorn() {
  return (
    <>
      <rect width={400} height={300} fill={PAPER} />
      <circle cx={92} cy={70} r={24} fill={RED} />
      <rect y={150} width={400} height={150} fill={LIGHT} />
      <path d="M182 150 L218 150 L330 300 L70 300 Z" fill={MIST} />
      <Ripples y0={160} y1={300} color={STONE} step={11} />
      <path d="M170 150 L182 150 L70 300 L40 300 Z" fill={STONE} />
      <path d="M218 150 L230 150 L360 300 L330 300 Z" fill={STONE} />
      <Farm x={18} base={214} w={92} />
      <Farm x={128} base={156} w={34} />
      <Farm x={262} base={230} w={104} door={INK} />
      <Farm x={236} base={160} w={30} />
      <path d="M168 176 Q200 158 232 176" fill="none" stroke={INK} strokeWidth={3} />
      <line x1={164} y1={178} x2={236} y2={178} stroke={INK} strokeWidth={2} />
      <g className="art-glide">
        <path d="M176 268 L232 268 Q228 276 222 278 L184 278 Q178 276 176 268 Z" fill={INK} />
        <line x1={222} y1={268} x2={240} y2={226} stroke={INK} strokeWidth={1.6} />
        <circle cx={214} cy={252} r={4} fill={INK} />
        <path d="M209 268 L210 258 Q214 255 218 258 L219 268 Z" fill={RED} />
      </g>
    </>
  );
}

function Delft() {
  return (
    <>
      <rect width={400} height={300} fill={PAPER} />
      <circle cx={262} cy={108} r={52} fill={RED} />
      {/* Nieuwe Kerk tower */}
      <path
        d="M196 196 L196 120 L204 120 L204 96 L210 96 L210 70 L214 70 L214 44 L216 20 L218 44 L218 70 L222 70 L222 96 L228 96 L228 120 L236 120 L236 196 Z"
        fill={INK}
      />
      <rect x={207} y={136} width={18} height={14} fill={PAPER} opacity={0.25} />
      <House x={20} base={200} w={34} h={44} kind="step" />
      <House x={56} base={200} w={30} h={52} kind="bell" />
      <House x={88} base={200} w={36} h={40} kind="neck" color={RED} />
      <House x={126} base={200} w={30} h={50} kind="spout" />
      <House x={158} base={200} w={34} h={36} kind="step" />
      <House x={244} base={200} w={32} h={42} kind="neck" />
      <House x={278} base={200} w={36} h={54} kind="step" />
      <House x={316} base={200} w={30} h={40} kind="bell" />
      <House x={348} base={200} w={40} h={48} kind="spout" />
      <rect y={200} width={400} height={8} fill={INK} />
      <rect y={208} width={400} height={92} fill={MIST} />
      <g opacity={0.1} transform="translate(0 416) scale(1 -1)">
        <path d="M196 208 L196 120 L236 120 L236 208 Z" fill={INK} />
      </g>
      {[222, 236, 250, 264].map((y, i) => (
        <rect key={y} x={232 - i * 4} y={y} width={60 + i * 8} height={2.5} fill={RED} opacity={0.8 - i * 0.15} />
      ))}
      <Ripples y0={212} y1={300} />
    </>
  );
}

function Kinderdijk() {
  const mills = [
    { x: 92, b: 214, s: 1.5 },
    { x: 140, b: 186, s: 0.95 },
    { x: 166, b: 172, s: 0.62 },

    { x: 318, b: 220, s: 1.6 },
    { x: 262, b: 188, s: 0.98 },
    { x: 236, b: 174, s: 0.64 },
  ];
  return (
    <>
      <rect width={400} height={300} fill={PAPER} />
      <circle cx={200} cy={92} r={34} fill={RED} />
      <rect y={158} width={400} height={142} fill={MIST} />
      <path d="M186 160 L214 160 L330 300 L70 300 Z" fill={LIGHT} />
      {[176, 196, 220, 250, 284].map((y, i) => (
        <rect key={y} x={200 - (20 + i * 16)} y={y} width={(20 + i * 16) * 2} height={3 + i} fill={RED} opacity={0.75 - i * 0.12} />
      ))}
      <path d="M0 160 L186 160 L70 300 L0 300 Z" fill={STONE} />
      <path d="M214 160 L400 160 L400 300 L330 300 Z" fill={STONE} />
      {mills.map((m, i) => (
        <Mill key={i} x={m.x} base={m.b} s={m.s} speed={10 + (i % 4) * 3} phase={i * 17} />
      ))}
    </>
  );
}

function Amsterdam() {
  const row: [number, number, number, GableKind, string?][] = [
    [-8, 44, 92, "step"],
    [36, 38, 108, "bell"],
    [74, 42, 86, "neck"],
    [116, 36, 112, "spout"],
    [152, 46, 96, "step", RED],
    [198, 38, 118, "neck"],
    [236, 42, 90, "bell"],
    [278, 36, 104, "step"],
    [314, 44, 94, "neck"],
    [358, 48, 110, "spout"],
  ];
  return (
    <>
      <rect width={400} height={300} fill={PAPER} />
      <circle cx={84} cy={64} r={30} fill={RED} />
      {row.map(([x, w, h, k, c]) => (
        <House key={x} x={x} base={200} w={w} h={h} kind={k} color={c ?? INK} />
      ))}
      <rect y={200} width={400} height={8} fill={INK} />
      {[22, 120, 230, 336].map((x) => (
        <g key={x}>
          <circle cx={x} cy={186} r={14} fill={INK} />
          <rect x={x - 1} y={190} width={2} height={12} fill={INK} />
        </g>
      ))}
      <rect y={208} width={400} height={92} fill={MIST} />
      <Ripples y0={212} y1={300} />
      {/* bridge */}
      <path d="M120 300 L120 240 Q200 196 280 240 L280 300 L262 300 L262 248 Q200 214 138 248 L138 300 Z" fill={INK} />
      <rect x={112} y={232} width={176} height={6} fill={INK} />
      {[130, 165, 200, 235, 270].map((x) => (
        <circle key={x} cx={x} cy={226} r={2} fill={RED} />
      ))}
    </>
  );
}

function Cruise() {
  return (
    <>
      <rect width={400} height={300} fill={PAPER} />
      <circle cx={318} cy={84} r={34} fill={RED} />
      <path d="M0 184 L30 184 L30 170 L44 160 L58 170 L58 184 L96 184 L96 174 L110 174 L110 184 L400 184 L400 196 L0 196 Z" fill={STONE} />
      <rect y={196} width={400} height={104} fill={MIST} />
      <Ripples y0={240} y1={300} />
      <g className="art-bob" style={{ animationDuration: "7s" }}>
        <path d="M40 206 L360 206 L340 244 L64 244 Z" fill={INK} />
        <rect x={92} y={178} width={238} height={28} fill={WHITE} stroke={INK} strokeWidth={1.4} />
        <rect x={120} y={156} width={186} height={22} fill={WHITE} stroke={INK} strokeWidth={1.4} />
        <rect x={156} y={140} width={120} height={16} fill={WHITE} stroke={INK} strokeWidth={1.4} />
        {Array.from({ length: 19 }, (_, i) => (
          <rect key={i} x={98 + i * 12} y={188} width={7} height={5} fill={INK} />
        ))}
        {Array.from({ length: 14 }, (_, i) => (
          <rect key={i} x={128 + i * 12.5} y={164} width={7} height={5} fill={INK} />
        ))}
        <path d="M244 140 L248 112 L272 112 L270 140 Z" fill={RED} />
        <rect x={248} y={112} width={24} height={4} fill={INK} />
        {Array.from({ length: 22 }, (_, i) => (
          <circle key={i} cx={78 + i * 12.5} cy={222} r={1.6} fill={WHITE} />
        ))}
      </g>
    </>
  );
}

function Transfer() {
  return (
    <>
      <rect width={400} height={300} fill={PAPER} />
      <circle cx={88} cy={84} r={28} fill={RED} />
      <g className="art-fly">
        <path
          d="M250 92 L318 76 Q330 74 334 79 Q333 84 322 88 L292 96 L276 118 L266 120 L274 98 L248 104 L240 114 L234 114 L238 100 L232 92 L238 90 Z"
          fill={INK}
        />
      </g>
      <rect y={196} width={400} height={104} fill={LIGHT} />
      <rect y={192} width={400} height={6} fill={STONE} />
      <rect y={222} width={400} height={48} fill={INK} />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={i * 50 + 6} y={245} width={26} height={2.5} fill={WHITE} />
      ))}
      <rect x={0} y={180} width={400} height={12} fill={MIST} />
      <g className="art-drive-short">
        <Car x={150} y={180} s={0.78} />
      </g>
      {[30, 120, 210, 300, 380].map((x) => (
        <rect key={x} x={x} y={168} width={2} height={26} fill={ASH} />
      ))}
    </>
  );
}

/** Wide panorama for the homepage hero: city on the left, polder on the right. */
function HeroScene() {
  const row: [number, number, number, GableKind, string?][] = [
    [-10, 58, 150, "step"],
    [48, 50, 178, "bell"],
    [98, 56, 140, "neck"],
    [154, 48, 186, "spout"],
    [202, 60, 156, "step", RED],
    [262, 50, 170, "neck"],
    [312, 56, 132, "bell"],
  ];
  return (
    <>
      <rect y={-260} width={1200} height={1100} fill={PAPER} />
      <circle cx={860} cy={250} r={120} fill={RED} />
      {/* far polder */}
      <rect x={0} y={468} width={1200} height={16} fill={STONE} />
      <Mill x={600} base={470} s={0.9} color={ASH} speed={20} />
      <Mill x={680} base={470} s={0.75} color={ASH} speed={16} phase={40} />
      <Farm x={720} base={474} w={50} color={ASH} door={PAPER} />
      {/* city */}
      {row.map(([x, w, h, k, c]) => (
        <House key={x} x={x} base={500} w={w} h={h} kind={k} color={c ?? INK} />
      ))}
      <Mill x={960} base={496} s={2.6} speed={15} />
      <Mill x={1110} base={496} s={1.7} speed={11} phase={25} />
      {/* dike with road */}
      <rect x={0} y={496} width={1200} height={30} fill={INK} />
      <rect x={0} y={509} width={1200} height={2} fill={PAPER} opacity={0.35} />
      <g className="art-drive">
        <Car x={0} y={452} s={0.92} />
      </g>
      {/* water */}
      <rect x={0} y={526} width={1200} height={320} fill={MIST} />
      <g opacity={0.1} transform="translate(0 1052) scale(1 -1)">
        {row.map(([x, w, h, k]) => (
          <House key={x} x={x} base={526} w={w} h={h} kind={k} />
        ))}
        <Mill x={960} base={526} s={2.6} speed={15} />
      </g>
      {[560, 600, 648, 704].map((y, i) => (
        <rect key={y} x={860 - (70 + i * 30)} y={y} width={(70 + i * 30) * 2} height={5 + i * 2} fill={RED} opacity={0.6 - i * 0.12} />
      ))}
      <Ripples y0={540} y1={840} w={1200} step={14} />
      <Boat x={640} base={660} s={1.6} />
      <Boat x={1080} base={760} s={1.1} sail={INK} />
    </>
  );
}

const SCENES: Record<ArtScene, () => ReactNode> = {
  amsterdam: Amsterdam,
  zaanse: Zaanse,
  volendam: Volendam,
  keukenhof: Keukenhof,
  giethoorn: Giethoorn,
  delft: Delft,
  kinderdijk: Kinderdijk,
  cruise: Cruise,
  transfer: Transfer,
  hero: HeroScene,
};

export function Artwork({
  scene,
  label,
  className = "",
  tone = "light",
}: {
  scene: ArtScene;
  label?: string;
  className?: string;
  /** "dark" draws the scene at night, for headers with white text on top. */
  tone?: "light" | "dark";
}) {
  const Scene = SCENES[scene];
  const vb = scene === "hero" ? "0 -150 1200 1000" : "0 0 400 300";
  return (
    <svg
      viewBox={vb}
      preserveAspectRatio="xMidYMid slice"
      className={`art ${tone === "dark" ? "art-dark" : ""} block ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <Scene />
    </svg>
  );
}
