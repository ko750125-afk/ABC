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
  const p = await open(390, 844),
    touch = await p.context().newCDPSession(p);
  await start(p);
  await shot(p, "writing-mobile");
  for (const c of "AaBbCc") {
    await p.locator('svg[aria-label="' + c + ' 쓰기판"]').waitFor();
    const n = await p.locator('path[stroke="#b4cafa"]').count();
    for (let j = 0; j < n; j++) await stroke(p, false, touch);
    await p.getByText(c + " 완성!", { exact: true }).waitFor({ timeout: 900 });
  }
  await p.getByText("짝꿍 글자를 찾아 봐!").waitFor();
  await shot(p, "writing-quiz");
  await btn(p, "c");
  await p.getByText("이름이 같은 글자를 다시 찾아 봐!").waitFor();
  for (const c of "aBcAbC") await btn(p, c);
  await p.getByText("모험 홈으로").waitFor();
  await shot(p, "writing-done");
  await btn(p, "모험 홈으로");
  await start(p);
  await p.getByText("오늘 쓴 글자 6 / 6").waitFor();
  await btn(p, "자유 연습");
  await btn(p, "z");
  await p.locator('svg[aria-label="z 쓰기판"]').waitFor();
  await p.setViewportSize({ width: 320, height: 640 });
  await shot(p, "writing-xs");
  await btn(p, "모험 홈");
  assert.equal(await p.evaluate(() => localStorage.getItem("abc.v1")), null);
  console.log("touch + quiz + persistence + independent progress OK");
  assert.deepEqual(errors, []);
} finally {
  console.log(errors);
  await browser.close();
}


