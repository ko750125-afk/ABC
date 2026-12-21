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
  const p = await open(1280, 840);
  await shot(p, "writing-home");
  await start(p);
  await shot(p, "writing");
  await btn(p, "2회");
  await btn(p, "그림자");
  await btn(p, "가이드");
  await stroke(p, true);
  await p.getByText(/점에서 시작/).waitFor();
  await stroke(p);
  await stroke(p, true);
  assert.equal(await p.locator('path[stroke="#0625ed"]').count(), 2);
  await btn(p, "지우기");
  await btn(p, "그림자");
  await btn(p, "가이드");
  for (let i = 0; i < 3; i++) await stroke(p);
  await p.waitForTimeout(1400);
  await p.getByText("반복 2/2").waitFor();
  for (let i = 0; i < 3; i++) await stroke(p);
  await p.waitForSelector('svg[aria-label="a 쓰기판"]');
  await p.reload();
  await p.waitForSelector('svg[aria-label="a 쓰기판"]');
  await p.getByText("오늘 쓴 글자 1 / 6").waitFor();
  await btn(p, "자유 연습");
  await shot(p, "writing-free");
  const names = await p
    .locator("button[aria-label]")
    .evaluateAll((nodes) =>
      nodes.map((n) => n.ariaLabel).filter((t) => /^[a-z]$/i.test(t)),
    );
  assert.equal(names.length, 52);
  await btn(p, "1회");
  for (const letter of names) {
    await p.locator('svg[aria-label="' + letter + ' 쓰기판"]').waitFor();
    const count = await p.locator('path[stroke="#b4cafa"]').count();
    assert(count > 0);
    for (let j = 0; j < count; j++) await stroke(p);
    await p
      .getByText(letter + " 완성!", { exact: true })
      .waitFor({ timeout: 850 });
  }
  console.log("all 52 passed");
  await p.getByText("오늘 쓴 글자 1 / 6").waitFor();
  await p.close();
} finally {
  console.log(errors);
  await browser.close();
}


