import { useEffect, useRef } from "react";
import type { Copy } from "./copy";
import type { DayModel, Diversions } from "./model";

type P = [number, number];

/* ---------- Geometry (authored horizontally, 1000 × 400) ---------- */

const ST: P[] = [
  [80, 200],
  [280, 200],
  [480, 200],
  [680, 200],
  [880, 200],
];
const PAY = 3;
const SUB = 4;
const FEEDER: P[] = [
  [40, 70],
  [150, 70],
  [280, 200],
];
const BAJAS: P[] = [
  [880, 200],
  [925, 245],
  [925, 330],
];
const PAUSA: P[] = [
  [880, 200],
  [920, 160],
  [920, 120],
  [840, 120],
  [800, 160],
  [840, 200],
  [880, 200],
];
const dropStub = (s: number): P[] => {
  const [x, y] = ST[s];
  return [
    [x, y],
    [x + 28, y + 28],
    [x + 28, y + (s === PAY ? 150 : 90)],
  ];
};

const VB = { h: { x: 0, y: 30, w: 1000, h: 340 }, v: { x: 0, y: 0, w: 400, h: 1000 } };
/** Vertical layout = transpose + mirror, so feeder/sidings stay clear of labels. */
const tf = (p: P, vertical: boolean): P => (vertical ? [400 - p[1], p[0]] : p);
const pts = (arr: P[], v: boolean) => arr.map((p) => tf(p, v).join(",")).join(" ");

/* ---------- Polyline sampling ---------- */

type Path = { pts: P[]; cum: number[]; len: number };
function mkPath(p: P[]): Path {
  const cum = [0];
  for (let i = 1; i < p.length; i++)
    cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return { pts: p, cum, len: cum[cum.length - 1] };
}
function at(path: Path, d: number): P {
  const t = Math.max(0, Math.min(d, path.len));
  let i = 1;
  while (i < path.cum.length - 1 && path.cum[i] < t) i++;
  const a = path.pts[i - 1];
  const b = path.pts[i];
  const seg = path.cum[i] - path.cum[i - 1] || 1;
  const k = (t - path.cum[i - 1]) / seg;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

const SEGS = ST.slice(0, -1).map((p, i) => mkPath([p, ST[i + 1]]));
const DROPS = ST.map((_, i) => mkPath(dropStub(i)));
const P_FEEDER = mkPath(FEEDER);
const P_BAJAS = mkPath(BAJAS);
const P_PAUSA = mkPath(PAUSA);

/* ---------- Particles ---------- */

type Kind = "main" | "feeder" | "drop" | "churn" | "pause";
type Particle = {
  kind: Kind;
  path: Path;
  d: number;
  speed: number;
  stage: number; // main: segment index; drop: station index
  amber: boolean;
};
type Flash = { x: number; y: number; t: number; color: string };

const C = {
  porcelain: "244,241,234",
  amber: "242,201,76",
  scarlet: "232,93,76",
  green: "125,219,138",
};

type Props = {
  model: DayModel;
  div: Diversions;
  copy: Copy;
  vertical: boolean;
  reduced: boolean;
  locale: string;
  evidenceOpen: boolean;
  onPayClick: () => void;
};

export function LineMap({
  model,
  div,
  copy,
  vertical,
  reduced,
  locale,
  evidenceOpen,
  onPayClick,
}: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ model, div, vertical, reduced });
  live.current = { model, div, vertical, reduced };

  useEffect(() => {
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const parts: Particle[] = [];
    const flashes: Flash[] = [];
    const acc = { web: 0, churn: 0, feeder: 0 };
    let raf = 0;
    let last = performance.now();

    const resize = () => {
      const r = wrap.current!.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap.current!);

    const visRate = (s: number, m: DayModel) =>
      // Visual funnel is softened so later stations stay readable; Pay keeps its true rate.
      s === PAY ? m.rates[PAY] : [0.3, 0.38, 0.75][s];

    const enterStation = (s: number, amber: boolean, m: DayModel, speed: number) => {
      if (s === SUB) {
        const [x, y] = ST[SUB];
        flashes.push({ x, y, t: 0, color: amber ? C.amber : C.porcelain });
        return;
      }
      if (Math.random() < visRate(s, m)) {
        parts.push({ kind: "main", path: SEGS[s], d: 0, speed, stage: s, amber });
      } else {
        parts.push({ kind: "drop", path: DROPS[s], d: 0, speed: speed * 0.5, stage: s, amber });
      }
    };

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const { model: m, div: dv, vertical: v, reduced: rd } = live.current;
      const rate = rd ? 0.3 : 1;
      const speed = rd ? 80 : 130;

      acc.web += dt * 24 * rate * (m.counts[0] / 1600);
      while (acc.web >= 1) {
        acc.web -= 1;
        enterStation(0, false, m, speed * (0.85 + Math.random() * 0.3));
      }
      acc.churn += dt * 0.7 * rate;
      while (acc.churn >= 1) {
        acc.churn -= 1;
        const pause = dv.pause && Math.random() < 0.4;
        parts.push({
          kind: pause ? "pause" : "churn",
          path: pause ? P_PAUSA : P_BAJAS,
          d: 0,
          speed: speed * 0.55,
          stage: 0,
          amber: false,
        });
      }
      if (dv.guji) {
        acc.feeder += dt * 2.2 * rate;
        while (acc.feeder >= 1) {
          acc.feeder -= 1;
          parts.push({ kind: "feeder", path: P_FEEDER, d: 0, speed, stage: 0, amber: true });
        }
      }

      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        let sp = p.speed;
        // The jam: on delayed days, people bunch up before Pay.
        if (p.kind === "main" && p.stage === PAY - 1 && m.delayed && p.d / p.path.len > 0.5) sp *= 0.32;
        p.d += sp * dt;
        if (p.d < p.path.len) continue;
        parts.splice(i, 1);
        if (p.kind === "main") enterStation(p.stage + 1, p.amber, m, p.speed);
        else if (p.kind === "feeder") enterStation(1, true, m, p.speed);
        else if (p.kind === "pause") {
          const [x, y] = ST[SUB];
          flashes.push({ x, y, t: 0, color: C.green });
        }
      }
      if (parts.length > 1200) parts.splice(0, parts.length - 1200);

      /* draw */
      const vb = v ? VB.v : VB.h;
      const scale = cv.width / vb.w;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(scale, 0, 0, scale, -vb.x * scale, -vb.y * scale);
      ctx.lineCap = "round";

      for (const p of parts) {
        const head = tf(at(p.path, p.d), v);
        const tail = tf(at(p.path, p.d - 11), v);
        let rgb = p.amber ? C.amber : C.porcelain;
        let alpha = 0.95;
        let w = 2.8;
        if (p.kind === "drop") {
          const k = p.d / p.path.len;
          const hot = p.stage === PAY && m.delayed;
          rgb = hot ? C.scarlet : C.porcelain;
          alpha = (hot ? 1 : 0.28) * (1 - k);
          w = hot ? 3.2 : 2.2;
        } else if (p.kind === "churn") {
          rgb = C.scarlet;
          alpha = 0.9 * (1 - p.d / p.path.len) + 0.1;
        } else if (p.kind === "pause") {
          rgb = C.green;
        }
        ctx.strokeStyle = `rgba(${rgb},${alpha})`;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(tail[0], tail[1]);
        ctx.lineTo(head[0], head[1]);
        ctx.stroke();
      }

      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.t += dt;
        if (f.t > 0.6) {
          flashes.splice(i, 1);
          continue;
        }
        const [x, y] = tf([f.x, f.y], v);
        ctx.strokeStyle = `rgba(${f.color},${0.7 * (1 - f.t / 0.6)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 12 + f.t * 30, 0, Math.PI * 2);
        ctx.stroke();
      }

      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  const v = vertical;
  const vb = v ? VB.v : VB.h;
  const nf = new Intl.NumberFormat(locale);
  const pct = (n: number) => `${Math.round(n * 100)} %`.replace(" %", locale.startsWith("es") ? " %" : "%");

  /** Label anchor per station: horizontal → above; Sub → below-left. Vertical → left. */
  const label = (s: number) => {
    const [sx, sy] = ST[s];
    if (v) return { x: 182, y: sx - 24, anchor: "end" as const };
    if (s === SUB) return { x: sx + 12, y: sy + 38, anchor: "end" as const };
    return { x: sx - 10, y: sy - 64, anchor: "start" as const };
  };

  return (
    <div
      ref={wrap}
      className="map"
      style={{ aspectRatio: `${vb.w} / ${vb.h}` }}
    >
      {/* tracks */}
      <svg className="map-layer" viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} aria-hidden="true">
        {ST.map((_, i) => (
          <polyline key={`d${i}`} points={pts(dropStub(i), v)} className="track-drop" />
        ))}
        <polyline points={pts(FEEDER, v)} className={`track-feeder ${div.guji ? "on" : ""}`} />
        <polyline points={pts(PAUSA.slice(0, 6), v)} className={`track-pause ${div.pause ? "on" : ""}`} />
        <polyline points={pts(BAJAS, v)} className="track-churn" />
        <polyline points={pts(ST, v)} className="track-main" />
        <polyline
          points={pts([ST[PAY - 1], ST[PAY]], v)}
          className={`track-main-delay ${model.delayed ? "on" : ""}`}
        />
      </svg>

      <canvas ref={canvas} className="map-layer" aria-hidden="true" />

      {/* stations + labels */}
      <svg className="map-layer" viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} role="img" aria-label={copy.line}>
        {ST.map((p, s) => {
          const [x, y] = tf(p, v);
          const isPay = s === PAY;
          const state = isPay ? (model.delayed ? "delay" : div.applepay && model.leak ? "fixed" : "") : "";
          const l = label(s);
          const next = s < SUB ? model.rates[s] : null;
          const body = (
            <>
              {isPay && model.delayed && <circle cx={x} cy={y} r={16} className="pulse" />}
              <circle cx={x} cy={y} r={11} className={`station ${state}`} />
              <text x={l.x} y={l.y} textAnchor={l.anchor} className="st-name">
                {copy.stations[s]}
              </text>
              <text x={l.x} y={l.y + 19} textAnchor={l.anchor} className="st-count">
                {nf.format(model.counts[s])}
                {copy.perDay}
              </text>
              {next !== null && (
                <text
                  x={l.x}
                  y={l.y + 36}
                  textAnchor={l.anchor}
                  className={`st-rate ${isPay && model.delayed ? "bad" : ""}`}
                >
                  → {pct(next)} {copy.pass}
                </text>
              )}
              {isPay && state && (
                <g className={`tag ${state}`}>
                  <rect
                    x={l.anchor === "end" ? l.x - 74 : l.x}
                    y={l.y - 36}
                    width={74}
                    height={20}
                    rx={2}
                  />
                  <text x={(l.anchor === "end" ? l.x - 74 : l.x) + 37} y={l.y - 22} textAnchor="middle">
                    {state === "delay" ? copy.delayTag : copy.fixedTag}
                  </text>
                </g>
              )}
            </>
          );
          if (!isPay || !model.leak) return <g key={s}>{body}</g>;
          return (
            <g
              key={s}
              role="button"
              tabIndex={0}
              aria-expanded={evidenceOpen}
              aria-label={`${copy.stations[s]} · ${evidenceOpen ? copy.evidenceHide : copy.evidenceBtn}`}
              className="station-btn"
              onClick={onPayClick}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onPayClick();
                }
              }}
            >
              <circle cx={x} cy={y} r={28} fill="transparent" />
              {body}
            </g>
          );
        })}

        {/* siding labels */}
        {(() => {
          const f = tf([40, 52], v);
          const pz = tf([880, 104], v);
          return (
            <>
              <text
                x={v ? 392 : f[0]}
                y={v ? 26 : f[1]}
                textAnchor={v ? "end" : "start"}
                className={`siding-label amber ${div.guji ? "on" : ""}`}
              >
                {copy.feeder}
              </text>
              <text
                x={v ? pz[0] + 10 : pz[0]}
                y={v ? pz[1] + 4 : pz[1]}
                textAnchor={v ? "start" : "middle"}
                className={`siding-label green ${div.pause ? "on" : ""}`}
              >
                {copy.pauseSiding}
              </text>
              <text
                x={v ? 24 : 992}
                y={v ? 962 : 354}
                textAnchor={v ? "start" : "end"}
                className="siding-label scarlet on"
              >
                {copy.churnSiding} · {model.churn - model.paused}
                {copy.perDay}
              </text>
            </>
          );
        })()}
      </svg>
    </div>
  );
}
