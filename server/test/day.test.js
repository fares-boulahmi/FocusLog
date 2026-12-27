import assert from "node:assert/strict";
import test from "node:test";
import { describeAreas } from "../utils/areas.js";
import { cutPieces, findGaps, range } from "../utils/time.js";
import { summarize } from "../utils/totals.js";

const at = (t) => new Date(`2027-01-02T${t}:00Z`);

test("the cut example from the plan", () => {
  const running = { startedAt: at("12:00"), endedAt: null, running: true };
  const pieces = cutPieces(running, at("13:00"), at("13:30"), at("14:00"));
  assert.equal(pieces.length, 2);
  assert.ok(pieces[1].running);
  assert.deepEqual(findGaps({ startedAt: at("12:00") }, pieces, at("14:00")), [
    { from: at("13:00"), to: at("13:30") },
  ]);
});

test("Rest, unknown and parent totals", () => {
  const areas = describeAreas([
    { _id: "g", name: "Germany", type: "focus" },
    { _id: "t", name: "Tenses", parentId: "g" },
    { _id: "k", name: "TikTok", type: "waste" },
  ]);
  const s = (areaId, from, to, rest) => ({
    dayId: 1,
    areaId,
    startedAt: at(from),
    endedAt: at(to),
    rest,
  });
  const result = summarize({
    areas,
    days: [{ _id: 1, startedAt: at("12:00"), endedAt: at("15:00") }],
    sessions: [
      s("t", "12:00", "13:00"),
      s("k", "13:00", "13:30", true),
      s("k", "13:30", "14:00"),
    ],
  });
  assert.deepEqual(
    [result.focus, result.waste, result.neutral, result.unknown],
    [60, 30, 30, 60],
  );
  assert.equal(result.perArea.find((a) => a.areaId === "g").minutes, 60);
});

test("week is Saturday to Friday", () => {
  assert.deepEqual(range({ week: "2027-01-01" }), {
    from: "2026-12-26",
    to: "2027-01-01",
  });
  assert.equal(range({ month: "2027-02" }).to, "2027-02-28");
});
