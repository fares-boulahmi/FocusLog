import mongoose from "mongoose";
import { AsyncLocalStorage } from "node:async_hooks";

const store = new AsyncLocalStorage();
export const asUser = (userId, fn) => store.run(userId, fn);

/** Every document belongs to a user, and every query is limited to the signed-in one. */
export default function owned(schema) {
  schema.add({
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      default: () => store.getStore(),
    },
  });
  schema.pre(/^(find|count|update|delete|distinct|replace)/, function () {
    const userId = store.getStore();
    if (!userId) throw new Error("No signed-in user for this query");
    this.where({ userId });
  });
}
