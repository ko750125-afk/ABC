import sharp from "sharp";
const src = (id) => sharp("concepts/rig/day" + id + ".png");
const save = (pic, key) =>
  pic
    .webp({ quality: 94, alphaQuality: 100 })
    .toFile("public/art/" + key + ".webp");
await save(src("hero"), "mystery");
for (const sheet of ["exam", "alt", "props", "cards", "extras"]) {
  const names =
    sheet === "extras"
      ? ["bag", "mic"]
      : sheet === "cards"
        ? ["walk", "hug", "drive", "return"]
        : ["apple", "ant", "ball", "banana", "cat", "car"];
  const { width, height } = await src(sheet).metadata();
  const cols = sheet === "extras" ? 2 : names.length / 2,
    w = Math.floor(width / cols),
    h = Math.floor(height / (sheet === "extras" ? 1 : 2));
  console.log(sheet, width, height);
  for (const [i, key] of names.entries()) {
    const pic = src(sheet).extract({
      left: (i % cols) * w + 2,
      top: Math.floor(i / cols) * h + 2,
      width: w - 4,
      height: h - 4,
    });
    if (sheet !== "props" && sheet !== "extras") {
      await save(
        pic,
        (sheet === "alt" ? "new-" : sheet === "exam" ? "quiz-" : "") + key,
      );
      continue;
    }
    const { data, info } = await pic
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    for (let j = 0; j < data.length; j += 4) {
      const g = data[j + 1],
        other = Math.max(data[j], data[j + 2]);
      const diff = g - other;
      if (diff > 12) {
        data[j + 3] = Math.max(0, 255 - (diff - 12) * 2.15);
        data[j + 1] = other + 10;
      }
    }
    await save(sharp(data, { raw: info }), key);
  }
}
