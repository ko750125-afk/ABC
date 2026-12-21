// Pack the chroma-keyed model sheets into pose textures with shared anchors.
import sharp from "sharp";
import { mkdirSync } from "node:fs";
mkdirSync("public/art", { recursive: true });
const out = (id, img, q = 90) =>
  img
    .webp({ quality: q, alphaQuality: 95 })
    .toFile("public/art/" + id + ".webp");
const sheet = (id) => sharp("concepts/" + id + ".png");
async function grid(file, ids, rows = 2) {
  const { width, height } = await sheet(file).metadata();
  const w = Math.floor(width / 2),
    h = Math.floor(height / rows);
  for (const [i, id] of ids.entries())
    await out(
      id,
      sheet(file).extract({
        left: (i % 2) * w + 3,
        top: Math.floor(i / 2) * h + 3,
        width: w - 6,
        height: h - 6,
      }),
    );
}
await out("cover", sheet("day-01/egg-hello"), 92);
await grid("day-01/activities", ["listen", "speak", "game", "music"]);
await grid("rig/plates", ["jungle", "beach", "ocean", "concert"]);
await grid("rig/choices", ["hello", "bye"], 1);
async function part(file, id, [left, top, width, height]) {
  const data = await sheet("rig/" + file)
    .extract({ left, top, width, height })
    .ensureAlpha()
    .raw()
    .toBuffer();
  const raw = { width, height, channels: 4 };
  for (let i = 0; i < data.length; i += 4) {
    const limit = Math.max(data[i], data[i + 2]),
      g = data[i + 1],
      d = g - limit;
    const x = (i / 4) % width,
      y = Math.floor(i / 4 / width);
    const cut =
      (id === "lumihead" && x > 839 && y > 726) ||
      (id === "lumiarm" && x < 55 - y * 0.6) ||
      (id === "cocoarm" && y < 10 && x < 520);
    data[i + 3] = cut ? 0 : Math.min(255, Math.max(0, (119 - d) * 2.8));
    if (d > 25) data[i + 1] = Math.min(g, limit + 12);
  }
  if (!id.endsWith("head")) return out(id, sharp(data, { raw }));
  // Generate jaw and eyelid shapes in the head's UV space. Nose, goggles and fur silhouette stay fixed.
  const fox = file === "lumi",
    mx = fox ? 480 : 382,
    lip = fox ? 749 : 762;
  const ease = (z) => {
    z = Math.max(0, Math.min(1, z));
    return z * z * (3 - 2 * z);
  };
  const poses = [
    [0.062, 1],
    [0.3, 0.96],
    [0.6, 0.94],
    [0.95, 1],
    [0.59, 0.59],
    [0.16, 0.74],
  ];
  const chin = Array.from({ length: width }, (_, x) => {
    let y = height - 1;
    while (y > 0 && data[(y * width + x) * 4 + 3] < 128) y--;
    return y;
  });
  for (let pose = 0; pose < poses.length + 1; pose++) {
    const blink = pose === poses.length,
      [jaw, spread] = poses[pose] || poses[0],
      b = Buffer.from(data);
    for (let y = blink ? 380 : lip - 12; y < height; y++)
      for (let x = 0; x < width; x++) {
        let sx = x,
          sy = y;
        if (y >= lip - 12) {
          const dist = Math.abs(x - mx),
            edge = ease((225 - dist) / 95);
          const offset = y - lip + 8;
          const taper = ease((140 - dist) / 105);
          sx +=
            Math.sign(x - mx) *
            Math.min(1, dist / (120 * spread)) *
            120 *
            (1 - spread) *
            edge *
            ease(offset / 28) *
            ease((height - y) / 135);
          const h = chin[Math.round(sx)] - lip + 8;
          const bottom = Math.min(185 * Math.sqrt(taper), h - 16),
            depth = bottom * jaw;
          const target =
            (fox ? 940 : 984) -
            dist * 0.5 -
            lip +
            8 -
            (1 - jaw) * 58 * ease((209 - dist) / 160);
          const src =
            offset < 0
              ? offset
              : offset < depth
                ? offset / jaw
                : offset < target
                  ? bottom +
                    ((offset - depth) * (h - bottom)) / (target - depth)
                  : h + offset - target;
          sy += edge * (src - offset);
        } else if (blink) {
          const [a, b, c, ex] = fox
            ? [505, 622, 683, 478]
            : [541, 656, 710, 378];
          const delta = Math.abs(Math.abs(x - ex) - (fox ? 151 : 145));
          const edge = ease(((fox ? 139 : 151) - delta) / 39);
          if (y < a - 35 || y > c + 12) continue;
          const lid = b - 12 + 0.0014 * delta * delta;
          const sample =
            y < lid
              ? a - 35 + ((y - a + 35) * 35) / (lid - a + 35)
              : y < lid + 10
                ? a + ((y - lid) * (c - a)) / 10
                : c + ((y - lid - 10) * 12) / Math.max(1, c + 2 - lid);
          sy += edge * (sample - y) * ease((Math.abs(x - ex) - 49) / 34);
        }
        const idx = 4 * (y * width + x),
          source =
            4 * (Math.min(height - 1, Math.round(sy)) * width + Math.round(sx));
        for (let k = 0; k < 4; k++) b[idx + k] = data[source + k];
      }
    await out(id + pose, sharp(b, { raw }).resize({ width: 620 }), 89);
  }
}
for (const [name, rects] of Object.entries({
  lumi: [
    [0, 0, 900, 965],
    [917, 65, 580, 570],
    [835, 640, 695, 336],
  ],
  coco: [
    [0, 0, 769, 1010],
    [860, 49, 493, 567],
    [769, 610, 766, 391],
  ],
  props: [
    [181, 2, 480, 469],
    [946, 10, 406, 480],
    [40, 487, 695, 529],
    [907, 524, 478, 463],
  ],
}))
  for (const [i, r] of rects.entries())
    await part(
      name,
      name === "props"
        ? ["pip", "egg", "board", "star"][i]
        : name + ["head", "body", "arm"][i],
      r,
    );

await out("momo", sheet("rig/momo").resize({ width: 760 }));
