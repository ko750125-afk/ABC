import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { assessment, chapter, scenes, words } from "../src/lib/course.ts";
import { articulation } from "../src/lib/visemes.ts";
import lines from "../src/lib/day-lines.json" with { type: "json" };
test("All recorded lines are covered in DAY 01, and have usable local audio", () => {
  const ids = new Set([
    ...Object.values(scenes)
      .flat()
      .filter((s) => typeof s === "string"),
    "thanks",
    "lead",
  ]);
  for (const s of [...chapter.flat(), ...assessment()]) {
    if (typeof s === "string") {
      if (!["egg", "break", "check"].includes(s)) assert.ok(s in scenes);
      continue;
    }
    if (s.voice) ids.add(s.voice);
    if (s.guide) ids.add(s.guide);
  }
  assert.deepEqual([...ids].sort(), Object.keys(lines).sort());
  assert.equal(ids.size, 59);
  for (const key of ids) {
    const file = readFileSync("public/day01/" + key + ".wav");
    assert.equal(file.toString("ascii", 0, 4), "RIFF");
    assert.equal(file.readUInt32LE(24), 24000);
    assert.equal(file.readUInt16LE(22), 1);
    assert.equal(file.readUInt16LE(34), 16);
    const data = new Int16Array(
      file.buffer,
      file.byteOffset + 44,
      (file.length - 44) / 2,
    );
    assert(data.length > 9000 && data.some((v) => Math.abs(v) > 1500), key);
    assert(!data.some((v) => Math.abs(v) > 32000));
    for (let t = 0; t < data.length / 24000; t += 1 / 30)
      assert.equal(articulation(key, t, 0), 0);
  }
  assert.equal(articulation("ball", 0.085, 0.99), 0);
  assert.equal(articulation("ball", 0.21, 0.83), 4);
  assert.equal(articulation("apple", 0.32, 0.91), 3);
  assert.equal(articulation("apple", 0.45, 0.4), 0);
});
test("Pairs, alternate pictures, and assessment coverage", () => {
  assert.deepEqual(
    chapter
      .flat()
      .filter((s) => s.write)
      .map((s) => s.write),
    ["Aa", "Bb", "Cc"],
  );
  assert.equal(chapter.flat().filter((s) => s.say).length, 6);
  for (const word of words)
    for (const prefix of ["", "new-", "quiz-"])
      assert(existsSync("public/art/" + prefix + word + ".webp"));
  for (let i = 0; i < 60; i++) {
    const list = assessment();
    assert.equal(list.length, 12);
    assert.deepEqual(
      list
        .slice(0, 6)
        .map((s) => s.answer)
        .sort(),
      [...words].sort(),
    );
    for (const q of list) {
      assert.equal(new Set(q.choices).size, 3);
      assert(q.choices.includes(q.answer));
      if (q.kind === "picture")
        assert.equal(q.choices.filter((w) => w[0] === q.answer[0]).length, 2);
    }
    for (const k of ["initial", "pair"])
      assert.deepEqual(
        list
          .filter((x) => x.kind === k)
          .map((x) => x.answer)
          .sort(),
        ["a", "b", "c"],
      );
  }
});
