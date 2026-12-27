import Area from "../models/Area.js";
import Session from "../models/Session.js";
import { describeAreas, isInside } from "../utils/areas.js";
import HttpError from "../utils/HttpError.js";
import { areaInput } from "../utils/validate.js";

const allAreas = () => Area.find().sort("name").lean();
const isActive = (areas, id) =>
  areas.some((a) => String(a._id) === String(id) && !a.archived);

export async function list(req, res) {
  res.json({ areas: describeAreas(await allAreas()) });
}

export async function create(req, res) {
  const data = areaInput(req.body);
  if (data.parentId) {
    if (!isActive(await allAreas(), data.parentId))
      throw new HttpError(400, "Parent not found");
    data.type = null;
  } else if (!data.type) throw new HttpError(400, "A root Area needs a type");
  res.status(201).json({ area: await Area.create(data) });
}

export async function update(req, res) {
  const areas = await allAreas();
  const area = areas.find((a) => String(a._id) === req.params.id);
  if (!area) throw new HttpError(404, "Area not found");
  const data = areaInput(req.body, true);
  const parentId = "parentId" in data ? data.parentId : area.parentId;
  const archiving = data.archived === true;

  if (parentId) {
    if (isInside(areas, area._id, parentId))
      throw new HttpError(400, "An Area cannot be under itself");
    if (!archiving && !isActive(areas, parentId))
      throw new HttpError(400, "Restore the parent first");
    data.type = null;
  } else {
    data.type ??= describeAreas(areas).find(
      (a) => String(a._id) === req.params.id,
    ).type;
  }
  if (archiving) {
    const ids = areas
      .filter((a) => isInside(areas, area._id, a._id))
      .map((a) => a._id);
    if (await Session.exists({ running: true, areaId: { $in: ids } }))
      throw new HttpError(409, "Stop the timer first");
    await Area.updateMany({ _id: { $in: ids } }, { archived: true }); // children too
  }
  res.json({
    area: await Area.findByIdAndUpdate(area._id, data, {
      returnDocument: "after",
      runValidators: true,
    }),
  });
}
