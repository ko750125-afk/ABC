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
  p.setDefaultTimeout(30000);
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

const mobile = process.argv.includes("--mobile");
const p = await open(...(mobile ? [390, 844] : [1366, 860]));
const touch = mobile ? await p.context().newCDPSession(p) : null;
const answers = {
  1: "map",
  3: "sun",
  4: "sock",
  8: "pig",
  9: "pan",
  15: "map",
  18: "sun",
  19: "sock",
  20: "pig",
  21: "pan",
  22: "s",
  23: "p",
};
const names = {
  sun: "태양",
  sock: "양말",
  pig: "돼지",
  pan: "프라이팬",
  map: "지도",
};
try {
  await p.evaluate(() => {
    localStorage.setItem(
      "abc.island.day01.v2",
      JSON.stringify({
        position: 7,
        step: 0,
        date: "2000-01-01",
        answers: [],
        spoken: {},
        queue: [],
      }),
    );
    localStorage.setItem(
      "abc.island.day02.v1",
      JSON.stringify({
        version: 2,
        index: 27,
        record: [],
        completedAt: "2000-01-01",
      }),
    );
    localStorage.removeItem("abc.island.day03.v1");
  });
  await p.reload();
  await p.getByRole("button", { name: /^DAY 03/ }).click();
  for (let i = 0; i < 26; i++) {
    await p.waitForFunction(
      (expected) =>
        JSON.parse(localStorage.getItem("abc.island.day03.v1") || '{"index":0}')
          .index === expected,
      i,
      { timeout: 15000 },
    );
    console.log("STEP", i);
    if (i === 0) await shot(p, mobile ? "day3m-opening" : "day3-opening");
    if (i === 6 || i === 10) {
      for (const c of i === 6 ? "Ss" : "Pp") {
        const board = p.locator('svg[aria-label="' + c + ' 쓰기판"]');
        await board.waitFor();
        if (c === "S") await shot(p, mobile ? "day3m-writing" : "day3-writing");
        const n = await board.locator('path[stroke="#b4cafa"]').count();
        for (let j = 0; j < n; j++) await stroke(p, false, touch);
        await p
          .getByText(c + " 완성!", { exact: true })
          .waitFor({ timeout: 1500 });
      }
      continue;
    }
    if (i === 12) {
      await p.getByRole("button", { name: "쉬었다 할래" }).click();
      await p.reload();
      await p.getByRole("button", { name: /^DAY 03/ }).click();
      await p.getByRole("button", { name: "계속할래" }).click();
      continue;
    }
    if (i === 25) {
      await p.getByText("DAY 03 모험 완료!").waitFor();
      await shot(p, mobile ? "day3m-finish" : "day3-finish");
      break;
    }
    if (i === 14 || i === 17) {
      if (i === 17) await shot(p, mobile ? "day3m-speaking" : "day3-speaking");
      await p.getByRole("button", { name: "말했어!" }).click();
      continue;
    }
    if (i in answers) {
      await p.locator(".pick button:enabled").first().waitFor();
      if (i === 18) await shot(p, mobile ? "day3m-quiz" : "day3-quiz");
      const v = answers[i];
      const text = i === 1 || v.length === 1;
      const choice = text
        ? p.locator(".pick button").filter({ hasText: v })
        : p
            .locator(".pick button")
            .filter({ has: p.locator('img[alt="' + names[v] + '"]') });
      await choice.click();
      await p.getByRole("button", { name: "다음", exact: true }).click();
      continue;
    }
    if (i === 7) await shot(p, mobile ? "day3m-story" : "day3-story");
    await p
      .getByRole("button", { name: "다음 모험" })
      .click({ timeout: 70000 });
  }
  assert.deepEqual(errors, []);
  console.log("DAY03 complete", mobile);
} finally {
  await browser.close();
}
