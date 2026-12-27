import { TZ } from "../config/index.js";

const mapById = (areas) => new Map(areas.map((a) => [String(a._id), a]));

/** Adds the inherited type and the "Tenses · Germany" label. */
export function describeAreas(areas) {
  const byId = mapById(areas);
  return areas.map((area) => {
    let root = area;
    while (root.parentId && byId.has(String(root.parentId)))
      root = byId.get(String(root.parentId));
    return {
      ...area,
      type: root.type,
      label: root === area ? area.name : `${area.name} · ${root.name}`,
    };
  });
}

/** True when areaId is ancestorId itself or is somewhere under it. */
export function isInside(areas, ancestorId, areaId) {
  const byId = mapById(areas);
  for (let id = areaId; id; id = byId.get(String(id))?.parentId) {
    if (String(id) === String(ancestorId)) return true;
  }
  return false;
}

/** YYYY-MM-DD in Tunis time: a Day belongs to the date it started. */
export const localDate = (date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(date);
