import Counter from "../models/Counter.js";
import CounterValue from "../models/CounterValue.js";
import Day from "../models/Day.js";
import HttpError from "../utils/HttpError.js";
import { areaInput, objectId } from "../utils/validate.js";

const cleanName = (name) => areaInput({ name }).name; // same rule as Area names

export async function list(req, res) {
  const day = await Day.findOne({ endedAt: null }).lean();
  const values = day ? await CounterValue.find({ dayId: day._id }).lean() : [];
  const counters = await Counter.find({ archived: false }).sort("name").lean();
  res.json({
    counters: counters.map((c) => ({
      ...c,
      value:
        values.find((v) => String(v.counterId) === String(c._id))?.value ??
        null,
    })),
  });
}

export async function create(req, res) {
  res.status(201).json({
    counter: await Counter.create({ name: cleanName(req.body?.name) }),
  });
}

export async function update(req, res) {
  const data = {};
  if (req.body?.name !== undefined) data.name = cleanName(req.body.name);
  if (typeof req.body?.archived === "boolean")
    data.archived = req.body.archived;
  const counter = await Counter.findByIdAndUpdate(
    objectId(req.params.id, "id"),
    data,
    { returnDocument: "after" },
  );
  if (!counter) throw new HttpError(404, "Counter not found");
  res.json({ counter });
}

export async function setValue(req, res) {
  const value = req.body?.value;
  if (!Number.isFinite(value) || value < 0 || value > 10_000)
    throw new HttpError(400, "Invalid value");
  const counterId = objectId(req.params.id, "id");
  if (!(await Counter.exists({ _id: counterId })))
    throw new HttpError(404, "Counter not found");
  const day = req.body.dayId
    ? await Day.findById(objectId(req.body.dayId, "dayId"))
    : await Day.findOne({ endedAt: null });
  if (!day) throw new HttpError(409, "Start a Day first");
  const saved = await CounterValue.findOneAndUpdate(
    { counterId, dayId: day._id },
    { value },
    { upsert: true, returnDocument: "after" },
  );
  res.json({ counterValue: saved });
}
