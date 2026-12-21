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
  const p = await open(390, 844);
  const tap = (n) => btn(p, n);
  await shot(p, "mobile");
  await tap("모험 시작");
  await p.waitForSelector(".subtitle small");
  await tap("일시정지");
  const frame = () =>
    p.locator("canvas").evaluate((c) => c.toDataURL("image/jpeg", 0.1));
  const frozen = await frame();
  await p.waitForTimeout(350);
  assert.equal(frozen, await frame());
  await tap("계속 보기");
  await p.waitForTimeout(330);
  assert.notEqual(frozen, await frame());
  await tap("자막");
  assert.equal(await p.locator(".subtitle").textContent(), "");
  await tap("자막");
  async function movie(n, name) {
    await p.waitForSelector(".subtitle small");
    for (let i = 1; i < n; i++) {
      await tap("다음 대사");
      await p.waitForTimeout(105);
      if (i === 4) {
        await p.waitForTimeout(160);
        await shot(p, name);
      }
    }
    console.log("last:", await p.locator(".subtitle").textContent());
    await p.getByText("다음 모험으로").click({ timeout: 12500 });
    console.log(name, "OK");
  }
  await movie(27, "smallmovie");
  await shot(p, "listen");
  await tap("코코가 떠나요");
  await p.getByText("다시 한번 들어 볼까?").waitFor();
  for (const i of [0, 1, 1, 0]) {
    await tap(i ? "코코가 떠나요" : "코코가 다가와요");
    await p.waitForTimeout(2010);
  }
  await tap("다음 모험");
  await p.reload();
  await tap("이어서 모험하기");
  await shot(p, "speak");
  await tap("천천히");
  await tap("녹음하기");
  await p.getByText("멈추기").waitFor();
  await p.waitForTimeout(1100);
  await tap("멈추기");
  await tap("내 목소리");
  await p.waitForTimeout(500);
  await tap("따라 했어!");
  await tap("따라 했어!");
  await shot(p, "surf");
  await tap("Hello! 미리 듣기");
  await p.waitForTimeout(270);
  await tap("Bye!");
  await p.getByText(/다시 골라 봐/).waitFor();
  for (const w of ["Hello!", "Bye!", "Hello!", "Hello!", "Bye!"]) {
    await tap(w);
    await p.waitForTimeout(1600);
  }
  await tap("다음 모험");
  await movie(15, "song");
  await movie(18, "film");
  await tap("코코가 떠나요");
  await tap("Hello!");
  await tap("코코 목소리 듣기");
  await tap("인사했어!");
  for (let i = 0; i < 3; i++) await tap("알 두드리기");
  await shot(p, "momo");
  await tap("모험 마치기");
  await p.reload();
  await p.getByText("다시 보기").waitFor();
  assert.equal(await p.locator(".wallet").textContent(), "5");
  await shot(p, "complete");
  console.log("8/8 complete and 5 stars after reload");
  const m = await open(360, 740);
  await m.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new Error("Denied"));
  });
  await m.reload();
  await m.locator(".card").nth(2).click();
  await btn(m, "녹음하기");
  await m.getByText(/마이크를 쓸 수 없어요/).waitFor();
  await btn(m, "따라 했어!");
  console.log("permission failure fallback OK");
  assert.deepEqual(errors, []);
} finally {
  console.log(errors);
  await browser.close();
}
