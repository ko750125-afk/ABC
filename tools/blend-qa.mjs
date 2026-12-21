import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("output/playwright", { recursive: true });
const origin =
  process.argv.find((v) => v.startsWith("http")) || "http://127.0.0.1:4317";
const b = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const mobile of [false, true]) {
    const p = await b.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1366, height: 860 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.status() + ":" + r.url());
    });
    await p.goto(origin);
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
        JSON.stringify({ version: 2, index: 13, record: [] }),
      );
    });
    await p.reload();
    await p.getByRole("button", { name: /^DAY 02/ }).click();
    await p.getByRole("button", { name: "cat 단어 듣기" }).waitFor();
    await p
      .getByRole("button", { name: "다음으로" })
      .waitFor({ state: "visible" });
    await p.getByRole("button", { name: "다음으로" }).click({ timeout: 30000 });
    await p
      .getByRole("button", { name: "t", exact: true })
      .click({ timeout: 15000 });
    await p.getByRole("button", { name: "다음", exact: true }).click();
    await p
      .getByRole("button", { name: "다음 모험" })
      .click({ timeout: 30000 });
    await p.getByRole("button", { name: "mat 단어 듣기" }).waitFor();
    await p.getByRole("button", { name: "m 소리 듣기" }).click();
    await p.getByRole("button", { name: "다음으로" }).click({ timeout: 15000 });
    await p
      .getByRole("button", { name: "m", exact: true })
      .click({ timeout: 15000 });
    await p.getByRole("button", { name: "다음", exact: true }).click();
    await p.getByText("그림을 보고 물어봐!", { exact: false }).waitFor();
    await p.evaluate(() =>
      localStorage.setItem(
        "abc.island.day02.v1",
        JSON.stringify({ index: 25, record: [true, false] }),
      ),
    );
    await p.reload();
    await p.getByRole("button", { name: /^DAY 02/ }).click();
    await p.getByText("DAY 02 모험 완료!").waitFor();
    assert(await p.getByText("혼자 고른 문제 1 / 2").isVisible());
    await p.getByRole("button", { name: "cat·mat 다시 연습" }).click();
    await p.getByRole("button", { name: "cat 단어 듣기" }).waitFor();
    await p.getByRole("button", { name: "다음으로" }).click({ timeout: 30000 });
    await p.getByRole("button", { name: "mat 단어 듣기" }).waitFor();
    await p.getByRole("button", { name: "다음으로" }).click({ timeout: 30000 });
    assert(await p.getByText("혼자 고른 문제 1 / 2").isVisible());
    await p.evaluate(() =>
      localStorage.setItem(
        "abc.island.day02.v1",
        JSON.stringify({ version: 2, index: 13, record: [] }),
      ),
    );
    await p.reload();
    await p.getByRole("button", { name: /^DAY 02/ }).click();
    await p.getByRole("button", { name: "cat 단어 듣기" }).waitFor();
    await p.waitForTimeout(1500);
    await p.screenshot({
      path:
        "output/playwright/blend-" + (mobile ? "mobile" : "desktop") + ".jpg",
      fullPage: true,
    });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    console.log(mobile ? "mobile" : "desktop", "blend + migration OK");
    await p.close();
  }
} finally {
  await b.close();
}
