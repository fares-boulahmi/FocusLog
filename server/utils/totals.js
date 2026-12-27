import { isInside } from "./areas.js";

const minutes = (sessions, at) =>
  sessions.reduce((n, s) => n + ((s.endedAt ?? at) - s.startedAt), 0) / 60_000;
const under = (areas, id, sessions) =>
  sessions.filter((s) => isInside(areas, id, s.areaId));

export function summarize({ areas, days, sessions, selected = [], at }) {
  const dayIds = new Set(days.map((d) => String(d._id)));
  const list = sessions.filter(
    (s) =>
      dayIds.has(String(s.dayId)) &&
      (!selected.length ||
        selected.some((id) => isInside(areas, id, s.areaId))),
  );
  const types = new Map(areas.map((a) => [String(a._id), a.type]));
  const of = (type) =>
    minutes(
      list.filter(
        (s) => (s.rest ? "neutral" : types.get(String(s.areaId))) === type,
      ),
      at,
    );
  const focus = of("focus");
  const waste = of("waste");
  return {
    focus,
    waste,
    neutral: of("neutral"),
    unknown: selected.length ? null : minutes(days, at) - minutes(list, at),
    difference: focus - waste,
    perArea: areas
      .map((a) => ({
        areaId: a._id,
        label: a.label,
        type: a.type,
        minutes: minutes(under(areas, a._id, list), at),
      }))
      .filter((a) => a.minutes),
  };
}

/** All time since the start, children included. */
export const targets = (areas, sessions, at) =>
  areas
    .filter((a) => a.targetMinutes && !a.archived)
    .map((a) => {
      const done = minutes(under(areas, a._id, sessions), at);
      return {
        areaId: a._id,
        label: a.label,
        done,
        target: a.targetMinutes,
        ready: done >= a.targetMinutes,
      };
    });
