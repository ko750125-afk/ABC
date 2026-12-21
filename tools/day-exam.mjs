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
  p.setDefaultTimeout(26000);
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

import { assessment, fresh, storageKey } from "../src/lib/course.ts";
async function verify(mobile) {
  const p = await open(...(mobile ? [390, 844] : [1366, 860]));
  const tag = mobile ? "d1m-" : "d1-";
  await p.evaluate(
    ([key, record]) => localStorage.setItem(key, JSON.stringify(record)),
    [storageKey, { ...fresh, position: 6, step: 1, queue: assessment() }],
  );
  await p.reload();
  await p.locator(".start:enabled").click();
  for (let i = 0; i < 6; i++) {
    await p.waitForSelector(".pick button:enabled");
    const answer = await p.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)).queue[0].answer,
      storageKey,
    );
    assert.equal(await p.locator('.pick img[src*="/quiz-"]').count(), 3);
    if (!i) await shot(p, tag + "exam");
    await p.locator('button:has(img[src$="quiz-' + answer + '.webp"])').click();
    await p.locator(".response .primary").click();
  }
  await p.waitForSelector(".bigLetter");
  await btn(p, "모험 홈");
  await p.evaluate(
    ([key, record]) => localStorage.setItem(key, JSON.stringify(record)),
    [storageKey, { ...fresh, position: 7 }],
  );
  await p.reload();
  await p.locator(".start:enabled").click();
  await p.waitForSelector(".movie-buttons button:enabled");
  await btn(p, "일시정지");
  await p.waitForSelector(".veil");
  await btn(p, "계속 보기");
  await p
    .locator(".subtitle")
    .getByText("Bye!", { exact: true })
    .waitFor({ timeout: 12500 });
  await shot(p, tag + "bye");
  await p.locator(".veil .primary").click({ timeout: 25000 });
  for (let j = 0; j < 3; j++) await btn(p, "알 두드리기");
  await btn(p, "비밀 메시지 보기");
  await p.waitForSelector(".movie-buttons button:enabled");
  await p.waitForTimeout(1120);
  await shot(p, tag + "tomorrow");
  await p.locator(".veil .primary").click({ timeout: 10500 });
  await p.waitForSelector(".dayReport");
  console.log(tag, "new quiz, pause/resume, final PASS");
}
try {
  await verify(process.argv.includes("--mobile"));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
