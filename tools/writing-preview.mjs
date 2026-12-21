import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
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
  await p.goto(`http://127.0.0.1:${process.env.PORT || 4317}/`);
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

async function start(p) {
  await p.getByRole("link", { name: "알파벳 쓰기" }).click();
  await p.waitForSelector('svg[aria-label="A 쓰기판"]');
}
async function stroke(p, reverse = false, touch) {
  const locator = p.locator("svg[aria-label$=쓰기판]");
  await locator.scrollIntoViewIfNeeded();
  const samples = await locator.evaluate((b) => {
    const r = b.getBoundingClientRect(),
      path = b.querySelector('path[stroke="#5bcbbb"]');
    const len = path.getTotalLength(),
      steps = Math.max(2, Math.ceil(len / 12));
    return Array.from({ length: steps + 1 }, (_, i) => {
      const v = path.getPointAtLength((len * i) / steps);
      return {
        x: r.left + (r.width * v.x) / 300,
        y: r.top + (r.height * v.y) / 300,
      };
    });
  });
  if (reverse) samples.reverse();
  if (touch) {
    for (const [i, pt] of samples.entries())
      await touch.send("Input.dispatchTouchEvent", {
        type: i ? "touchMove" : "touchStart",
        touchPoints: [pt],
      });
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } else {
    await p.mouse.move(samples[0].x, samples[0].y);
    await p.mouse.down();
    for (const pt of samples.slice(1)) await p.mouse.move(pt.x, pt.y);
    await p.mouse.up();
  }
}
try {
  const p = await open(390, 844);
  const touch = await p.context().newCDPSession(p);
  await start(p);
  await shot(p, "bold-start");
  for (const c of "AaBbCc") {
    const board = p.locator('svg[aria-label="' + c + ' 쓰기판"]');
    await board.waitFor();
    const n = await board.locator('path[stroke="#b4cafa"]').count();
    for (let i = 0; i < n; i++) await stroke(p, false, touch);
    await p.getByText(c + " 완성!", { exact: true }).waitFor({ timeout: 1000 });
    await shot(p, "bold-" + (c === c.toLowerCase() ? "lower-" : "") + c);
  }
  await p.getByText("짝꿍 글자를 찾아 봐!").waitFor();
  await shot(p, "bold-quiz");
  console.log("bold OK", errors);
} finally {
  await browser.close();
}
