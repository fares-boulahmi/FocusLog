import { AREA_TYPES } from "../config/index.js";
import HttpError from "./HttpError.js";
import { floorMinute } from "./time.js";

const fail = (message) => {
  throw new HttpError(400, message);
};

export function objectId(value, field) {
  if (typeof value !== "string" || !/^[a-f\d]{24}$/i.test(value))
    fail(`Invalid ${field}`);
  return value;
}

export function areaInput(body = {}, partial = false) {
  const out = {};
  if (!partial || "name" in body) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 60) fail("Name must be 1 to 60 characters");
    out.name = name;
  }
  if ("parentId" in body)
    out.parentId =
      body.parentId === null ? null : objectId(body.parentId, "parentId");
  if (body.type != null)
    out.type = AREA_TYPES.includes(body.type)
      ? body.type
      : fail("Invalid type");
  if ("targetMinutes" in body) {
    const t = body.targetMinutes;
    if (t !== null && !(Number.isInteger(t) && t > 0 && t <= 600_000))
      fail("Invalid target");
    out.targetMinutes = t;
  }
  if ("archived" in body)
    out.archived =
      typeof body.archived === "boolean"
        ? body.archived
        : fail("Invalid archived");
  return out;
}

export function time(value, field) {
  const date = floorMinute(new Date(typeof value === "string" ? value : NaN));
  if (Number.isNaN(+date) || date > new Date()) fail(`Invalid ${field}`);
  return date;
}
