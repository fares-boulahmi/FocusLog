import mongoose from "mongoose";
import { AREA_TYPES } from "../config/index.js";
import owned from "../utils/owned.js";

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Area",
      default: null,
    },
    type: { type: String, enum: [...AREA_TYPES, null], default: null }, // root Areas only
    targetMinutes: { type: Number, min: 1, default: null },
    archived: { type: Boolean, default: false },
  },
  { timestamps: true },
);
schema.plugin(owned);
export default mongoose.model("Area", schema);
