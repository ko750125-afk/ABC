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
const snap = async (name) => shot(p, (mobile ? "day2m-" : "day2-") + name);
try {
  await p.evaluate(() => {
    localStorage.setItem(
      "abc.island.day01.v2",
      JSON.stringify({
        position: 7,
        step: 0,
        date: "2026-12-20",
        answers: [],
        spoken: {},
        queue: [],
      }),
    );
    localStorage.removeItem("abc.island.day02.v1");
  });
  await p.reload();
  await p.getByRole("button", { name: /^DAY 02/ }).click();
  for (let i = 0; i < 28; i++) {
    await p.waitForFunction(
      (expected) =>
        JSON.parse(localStorage.getItem("abc.island.day02.v1") || '{"index":0}')
          .index === expected,
      i,
      { timeout: 15000 },
    );
    const idx = await p.evaluate(
      () =>
        JSON.parse(localStorage.getItem("abc.island.day02.v1") || '{"index":0}')
          .index,
    );
    assert.equal(idx, i);
    console.log("STEP", i);
    if (i === 0) await snap("opening");
    if ([6, 10].includes(i)) {
      for (const c of i === 6 ? "Tt" : "Mm") {
        const board = p.locator('svg[aria-label="' + c + ' 쓰기판"]');
        await board.waitFor();
        if (c === "T") await snap("writing");
        const n = await board.locator('path[stroke="#b4cafa"]').count();
        for (let j = 0; j < n; j++) await stroke(p, false, touch);
        await p
          .getByText(c + " 완성!", { exact: true })
          .waitFor({ timeout: 1300 });
      }
      continue;
    }
    if (i === 13 || i === 16) {
      await p
        .getByRole("button", { name: "다음으로" })
        .click({ timeout: 30000 });
      continue;
    }
    if (i === 11) {
      await p.getByRole("button", { name: "쉬었다 할래" }).click();
      await p.reload();
      await p.getByRole("button", { name: /^DAY 02/ }).click();
      await p.getByRole("button", { name: "계속할래" }).click();
      continue;
    }
    if (i === 27) {
      await p.getByText("DAY 02 모험 완료!").waitFor();
      await snap("finish");
      break;
    }
    if ([2, 18, 19].includes(i)) {
      await p.getByRole("button", { name: "말했어!" }).click();
      continue;
    }
    if ([4, 5, 8, 9, 14, 17, 20, 21, 22, 23, 24, 25].includes(i)) {
      const answer = {
        4: "tiger",
        5: "tent",
        8: "map",
        9: "mat",
        14: "t",
        17: "m",
        20: "tent",
        21: "tiger",
        22: "map",
        23: "mat",
        24: "t",
        25: "m",
      }[i];
      await p.locator(".pick button:enabled").first().waitFor();
      if (i === 20) await snap("quiz");
      const choice =
        answer.length === 1
          ? p.locator(".pick button").filter({ hasText: answer })
          : p.locator(".pick button").filter({
              has: p.locator(
                'img[alt="' +
                  {
                    tiger: "호랑이",
                    tent: "텐트",
                    map: "지도",
                    mat: "돗자리",
                  }[answer] +
                  '"]',
              ),
            });
      await choice.click();
      await p.getByRole("button", { name: "다음", exact: true }).click();
      continue;
    }
    if (i === 3) await snap("story");
    await p
      .getByRole("button", { name: "다음 모험" })
      .click({ timeout: 65000 });
  }
  assert.deepEqual(errors, []);
  console.log("DAY 02 full passed", mobile);
} finally {
  await browser.close();
}
