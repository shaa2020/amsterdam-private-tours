/**
 * Start times offered per tour, by how long the tour lasts, so a full-day
 * trip can't be booked for a 6 pm start.
 */
export type StartTimes = { slots: string[]; min: string; max: string };

const LONG_DAY: StartTimes = { slots: ["07:00", "07:30", "08:00"], min: "06:30", max: "08:30" };
const FULL_DAY: StartTimes = { slots: ["08:00", "08:30", "09:00", "09:30"], min: "07:30", max: "10:00" };
const LONG_HALF_DAY: StartTimes = { slots: ["08:30", "09:00", "10:00", "11:00", "12:00"], min: "08:00", max: "12:30" };
const SHORT: StartTimes = { slots: ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00"], min: "08:30", max: "15:30" };
const TRANSFER: StartTimes = { slots: ["06:00", "09:00", "12:00", "15:00", "18:00", "21:00"], min: "05:00", max: "23:30" };

/** Every start time any tour offers, for availability counts and the API. */
export const ALL_START_TIMES = Array.from(
  new Set([...LONG_DAY.slots, ...FULL_DAY.slots, ...LONG_HALF_DAY.slots, ...SHORT.slots, ...TRANSFER.slots]),
).sort();

export function startTimesFor({
  minutes,
  durationText,
  transfer,
}: {
  minutes?: number | null;
  durationText?: string | null;
  transfer?: boolean;
}): StartTimes {
  if (transfer) return TRANSFER;
  let m = minutes ?? 0;
  if (!m && durationText) {
    const t = durationText.toLowerCase();
    const hours = [...t.matchAll(/(\d+(?:\.\d+)?)/g)].map((x) => Number(x[1]));
    m = t.includes("full") ? 480 : hours.length ? Math.max(...hours) * 60 : 0;
  }
  if (m >= 660) return LONG_DAY;
  if (m >= 420) return FULL_DAY;
  if (m >= 300) return LONG_HALF_DAY;
  return SHORT;
}

export function defaultStartTime(times: StartTimes): string {
  return times.slots.includes("09:00") ? "09:00" : times.slots[0];
}

/** Keep a typed time inside the tour's allowed window. */
export function clampTime(value: string, times: StartTimes): string {
  if (!/^\d{2}:\d{2}/.test(value)) return defaultStartTime(times);
  const v = value.slice(0, 5);
  if (v < times.min) return times.min;
  if (v > times.max) return times.max;
  return v;
}
