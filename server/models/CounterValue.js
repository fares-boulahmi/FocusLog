import mongoose from "mongoose";
import owned from "../utils/owned.js";
const { ObjectId } = mongoose.Schema.Types;

const schema = new mongoose.Schema({
  counterId: { type: ObjectId, ref: "Counter", required: true },
  dayId: { type: ObjectId, ref: "Day", required: true },
  value: { type: Number, required: true, min: 0 },
});
schema.index({ counterId: 1, dayId: 1 }, { unique: true });
schema.plugin(owned);
export default mongoose.model("CounterValue", schema);
