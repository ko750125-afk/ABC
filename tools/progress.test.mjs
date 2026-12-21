import { test } from "node:test";
import assert from "node:assert/strict";
import { finish, initial, localDay } from "../src/lib/progress.ts";
test("one reward even when revisiting another day", () => {
  let p = initial;
  for (let i = 0; i < 7; i++) p = finish(p, i, "day1");
  assert.equal(p.active, 7);
  assert.equal(p.date, "");
  p = finish(p, 7, "day1");
  assert.equal(finish(p, 7, "day2").date, "day1");
  assert.equal(finish(p, 0, "day2").finished.length, 8);
});
test("first unfinished step and local midnight", () => {
  assert.equal(finish(initial, 4).active, 0);
  assert.notEqual(
    localDay(new Date(2026, 11, 21, 23, 59)),
    localDay(new Date(2026, 11, 22)),
  );
});
