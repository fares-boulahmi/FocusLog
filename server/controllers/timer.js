import Area from "../models/Area.js";
import Day from "../models/Day.js";
import Session from "../models/Session.js";
import { localDate } from "../utils/areas.js";
import HttpError from "../utils/HttpError.js";
import { isStale, now } from "../utils/time.js";
import { objectId } from "../utils/validate.js";

export async function stopRunning(at) {
  const s = await Session.findOneAndUpdate(
    { running: true },
    { running: false, endedAt: at },
    { returnDocument: "after" },
  );
  if (s && s.endedAt <= s.startedAt) await s.deleteOne(); // under a minute
  return s;
}

export async function current(req, res) {
  res.json({
    session: await Session.findOne({ running: true }),
    serverNow: new Date(),
  });
}

export async function start(req, res) {
  const areaId = objectId(req.body?.areaId, "areaId");
  if (!(await Area.exists({ _id: areaId, archived: false })))
    throw new HttpError(400, "Area not found");
  const running = await Session.findOne({ running: true });
  if (running?.areaId.equals(areaId)) return res.json({ session: running }); // double tap

  const at = now();
  let day = await Day.findOne({ endedAt: null });
  if (day && isStale(day, at))
    throw new HttpError(409, "End your last Day first", { forgotten: true });
  day ??= await Day.create({ date: localDate(at), startedAt: at });
  if (running) await stopRunning(at);
  res
    .status(201)
    .json({
      session: await Session.create({
        dayId: day._id,
        areaId,
        startedAt: at,
        running: true,
      }),
    });
}

export async function stop(req, res) {
  res.json({ session: await stopRunning(now()) });
}
