import "dotenv/config";
import app from "./app.js";
import { connectDb } from "./config/db.js";
import { REQUIRED_ENV } from "./config/index.js";
import CounterValue from "./models/CounterValue.js";
import Day from "./models/Day.js";
import Session from "./models/Session.js";
import User from "./models/User.js";

const missing = REQUIRED_ENV.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing env vars: ${missing.join(", ")}`);
  process.exit(1);
}
await connectDb(process.env.MONGODB_URI);
await Promise.all([
  User.init(),
  Day.init(),
  Session.init(),
  CounterValue.init(),
]); // unique indexes must exist first
const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API on http://localhost:${port}`));
