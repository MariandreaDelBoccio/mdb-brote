import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { COPY, type Lang } from "./copy";
import { LineMap } from "./LineMap";
import {
  EVIDENCE,
  MONTH_DAYS,
  TODAY,
  dayModel,
  dayStatus,
  mrr,
  type DivId,
  type Diversions,
} from "./model";

function useMedia(q: string): boolean {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return m;
}

/** Eases a displayed number toward its target. */
function useTween(target: number, ms = 600): number {
  const [val, setVal] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      const v = a + (target - a) * e;
      from.current = v;
      setVal(v);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return val;
}

/** A number inside the sentence that you drag (or arrow-key) to change. */
function ScrubNumber({
  value,
  min,
  max,
  onChange,
  label,
  children,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
  label: string;
  children: ReactNode;
}) {
  const drag = useRef<{ x: number; v: number } | null>(null);
  const clamp = (n: number) => Math.max(min, Math.min(max, n));
  return (
    <span
      className="scrub"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      title={label}
      onPointerDown={(e) => {
        (e.target as Element).setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, v: value };
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        onChange(clamp(drag.current.v + Math.round((e.clientX - drag.current.x) / 14)));
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(e) => {
        const map: Record<string, number> = {
          ArrowRight: value + 1,
          ArrowUp: value + 1,
          ArrowLeft: value - 1,
          ArrowDown: value - 1,
          Home: min,
          End: max,
        };
        if (e.key in map) {
          e.preventDefault();
          onChange(clamp(map[e.key]));
        }
      }}
    >
      {children}
    </span>
  );
}

const ORDER: DivId[] = ["applepay", "pause", "guji"];

export function Linea() {
  const [lang, setLang] = useState<Lang>(() =>
    navigator.language?.startsWith("es") ? "es" : "en",
  );
  const [day, setDay] = useState(TODAY);
  const [div, setDiv] = useState<Diversions>({ applepay: false, pause: false, guji: false });
  const [evidence, setEvidence] = useState(false);
  const vertical = useMedia("(max-width: 720px)");
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const c = COPY[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const model = useMemo(() => dayModel(day, div), [day, div]);
  const nf = new Intl.NumberFormat(c.locale, { maximumFractionDigits: 0 });
  const eur = (n: number) =>
    new Intl.NumberFormat(c.locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
  const pct = (n: number, digits = 1) =>
    new Intl.NumberFormat(c.locale, { style: "percent", maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n / 100);

  const lost = useTween(model.lostPerDay);
  const recovered = useTween(model.recovered);
  const anyDiv = div.applepay || div.pause || div.guji;
  const ranked = [...ORDER].sort((a, b) => model.gains[b] - model.gains[a]);

  const dayToken = (
    <ScrubNumber value={day} min={1} max={TODAY} onChange={setDay} label={`${c.day} · ${c.dragHint}`}>
      {c.day} {day}
    </ScrubNumber>
  );

  let kicker: string;
  let bulletin: ReactNode;
  if (model.delayed) {
    const s = c.delay(eur(lost));
    kicker = c.kickerDelay;
    bulletin = (
      <>
        {dayToken}
        {s.a}
        <em className="bad">{s.b}</em>
        {s.c}
        <em className="bad">{s.d}</em>
        {s.e}
      </>
    );
  } else if (model.leak) {
    const s = c.fixed(eur(recovered));
    kicker = c.kickerFixed;
    bulletin = (
      <>
        {dayToken}
        {s.a}
        <em className="good">{s.b}</em>
        {s.c}
      </>
    );
  } else {
    const s = c.ok(pct(model.conversion));
    kicker = c.kickerOk;
    bulletin = (
      <>
        {dayToken}
        {s.a}
        <em className="good">{s.b}</em>
        {s.c}
      </>
    );
  }

  const status = model.delayed ? "delay" : model.leak ? "fixed" : "ok";

  return (
    <div className="shell">
      <header className="top">
        <div className="brand">
          <span className="bullet" aria-hidden="true">
            B
          </span>
          <div>
            <strong>BROTE</strong>
            <span>{c.line}</span>
          </div>
        </div>
        <div className="top-right">
          <span className="live">
            <i aria-hidden="true" /> {c.live} · {c.demo}
          </span>
          <div className="lang" role="group" aria-label="Language">
            {(["es", "en"] as Lang[]).map((l) => (
              <button key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>

      <section className="bulletin" aria-live="polite">
        <p className={`kicker ${status}`}>
          <span className="kicker-dot" aria-hidden="true" />
          {kicker}
        </p>
        <h1>{bulletin}</h1>
        <div className="bulletin-actions">
          <span className="drag-hint" aria-hidden="true">
            ↔ {c.dragHint}
          </span>
          {model.leak && (
            <button className="link" aria-expanded={evidence} onClick={() => setEvidence((e) => !e)}>
              {evidence ? c.evidenceHide : c.evidenceBtn}
            </button>
          )}
        </div>
        {evidence && model.leak && (
          <div className="evidence">
            <p className="evidence-title">{c.evidenceTitle}</p>
            {(["ios", "android", "desktop"] as const).map((k) => (
              <div key={k} className={`ev-row ${k === "ios" ? "bad" : ""}`}>
                <span>{c.evidence[k]}</span>
                <span className="ev-bar">
                  <i style={{ width: `${(EVIDENCE[k] / 4.5) * 100}%` }} />
                </span>
                <span className="mono">{pct(EVIDENCE[k])}</span>
              </div>
            ))}
            <p className="evidence-note">{c.evidenceNote(EVIDENCE.applePayFail)}</p>
          </div>
        )}
      </section>

      <main className="desk">
        <section className="board">
          <LineMap
            model={model}
            div={div}
            copy={c}
            vertical={vertical}
            reduced={reduced}
            locale={c.locale}
            evidenceOpen={evidence}
            onPayClick={() => setEvidence((e) => !e)}
          />
          <p className="legend">{c.legend}</p>
          <p className="sr-only" aria-live="polite">
            {c.srSummary(day, pct(model.conversion), model.delayed)}
          </p>
        </section>

        <aside className="diversions" aria-labelledby="div-title">
          <h2 id="div-title">{c.diversions}</h2>
          <p className="sub">{c.diversionsSub}</p>
          <ol>
            {ranked.map((id) => {
              const [title, desc] = c.actions[id];
              const gain = model.gains[id];
              const on = div[id];
              return (
                <li key={id} className={`${on ? "on" : ""} ${gain < 1 ? "idle" : ""} d-${id}`}>
                  <div className="d-head">
                    <span className="d-gain mono">
                      {gain < 1 ? c.noEffect : `+${eur(gain)}${c.perMonth}`}
                    </span>
                    <button
                      aria-pressed={on}
                      onClick={() => setDiv((d) => ({ ...d, [id]: !d[id] }))}
                    >
                      {on ? `✓ ${c.active}` : c.activate}
                    </button>
                  </div>
                  <h3>{title}</h3>
                  <p>{desc}</p>
                </li>
              );
            })}
          </ol>
          <div className={`recovered ${anyDiv ? "on" : ""}`}>
            <span>{c.recovered}</span>
            <strong className="mono">
              +{eur(recovered)}
              <small>{c.perMonth}</small>
            </strong>
          </div>
        </aside>
      </main>

      <section className="timetable" aria-labelledby="tt-title">
        <div className="tt-head">
          <h2 id="tt-title">{c.timetable}</h2>
          <span>{c.timetableHint}</span>
        </div>
        <div className="tt-grid">
          {Array.from({ length: MONTH_DAYS }, (_, i) => {
            const d = i + 1;
            const st = dayStatus(d);
            return (
              <button
                key={d}
                disabled={st === "future"}
                aria-pressed={d === day}
                aria-label={`${c.day} ${d} · ${c.status[st]}`}
                className={`tt-cell ${st}`}
                onClick={() => setDay(d)}
              >
                <span className="mono">{String(d).padStart(2, "0")}</span>
                {d === TODAY && <small>{c.today}</small>}
              </button>
            );
          })}
        </div>
        <dl className="figures">
          <div>
            <dt>{c.figures.visits}</dt>
            <dd className="mono">{nf.format(model.counts[0])}</dd>
          </div>
          <div>
            <dt>{c.figures.subs}</dt>
            <dd className="mono">{nf.format(model.counts[4])}</dd>
          </div>
          <div>
            <dt>{c.figures.churn}</dt>
            <dd className="mono">{nf.format(model.churn - model.paused)}</dd>
          </div>
          <div>
            <dt>{c.figures.conversion}</dt>
            <dd className={`mono ${model.delayed ? "bad" : ""}`}>{pct(model.conversion)}</dd>
          </div>
          <div>
            <dt>{c.figures.mrr}</dt>
            <dd className="mono">{eur(mrr(day))}</dd>
          </div>
          {anyDiv && <p className="fig-note">{c.withDiversions}</p>}
        </dl>
      </section>

      <footer className="foot">
        <span>{c.footer}</span>
      </footer>
    </div>
  );
}
