import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import assert from "node:assert/strict";
import test from "node:test";

Object.assign(process.env, {
  NODE_ENV: "test",
  JWT_SECRET: "test-secret",
  GOOGLE_CLIENT_ID: "test",
});
const { default: app } = await import("../app.js");
const { default: Area } = await import("../models/Area.js");
const { asUser } = await import("../utils/owned.js");

test("each user only reaches their own data", async () => {
  mongoose.set("bufferTimeoutMS", 30); // no database here: inspect the query only
  await assert.rejects(Area.find().exec(), /No signed-in user/);
  const userId = "a".repeat(24);
  await asUser(userId, async () => {
    const query = Area.find({ name: "x" });
    await assert.rejects(query.exec(), /buffering timed out/);
    assert.equal(String(query.getFilter().userId), userId);
    assert.equal(String(new Area({ name: "y" }).userId), userId);
  });
});

test("auth over HTTP", async (t) => {
  const server = app.listen(0);
  t.after(() => server.close());
  const url = `http://localhost:${server.address().port}/api`;
  const post = (path, token) =>
    fetch(url + path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: "{}",
    });
  assert.equal((await fetch(`${url}/areas`)).status, 401);
  assert.equal((await post("/areas", "forged")).status, 401);
  assert.equal((await post("/auth/google", "")).status, 400);
  const user = jwt.sign({ role: "user" }, "test-secret", {
    subject: "a".repeat(24),
  });
  assert.equal((await post("/areas", user)).status, 403);
});
