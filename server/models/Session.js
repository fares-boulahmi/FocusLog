import mongoose from "mongoose";
import owned from "../utils/owned.js";
const { ObjectId } = mongoose.Schema.Types;

const schema = new mongoose.Schema({
  dayId: { type: ObjectId, ref: "Day", required: true, index: true },
  areaId: { type: ObjectId, ref: "Area", required: true, index: true },
  startedAt: { type: Date, required: true },
  endedAt: { type: Date, default: null },
  running: { type: Boolean, default: false },
  rest: { type: Boolean, default: false },
  source: { type: String, enum: ["timer", "gap"], default: "timer" },
});
// Only one running timer
schema.index(
  { userId: 1, running: 1 },
  { unique: true, partialFilterExpression: { running: true } },
);
schema.plugin(owned);
export default mongoose.model("Session", schema);
