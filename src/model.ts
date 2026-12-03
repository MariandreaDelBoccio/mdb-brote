/**
 * One synthetic model drives every number on the page, so the bulletin,
 * the line, the diversions and the figures always reconcile.
 */

export type Diversions = { applepay: boolean; pause: boolean; guji: boolean };
export type DivId = keyof Diversions;

export const ARPU = 24; // € per subscriber per month
export const TODAY = 22; // the month is "live" on day 22
export const MONTH_DAYS = 30;
export const LEAK_FROM = 17;

/** Healthy pass rates: Web→Cata, Cata→Plan, Plan→Pago, Pago→Suscripción. */
export const BASE_RATES = [0.22, 0.3, 0.6, 0.8] as const;
export const LEAK_PAY_RATE = 0.55;
export const PAUSE_SAVE = 0.4; // share of cancellations the pause siding keeps
export const GUJI_SHARE = 0.02; // extra taste-test entrants, as share of visits

export const isLeak = (day: number) => day >= LEAK_FROM && day <= TODAY;

export function visits(day: number): number {
  return Math.round(1500 + day * 6 + Math.sin(day / 2.3) * 60);
}

export function cancellations(day: number): number {
  return Math.round(14 + Math.sin(day / 1.7) * 3);
}

export function rates(day: number, fixed: boolean): number[] {
  const r: number[] = [...BASE_RATES];
  r[0] = +(r[0] + Math.sin(day / 3) * 0.008).toFixed(4);
  if (isLeak(day) && !fixed) r[3] = LEAK_PAY_RATE;
  return r;
}

export type DayModel = {
  day: number;
  leak: boolean;
  delayed: boolean; // leak and not fixed
  rates: number[];
  counts: number[]; // per station: web, taste, plan, pay, sub
  feeder: number;
  churn: number;
  paused: number;
  conversion: number; // %
  net: number;
  lostPerDay: number; // € of new MRR lost at Pay per day
  gains: Record<DivId, number>; // €/month each diversion is worth on this day
  recovered: number; // €/month from active diversions
};

export function dayModel(day: number, div: Diversions): DayModel {
  const leak = isLeak(day);
  const v = visits(day);
  const r = rates(day, div.applepay);
  const feeder = div.guji ? v * GUJI_SHARE : 0;
  const taste = v * r[0] + feeder;
  const plan = taste * r[1];
  const pay = plan * r[2];
  const sub = pay * r[3];
  const churn = cancellations(day);
  const paused = div.pause ? churn * PAUSE_SAVE : 0;

  const payGap = leak ? BASE_RATES[3] - LEAK_PAY_RATE : 0;
  const gains: Record<DivId, number> = {
    applepay: pay * payGap * ARPU * 30,
    pause: churn * PAUSE_SAVE * ARPU * 30,
    guji: v * GUJI_SHARE * r[1] * r[2] * r[3] * ARPU * 30,
  };
  const recovered = (Object.keys(gains) as DivId[])
    .filter((k) => div[k])
    .reduce((s, k) => s + gains[k], 0);

  return {
    day,
    leak,
    delayed: leak && !div.applepay,
    rates: r,
    counts: [v, taste, plan, pay, sub].map(Math.round),
    feeder: Math.round(feeder),
    churn,
    paused: Math.round(paused),
    conversion: (sub / v) * 100,
    net: Math.round(sub - (churn - paused)),
    lostPerDay: leak && !div.applepay ? pay * payGap * ARPU : 0,
    gains,
    recovered,
  };
}

const NONE: Diversions = { applepay: false, pause: false, guji: false };

/** Historical MRR at the close of `day`, without diversions. */
export function mrr(day: number): number {
  let total = 262000;
  for (let d = 1; d <= day; d++) total += dayModel(d, NONE).net * ARPU;
  return Math.round(total);
}

export function dayStatus(day: number): "ok" | "delay" | "future" {
  if (day > TODAY) return "future";
  return isLeak(day) ? "delay" : "ok";
}

export const EVIDENCE = { ios: 1.8, android: 3.4, desktop: 3.9, applePayFail: 38 };
