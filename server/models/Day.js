import mongoose from "mongoose";
import owned from "../utils/owned.js";

const schema = new mongoose.Schema({
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  startedAt: { type: Date, required: true },
  endedAt: { type: Date, default: null },
});
// Only one open Day
schema.index(
  { userId: 1, endedAt: 1 },
  { unique: true, partialFilterExpression: { endedAt: { $type: "null" } } },
);
schema.plugin(owned);
export default mongoose.model("Day", schema);
