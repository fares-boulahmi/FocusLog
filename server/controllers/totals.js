import Area from "../models/Area.js";
import Counter from "../models/Counter.js";
import CounterValue from "../models/CounterValue.js";
import Day from "../models/Day.js";
import Session from "../models/Session.js";
import { describeAreas } from "../utils/areas.js";
import { now, range } from "../utils/time.js";
import { summarize, targets } from "../utils/totals.js";
import { objectId } from "../utils/validate.js";

export async function totals(req, res) {
  const { from, to } = range(req.query);
  const selected = req.query.areas
    ? String(req.query.areas)
        .split(",")
        .map((id) => objectId(id, "areas"))
    : [];
  const [rawAreas, days, sessions, counters] = await Promise.all(
    [Area, Day, Session, Counter].map((Model) => Model.find().lean()),
  );
  const areas = describeAreas(rawAreas);
  const period = days.filter((d) => d.date >= from && d.date <= to);
  const values = await CounterValue.find({
    dayId: { $in: period.map((d) => d._id) },
  }).lean();
  const at = now();
  res.json({
    from,
    to,
    ...summarize({ areas, days: period, sessions, selected, at }),
    targets: targets(areas, sessions, at),
    counters: counters.map((c) => ({
      name: c.name,
      total: values
        .filter((v) => String(v.counterId) === String(c._id))
        .reduce((n, v) => n + v.value, 0),
    })),
  });
}

export async function exportAll(req, res) {
  const models = {
    areas: Area,
    days: Day,
    sessions: Session,
    counters: Counter,
    counterValues: CounterValue,
  };
  const data = await Promise.all(
    Object.entries(models).map(async ([key, Model]) => [
      key,
      await Model.find().lean(),
    ]),
  );
  res.attachment("focuslog-export.json").json(Object.fromEntries(data));
}
