import { chromium } from "playwright";
import { writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const folder = "output/playwright/";
mkdirSync(folder, { recursive: true });
const errors = [];
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
async function open(width, height) {
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 600,
    hasTouch: width < 600,
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + ":" + r.url());
  });
  p.setDefaultTimeout(8500);
  await p.goto("http://127.0.0.1:4317/");
  await p.waitForSelector(".start:enabled");
  await p.evaluate(() => document.fonts.ready);
  return p;
}
const shot = async (p, name) => {
  await p.waitForTimeout(230);
  await p.screenshot({
    path: folder + name + ".jpg",
    quality: 90,
    fullPage: true,
  });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    "overflow " + name,
  );
};
const btn = (p, name) => p.getByRole("button", { name, exact: true }).click();

try {
  const p = await open(1366, 850);
  await p.evaluate(() => {
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (...args) {
      if (args[0] === this.context.destination && !window.rec) {
        const capture = this.context.createMediaStreamDestination();
        connect.call(this, capture);
        const canvas = document.querySelector("canvas");
        const stream = canvas.captureStream(30);
        stream.addTrack(capture.stream.getAudioTracks()[0]);
        const rec = new MediaRecorder(stream, {
          mimeType: "video/webm;codecs=vp8,opus",
          videoBitsPerSecond: 5600000,
        });
        window.rec = rec;
        window.parts = [];
        rec.ondataavailable = (e) => window.parts.push(e.data);
        rec.start();
      }
      return connect.apply(this, args);
    };
  });
  await p.evaluate(() => {
    const orig = CanvasRenderingContext2D.prototype.drawImage;
    window.track = [];
    CanvasRenderingContext2D.prototype.drawImage = function (im, ...rest) {
      const k = im.src?.match(/(lumi|coco)head(\d)/);
      if (k) window.track.push([performance.now(), k[1], Number(k[2])]);
      return orig.call(this, im, ...rest);
    };
  });
  await btn(p, "모험 시작");
  await p.waitForSelector(".subtitle small");
  await p
    .locator(".subtitle")
    .getByText("Hello! I’m Coco.", { exact: true })
    .first()
    .waitFor({ timeout: 27000 });
  await p.waitForTimeout(280);
  await shot(p, "new-greeting");
  await p.getByText("다음 모험으로").waitFor({ timeout: 150000 });
  const data = await p.evaluate(
    () =>
      new Promise((resolve) => {
        window.rec.onstop = () => {
          const file = new FileReader();
          file.onload = () => resolve(file.result.split(",")[1]);
          file.readAsDataURL(new Blob(window.parts));
        };
        window.rec.stop();
      }),
  );
  writeFileSync("output/day-01-opening.webm", Buffer.from(data, "base64"));
  const motion = await p.evaluate(() => window.track);
  const first = motion[0][0];
  const stats = {};
  for (const actor of ["lumi", "coco"]) {
    const items = motion.filter((v) => v[1] === actor);
    const mouth = items.filter((v) => v[2] > 0 && v[2] < 6);
    stats[actor] = {
      frames: items.length,
      poses: [...new Set(items.map((v) => v[2]))],
      spoken: mouth.length,
      first: (mouth[0][0] - first) / 1000,
      last: (mouth.at(-1)[0] - first) / 1000,
    };
    assert(mouth.length > 5);
  }
  console.log("lesson captured", data.length, stats, errors);
  writeFileSync("output/opening-sync.json", JSON.stringify(stats));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
