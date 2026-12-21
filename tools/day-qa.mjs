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
const tag = mobile ? "d1m-" : "d1-";
const touch = mobile ? await p.context().newCDPSession(p) : null;
const progress = () =>
  p.evaluate(() =>
    JSON.parse(localStorage.getItem("abc.island.day01.v2") || "null"),
  );
const snap = (n) => shot(p, tag + n);
const next = async () => {
  await p.locator(".veil .primary").click({ timeout: 50000 });
};
async function movie(name, ms = 1150) {
  await p.waitForSelector(".movie-buttons button:enabled");
  if (process.argv.includes("--fast")) {
    await p.locator('button[aria-label="다음 대사"]').evaluate((b) => {
      for (let i = 0; i < 11; i++) b.click();
    });
  } else if (name) {
    await p.waitForTimeout(ms);
    await snap(name);
  }
  await next();
}
async function pick(answer, wrong = false, name) {
  await p.waitForSelector(".pick button:enabled", { timeout: 12000 });
  if (name) await snap(name);
  const index = await p
    .locator(".pick button")
    .evaluateAll(
      (els, a) =>
        els.findIndex(
          (b) =>
            b.innerText.trim() === a ||
            b.querySelector("img")?.src.endsWith(a + ".webp"),
        ),
      answer,
    );
  assert(index >= 0, answer);
  if (wrong) {
    await p
      .locator(".pick button")
      .nth(index ? 0 : 1)
      .click();
    await p.waitForSelector(".pick button:enabled");
  }
  await p.locator(".pick button").nth(index).click();
  await p.waitForTimeout(1100);
  await p.locator(".response .primary").click();
}
async function write(pair) {
  for (const c of pair) {
    const board = p.locator('svg[aria-label="' + c + ' 쓰기판"]');
    await board.waitFor();
    if (c === "A") await snap("writing");
    const n = await board.locator('path[stroke="#b4cafa"]').count();
    assert(n > 0);
    for (let j = 0; j < n; j++) await stroke(p, false, touch);
    await p.getByText(c + " 완성!", { exact: true }).waitFor({ timeout: 1100 });
  }
  if (pair === "Cc") {
    for (const c of "aBcAbC") await btn(p, c);
    await btn(p, "다음 모험으로");
  }
}
async function talk(id, mic = false) {
  await btn(p, mic ? "5초 녹음" : "그냥 말하기");
  if (id === "apple") await snap("first");
  await p.waitForSelector(".grade", { timeout: 11000 });
  if (mic) {
    await p.waitForSelector("audio[src]");
    await snap("mic");
    await btn(p, "천천히 듣기");
  }
  await p
    .locator(".grade button")
    .nth(id === "ask" ? 1 : 0)
    .click();
}
try {
  await snap("home");
  await p.locator(".start").click();
  await movie("ball", 3750);
  await movie("ant", 5500);
  await pick("a", false, "pair");
  await movie();
  await write("Aa");
  await pick("apple", true, "choose");
  await pick("ant");
  await movie();
  console.log("A OK");
  await movie("hug", 11600);
  await pick("ball");
  await pick("banana");
  await movie();
  await pick("b");
  await write("Bb");
  await pick("banana");
  await pick("ball");
  console.log("B OK");
  await movie("road", 8120);
  await pick("c");
  await write("Cc");
  await pick("car");
  await pick("cat");
  await pick("c");
  await p.waitForSelector(".restDay");
  await snap("break");
  await btn(p, "쉬었다 할래");
  await p.reload();
  await p.locator(".start:enabled").click();
  await btn(p, "계속할래");
  console.log("C and resume OK");
  await movie("name", 7500);
  await talk("introduce", true);
  await movie();
  await talk("ask");
  await movie();
  await movie("wave", 2100);
  await pick("ball", false, "surf");
  await pick("apple");
  await pick("car");
  await movie("return", 2400);
  for (const word of ["apple", "ball", "cat"]) await talk(word);
  console.log("talk OK");
  await movie();
  for (let i = 0; i < 13; i++) {
    const q = (await progress()).queue[0];
    await pick(
      q.answer,
      i === 0,
      i === 0 ? "test" : i === 9 ? "initial" : null,
    );
  }
  await movie("ask", 2800);
  await talk("solo");
  await movie("bye", 5900);
  for (let j = 0; j < 3; j++) await btn(p, "알 두드리기");
  await btn(p, "비밀 메시지 보기");
  await movie("tomorrow");
  await p.waitForSelector(".dayReport");
  await snap("result");
  const final = await progress();
  assert.equal(final.answers.length, 12);
  assert.equal(final.answers.filter((x) => !x.first).length, 1);
  assert.equal(Object.keys(final.spoken).length, 6);
  assert.equal((await p.locator(".wallet").innerText()).trim(), "5");
  await p.reload();
  await p.waitForSelector(".dayReport");
  assert.deepEqual(errors, []);
  console.log("Day 01 full PASS", tag, final.date, final.answers.length);
} catch (e) {
  console.log(await progress(), errors);
  await snap("failure");
  throw e;
} finally {
  await browser.close();
}
