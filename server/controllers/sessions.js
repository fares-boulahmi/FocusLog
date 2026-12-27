import Area from "../models/Area.js";
import Day from "../models/Day.js";
import Session from "../models/Session.js";
import { describeAreas } from "../utils/areas.js";
import HttpError from "../utils/HttpError.js";
import { cutPieces, hasOverlap, now } from "../utils/time.js";
import { objectId, time } from "../utils/validate.js";

async function check(s) {
  const day = await Day.findById(s.dayId);
  if (!day) throw new HttpError(404, "Day not found");
  const at = now();
  const end = s.endedAt ?? at;
  if (s.endedAt && end <= s.startedAt)
    throw new HttpError(400, "End must be after start");
  if (s.startedAt < day.startedAt || end > (day.endedAt ?? at))
    throw new HttpError(400, "Time is outside the Day");
  const others = await Session.find({
    dayId: day._id,
    _id: { $ne: s._id },
  }).lean();
  if (hasOverlap(others, s.startedAt, end, at))
    throw new HttpError(409, "It overlaps another Session");
  const area = describeAreas(await Area.find().lean()).find(
    (a) => String(a._id) === String(s.areaId),
  );
  if (!area || (s.isNew && area.archived))
    throw new HttpError(400, "Area not found");
  if (s.rest && area.type !== "waste")
    throw new HttpError(400, "Rest is only for Waste Areas");
}

async function find(id) {
  const session = await Session.findById(objectId(id, "id"));
  if (!session) throw new HttpError(404, "Session not found");
  return session;
}

/** Assigns a Gap, or part of it. */
export async function create(req, res) {
  const body = req.body ?? {};
  const session = new Session({
    dayId: objectId(body.dayId, "dayId"),
    areaId: objectId(body.areaId, "areaId"),
    startedAt: time(body.startedAt, "startedAt"),
    endedAt: time(body.endedAt, "endedAt"),
    rest: body.rest === true,
    source: "gap",
  });
  await check(session);
  res.status(201).json({ session: await session.save() });
}

export async function update(req, res) {
  const body = req.body ?? {};
  const s = await find(req.params.id);
  if (body.areaId !== undefined) s.areaId = objectId(body.areaId, "areaId");
  if (body.startedAt !== undefined)
    s.startedAt = time(body.startedAt, "startedAt");
  if (body.endedAt !== undefined) {
    s.endedAt = time(body.endedAt, "endedAt");
    s.running = false;
  }
  if (body.rest !== undefined) s.rest = body.rest === true;
  await check(s);
  res.json({ session: await s.save() });
}

export async function remove(req, res) {
  await (await find(req.params.id)).deleteOne();
  res.status(204).end();
}

export async function cut(req, res) {
  const s = await find(req.params.id);
  const at = now();
  const to = req.body?.to ? time(req.body.to, "to") : at;
  const pieces = cutPieces(s, time(req.body?.from, "from"), to, at);
  if (!pieces) throw new HttpError(400, "The cut must be inside the Session");
  if (!pieces.length) {
    await s.deleteOne();
    return res.json({ sessions: [] });
  }
  const [first, second] = pieces;
  const sessions = [await s.set(first).save()];
  if (second) {
    sessions.push(
      await Session.create({
        dayId: s.dayId,
        areaId: s.areaId,
        rest: s.rest,
        source: s.source,
        ...second,
      }),
    );
  }
  res.json({ sessions });
}
