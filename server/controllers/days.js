import Day from "../models/Day.js";
import Session from "../models/Session.js";
import { localDate } from "../utils/areas.js";
import HttpError from "../utils/HttpError.js";
import { findGaps, isStale, now } from "../utils/time.js";
import { time } from "../utils/validate.js";
import { stopRunning } from "./timer.js";

export async function today(req, res) {
  const at = now();
  const day = await Day.findOne({ endedAt: null }).lean();
  const sessions = day
    ? await Session.find({ dayId: day._id }).sort("startedAt").lean()
    : [];
  res.json({
    day,
    forgotten: Boolean(day) && isStale(day, at),
    sessions,
    gaps: day ? findGaps(day, sessions, at) : [],
    serverNow: new Date(),
  });
}

export async function start(req, res) {
  if (await Day.exists({ endedAt: null }))
    throw new HttpError(409, "End the open Day first");
  const at = now();
  res
    .status(201)
    .json({ day: await Day.create({ date: localDate(at), startedAt: at }) });
}

export async function end(req, res) {
  const day = await Day.findOne({ endedAt: null });
  if (!day) throw new HttpError(409, "No open Day");
  const given = req.body?.endedAt;
  if (!given && isStale(day, now()))
    throw new HttpError(409, "When did this Day end?", { forgotten: true });
  const endedAt = given ? time(given, "endedAt") : now();
  const later = { $gt: endedAt };
  if (
    endedAt < day.startedAt ||
    (await Session.exists({
      dayId: day._id,
      $or: [{ startedAt: later }, { endedAt: later }],
    }))
  ) {
    throw new HttpError(400, "The Day has time recorded after that");
  }
  await stopRunning(endedAt);
  day.endedAt = endedAt;
  res.json({ day: await day.save() });
}
