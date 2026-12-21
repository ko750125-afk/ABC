import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  readFileSync,
  mkdirSync,
  readdirSync,
  existsSync,
} from "node:fs";
import { payload, requestSpeech, run, checkWav } from "./gemini.mjs";
import lines from "../src/lib/lines.json" with { type: "json" };
function wav() {
  const b = Buffer.alloc(44 + 24000);
  b.write("RIFF");
  b.writeUInt32LE(b.length - 8, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(24000, 24);
  b.writeUInt32LE(48000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(b.length - 44, 40);
  for (let i = 44; i < b.length; i += 2)
    b.writeInt16LE(Math.round(2400 * Math.sin(i / 17)), i);
  return b;
}
const result = async () =>
  Response.json({
    status: "completed",
    steps: [
      {
        type: "model_output",
        content: [{ type: "audio", data: wav().toString("base64") }],
      },
    ],
  });
test("Gemini request contains one exact line, a consistent cast and separate direction", async () => {
  assert.throws(() => payload("../private"));
  const hello = payload("hello");
  assert.equal(hello.input[0].content[0].text, "Hello!");
  assert.notDeepEqual(hello.input, payload("slowhello").input);
  assert.deepEqual(
    hello.generation_config,
    payload("slowhello").generation_config,
  );
  assert.deepEqual(
    payload("ans").generation_config,
    payload("pop").generation_config,
  );
  await requestSpeech("hello", "FAKE-TEST", async (url, options) => {
    assert.match(url, /googleapis.com\/v1beta\/interactions$/);
    assert.equal(options.headers["x-goog-api-key"], "FAKE-TEST");
    assert(!options.body.includes("FAKE-TEST"));
    assert.deepEqual(JSON.parse(options.body), hello);
    return result();
  });
});
test("No key, refused requests and broken audio cannot enter the player", async () => {
  await assert.rejects(requestSpeech("hello", "", result), /GEMINI_API_KEY/);
  await assert.rejects(
    requestSpeech(
      "hello",
      "test",
      async () => new Response("", { status: 429 }),
    ),
    /429/,
  );
  await assert.rejects(
    requestSpeech("hello", "test", async () => {
      throw Error("secret");
    }),
    /연결 실패/,
  );
  await assert.rejects(
    requestSpeech("hello", "test", async () => Response.json({ steps: [] })),
    /응답/,
  );
  await assert.rejects(
    requestSpeech("hello", "test", async () =>
      Response.json({ status: "failed", steps: [] }),
    ),
    /미완료/,
  );
  assert.throws(() => checkWav(wav().subarray(0, 300)));
  assert.throws(() => checkWav(wav().fill(0, 44)));
});
test("Samples, resume and complete activation happen in an isolated fixture", async () => {
  mkdirSync("output", { recursive: true });
  const root = mkdtempSync("output/fixture-");
  mkdirSync(root + "/src/lib", { recursive: true });
  let calls = 0;
  const send = async () => {
    calls++;
    return result();
  };
  await run("sample", root, "test", send);
  assert.equal(calls, 3);
  await assert.rejects(run("activate", root, "", send), /적용하지/);
  assert(!existsSync(root + "/src/lib/voice.json"));
  await run("all", root, "test", send);
  await run("activate", root, "", send);
  const pack = JSON.parse(readFileSync(root + "/src/lib/voice.json"));
  assert.equal(pack.ext, "wav");
  assert.equal(calls, Object.keys(lines).length);
  assert.equal(readdirSync(root + "/public" + pack.folder).length, calls);
});
