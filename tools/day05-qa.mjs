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
const answers = {2:"dog",3:"duck",7:"ox",8:"octopus",26:"pot",27:"dog",28:"duck",29:"ox",30:"octopus",31:"d",32:"o"};
const names = {dog:"강아지",duck:"오리",ox:"소",octopus:"문어",pot:"냄비"};
const snap = (n) => shot(p, (mobile ? "day5m-" : "day5-") + n);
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
      JSON.stringify({ version: 2, index: 27, record: [] }),
    );
    localStorage.setItem(
      "abc.island.day03.v1",
      JSON.stringify({
        version: 2,
        index: 25,
        record: [],
        completedAt: "2000-01-01",
      }),
    );
    localStorage.setItem("abc.island.day04.v1",JSON.stringify({version:2,index:28,record:[],completedAt:"2000-01-01"}));
    localStorage.removeItem("abc.island.day05.v1");
  });
  await p.reload();
  await p.getByRole("button", { name: /^DAY 05/ }).click();
  for (let i = 0; i < 35; i++) {
    await p.waitForFunction(
      (expected) =>
        JSON.parse(localStorage.getItem("abc.island.day05.v1") || '{"index":0}')
          .index === expected,
      i,
      { timeout: 15000 },
    );
    console.log("STEP", i);
    if (i === 0) await snap("opening");
    if (i === 5 || i === 9) {
      for (const c of i === 5 ? "Dd" : "Oo") {
        const board = p.locator('svg[aria-label="' + c + ' 쓰기판"]');
        await board.waitFor();
        if (c === "D") await snap("writing");
        const n = await board.locator('path[stroke="#b4cafa"]').count();
        assert(n > 0);
        for (let j = 0; j < n; j++) await stroke(p, false, touch);
        await p
          .getByText(c + " 완성!", { exact: true })
          .waitFor({ timeout: 1500 });
      }
      continue;
    }
    if (i === 11) {
      await p.getByRole("button", { name: "쉬었다 할래" }).click();
      await p.reload();
      await p.getByRole("button", { name: /^DAY 05/ }).click();
      await p.getByRole("button", { name: "계속할래" }).click();
      continue;
    }
    if (i === 34) {
      await p.getByText("DAY 05 모험 완료!").waitFor();
      await snap("finish");
      break;
    }
    if ([13,14,18,21,24].includes(i)) {
      await p.getByRole("button", { name: "말했어!" }).click();
      continue;
    }
    if (i === 15) {
      await p.getByRole("button", {name:"강아지",exact:true}).click();
      await p.getByText("I like dogs.",{exact:true}).waitFor();
      await p.getByRole("button",{name:"따라 말했어!"}).click();
      continue;
    }
    if ([19,22,25].includes(i)) {
      await p.getByRole("button", {name:"다음으로"}).click({timeout:45000});
      continue;
    }
    if (i in answers) {
      await p.locator(".pick button:enabled").first().waitFor();
      if (i === 27) {
        await snap("quiz");
        await p.locator(".pick button").filter({has:p.locator('img[alt="오리"]')}).click();
        await p.getByText("다시 들어 보고 골라 봐!").waitFor();
      }
      const v = answers[i];
      const choice =
        v === "yes" || v === "no"
          ? p.getByRole("button", {
              name: v === "yes" ? "Yes, it is." : "No, it isn’t.",
            })
          : v.length === 1
            ? p.locator(".pick button").filter({ hasText: v })
            : p
                .locator(".pick button")
                .filter({ has: p.locator('img[alt="' + names[v] + '"]') });
      await choice.click();
      await p.getByRole("button", { name: "다음", exact: true }).click();
      continue;
    }
    if (i === 1) await snap("story");
    await p
      .getByRole("button", { name: "다음 모험" })
      .click({ timeout: 70000 });
  }
  assert.deepEqual(errors, []);
  console.log("DAY05 complete", mobile);
} finally {
  await browser.close();
}
