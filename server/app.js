import cors from "cors";
import express from "express";
import morgan from "morgan";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "url";
import { errorHandler, notFound } from "./middleware/error.js";
import routes from "./routes/index.js";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.join(__dirname, "../../client/dist");

app.set("trust proxy", Number(process.env.TRUST_PROXY || 0));
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "32kb" }));
if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));
app.use("/api", routes);

// Online: the same server also serves the built client
const dist = path.join(import.meta.dirname, "../client/dist");
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.use((req, res, next) =>
    req.method === "GET" && !req.path.startsWith("/api")
      ? res.sendFile(path.join(dist, "index.html"))
      : next(),
  );
}
app.use("/api", notFound);
if (process.env.NODE_ENV !== "development") {
  app.use(express.static(distPath));
  app.get("/{*splat}", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

app.use(errorHandler);

export default app;
