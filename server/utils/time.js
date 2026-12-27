import HttpError from "./HttpError.js";

export const floorMinute = (date) =>
  new Date(Math.floor(date / 60_000) * 60_000);
export const now = () => floorMinute(new Date());
export const isStale = (day, at) => at - day.startedAt > 20 * 3_600_000; // forgotten End Day
export const hasOverlap = (sessions, from, to, at) =>
  sessions.some((s) => s.startedAt < to && (s.endedAt ?? at) > from);

/** Gaps are calculated, never stored. */
export function findGaps(day, sessions, at) {
  const gaps = [];
  let cursor = day.startedAt;
  for (const s of [...sessions].sort((a, b) => a.startedAt - b.startedAt)) {
    if (s.startedAt > cursor) gaps.push({ from: cursor, to: s.startedAt });
    const stop = s.endedAt ?? at;
    if (stop > cursor) cursor = stop;
  }
  const end = day.endedAt ?? at;
  if (end > cursor) gaps.push({ from: cursor, to: end });
  return gaps;
}

/** What is left of a Session after removing from..to. A running one keeps running. */
export function cutPieces(s, from, to, at) {
  const end = s.endedAt ?? at;
  if (from < s.startedAt || to > end || from >= to) return null;
  const pieces = [];
  if (from > s.startedAt)
    pieces.push({ startedAt: s.startedAt, endedAt: from, running: false });
  if (s.running) pieces.push({ startedAt: to, endedAt: null, running: true });
  else if (to < end)
    pieces.push({ startedAt: to, endedAt: end, running: false });
  return pieces;
}

const isDate = (v) =>
  typeof v === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(v));
const iso = (date) => date.toISOString().slice(0, 10);

/** A week runs Saturday to Friday. */
export function range({ week, month, from, to }) {
  if (isDate(week)) {
    const d = new Date(week);
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 1) % 7));
    const start = iso(d);
    d.setUTCDate(d.getUTCDate() + 6);
    return { from: start, to: iso(d) };
  }
  if (typeof month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    const [y, m] = month.split("-").map(Number);
    return { from: `${month}-01`, to: iso(new Date(Date.UTC(y, m, 0))) };
  }
  if (isDate(from) && isDate(to) && from <= to) return { from, to };
  throw new HttpError(400, "Give week, month, or from and to");
}
