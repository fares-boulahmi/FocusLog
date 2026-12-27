import mongoose from "mongoose";
import owned from "../utils/owned.js";

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  archived: { type: Boolean, default: false },
});
schema.plugin(owned);
export default mongoose.model("Counter", schema);
