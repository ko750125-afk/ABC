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
  await shot(p, "home");
  const m = await open(390, 844);
  await shot(m, "mobile");
  await btn(p, "모험 시작");
  await p.waitForSelector(".subtitle small");
  await shot(p, "scene");
  for (let i = 0; i < 4; i++) {
    await btn(p, "다음 대사");
    await p.waitForTimeout(100);
  }
  await shot(p, "wave");
  await btn(p, "일시정지");
  await p.setViewportSize({ width: 390, height: 844 });
  await btn(p, "계속 보기");
  await shot(p, "smallmovie");
  await m.locator(".card").nth(2).click();
  await shot(m, "speak");
  console.log(errors);
} finally {
  await browser.close();
}
