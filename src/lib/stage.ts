import { dialogue, type Mode, type Shot } from "./audio";
type Atlas = Record<string, HTMLImageElement>;
const ids = [
  "jungle",
  "beach",
  "concert",
  "egg",
  "star",
  "pip",
  ...["lumi", "coco"].flatMap((n) =>
    ["body", "arm", ...Array.from({ length: 7 }, (_, i) => "head" + i)].map(
      (p) => n + p,
    ),
  ),
];
export async function atlas() {
  const images: Atlas = {};
  await Promise.all(
    ids.map(async (id) => {
      const image = new Image();
      image.src = "/art/" + id + ".webp";
      await image.decode();
      images[id] = image;
    }),
  );
  return images;
}
const { sin, cos, PI } = Math;
const ease = (x: number) => 0.5 - 0.5 * cos(PI * Math.max(0, Math.min(1, x)));
export function draw(
  canvas: HTMLCanvasElement,
  art: Atlas,
  mode: Mode,
  s: Shot,
) {
  const g = canvas.getContext("2d")!;
  const {
    time: t,
    elapsed: e,
    open,
    index: i,
    cue: { id, duration },
  } = s;
  const voice = dialogue(id)?.who;
  const song = mode === "song",
    film = mode === "film",
    dance = song && i > 0;
  const turn = id === "wait",
    beat = sin((e * PI) / 0.6),
    pulse = Math.abs(beat);
  const emphasis = ease(e * 3.4) * ease((duration - e) * 3);
  const lesson = !song && !film,
    english = lesson && voice === "c",
    bird = voice === "p" || voice === "b";
  const beach = film || (!song && i >= 14);
  const bg = art[song ? "concert" : beach ? "beach" : "jungle"];
  const zoom =
    1.05 + 0.035 * sin(t * 0.48) + (lesson && bird ? 0.22 * emphasis : 0);
  g.setTransform(canvas.width / 1200, 0, 0, canvas.height / 675, 0, 0);
  g.drawImage(
    bg,
    600 - 600 * zoom + 12 * sin(t * 0.65),
    337 - 338 * zoom,
    1200 * zoom,
    676 * zoom,
  );
  function sprite(name: string, x: number, y: number, w: number, angle = 0) {
    const im = art[name],
      h = (w * im.height) / im.width;
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.drawImage(im, -w / 2, -h / 2, w, h);
    g.restore();
  }
  function actor(fox: boolean, x: number, y: number, size: number) {
    const talking = voice === (fox ? "l" : "c"),
      phase = t * 2.8 + (fox ? 1 : 3);
    const name = fox ? "lumi" : "coco",
      side = fox ? 1 : -1;
    const nod = talking ? sin(8 * e) * emphasis : 0;
    const asking = turn || id === "find" || id === "peek" || id === "what";
    const lift = talking ? emphasis : 0;
    const wave =
      (!fox && talking && id !== "find") ||
      id === "wave" ||
      id === "part" ||
      id === "with";
    const jump = dance
      ? pulse * 42
      : id === "pop" || id === "reveal"
        ? sin(PI * Math.min(1, e / 0.7)) * 66
        : 0;
    g.save();
    g.translate(
      x + sin(phase * 0.5) * 8 + (dance ? beat * 49 * side : 0),
      y + sin(phase) * 5 - jump - 15 * lift,
    );
    g.rotate(
      (dance ? 0.105 * beat * side : 0.025 * sin(phase)) +
        side * (asking ? 0.07 * emphasis : 0) +
        (id === "peek" ? 0.2 * emphasis : 0),
    );
    g.scale(size, size);
    // Shoulder pivots. Mirror the local shoulder axis, not the whole actor.
    for (const dir of [-1, 1]) {
      const outer = dir === -side;
      const rest = 1.47 + 0.076 * sin(phase + dir);
      const goal =
        wave && outer
          ? -0.545 + 0.32 * sin(e * 12)
          : asking && outer
            ? -0.24
            : !outer
              ? 0.13 + 0.2 * sin(e * 5)
              : 0.82;
      const amount =
        wave || asking ? emphasis : lift * (0.78 + 0.22 * sin(e * 4.3));
      const a = dance
        ? -0.05 + dir * 0.73 * beat
        : rest + (goal - rest) * amount;
      g.save();
      g.translate(dir * (fox ? 105 : 93), fox ? 91 : 67);
      g.scale(dir, 1);
      g.rotate(a);
      g.drawImage(
        art[name + "arm"],
        -53,
        -75,
        fox ? 311 : 332,
        fox ? 150 : 170,
      );
      g.restore();
    }
    g.drawImage(
      art[name + "body"],
      -145,
      fox ? -56 : -41,
      290,
      fox ? 304 : 334,
    );
    g.translate(side * 14 * lift, 11 + nod * 6 - 5 * open * Number(talking));
    g.rotate(
      (asking ? 0.19 * side * emphasis : 0.048 * sin(phase * 0.88)) -
        0.062 * nod +
        side * 0.06 * lift,
    );
    const blink = (t + (fox ? 0.7 : 1.96)) % 3.21 < 0.112;
    const rounded =
      !fox && id.toLowerCase().includes("hello") && e > duration * 0.29;
    let pose =
      !talking || open < 0.05
        ? 0
        : open < 0.18
          ? 5
          : rounded
            ? 4
            : open < 0.38
              ? 1
              : open < 0.78
                ? 2
                : 3;
    if (blink && (!talking || open < 0.25)) pose = 6;
    const w = fox ? 451 : 390,
      h = (w * art[name + "head0"].height) / art[name + "head0"].width;
    g.drawImage(
      art[name + "head" + pose],
      -w / 2 + (fox ? -8 : 0),
      56 - h,
      w,
      h,
    );
    g.restore();
  }
  if (song) {
    actor(true, 300, 485, 0.96);
    actor(false, 900, 478, 0.91);
  } else if (film) {
    const leave = i === 10 || i === 11 || i === 12 || i >= 16;
    const x =
      i === 0
        ? 310
        : i === 1
          ? 310 - 620 * ease(e)
          : i === 2
            ? 1600 - 820 * ease(e / 1.15)
            : i === 10
              ? 795 + 300 * ease(e / 1.8)
              : i === 11
                ? 1095 + 440 * ease(e / 1.3)
                : i === 12
                  ? 1550
                  : i === 13
                    ? 1540 - 750 * ease(e)
                    : i === 17
                      ? 790 + 790 * ease(e / 1.7)
                      : 790;
    actor(i < 2, x, 488 + (leave ? 17 : 0) + Math.abs(sin(t * 7)) * -22, 1);
  } else {
    // Coco leaves after the child says goodbye, then returns on Pip's cue.
    const entrance =
      i < 3
        ? 0
        : i === 3
          ? ease((e - 1.15) / 1.28)
          : i === 20
            ? 1 - ease((e - 1.8) / 1.85)
            : i === 21
              ? ease((e - 0.26) / 1.38)
              : i === 25
                ? 1 - ease((e - 0.74) / 1.58)
                : i === 26
                  ? 0
                  : 1;
    const approach = sin(PI * entrance),
      listening = turn ? emphasis : 0;
    const investigate = id === "peek" ? emphasis : 0;
    const surprise = bird ? emphasis : 0;
    const foxEntrance = ease(t / 0.8);
    const focus = voice === "c" ? emphasis : 0;
    actor(
      true,
      345 -
        85 * entrance -
        68 * focus +
        119 * investigate +
        33 * listening -
        310 * (1 - foxEntrance),
      475 +
        47 * focus +
        53 * investigate +
        24 * surprise +
        165 * (1 - foxEntrance),
      1 - 0.13 * focus - 0.075 * surprise,
    );
    actor(
      false,
      1570 - 683 * entrance - 95 * focus - 30 * listening + 54 * surprise,
      492 + 30 * focus + approach * 24 * sin(11 * e),
      0.925 + 0.11 * focus - 0.07 * surprise,
    );
    if (english) {
      const word = dialogue(id)!.text;
      g.save();
      g.translate(465, 123);
      g.rotate(-0.075);
      g.scale(0.76 + emphasis * 0.24, 0.76 + emphasis * 0.24);
      g.font = '1000 92px "Nunito Variable", sans-serif';
      g.fillStyle = word === "Hello!" ? "#fff693" : "#fff";
      g.lineWidth = 15;
      g.lineJoin = "round";
      g.strokeStyle = word === "Hello!" ? "#09427f" : "#702aaa";
      g.textAlign = "center";
      g.strokeText(word, 0, 0);
      g.fillText(word, 0, 0);
      g.restore();
    }
  }
  if (!song && !film) {
    const wobble = ["pop", "peek", "again", "sleep", "later"].includes(id)
      ? 1
      : 0.17;
    const flash = ["again", "hello", "bye", "slowhello", "slowbye"].includes(id)
      ? emphasis
      : 0;
    const x =
      600 +
      (i < 3 ? 75 : i === 3 ? 75 * (1 - ease(e)) : 0) +
      sin(t * 20) * wobble * 7;
    const eggY =
      547 +
      sin(t * 3) * 5 -
      36 * flash +
      (id === "start" ? 290 * (1 - ease((e - duration + 0.85) / 0.85)) : 0) -
      (id === "pop" ? 136 * sin(PI * Math.min(1, e / 0.72)) : 0);
    if (id === "sleep") {
      g.save();
      g.font = '900 47px "Nunito Variable"';
      g.strokeStyle = "#24458b";
      g.lineWidth = 7;
      g.fillStyle = "white";
      for (let k = 0; k < 3; k++) {
        const p = (e * 0.59 + k / 3) % 1;
        g.globalAlpha = sin(PI * p);
        g.strokeText("z", 642 + 94 * p, 420 - 95 * p);
        g.fillText("z", 642 + 94 * p, 420 - 95 * p);
      }
      g.restore();
    }
    const glow = g.createRadialGradient(x, eggY, 30, x, eggY, 210);
    glow.addColorStop(0, "rgba(255,249,125,.96)");
    glow.addColorStop(1, "rgba(255,196,33,0)");
    g.fillStyle = glow;
    g.fillRect(x - 210, eggY - 210, 420, 420);
    sprite(
      "egg",
      x,
      eggY,
      212 + 42 * flash + (id === "peek" ? 81 * emphasis : 0),
      0.16 * sin(t * 13) * wobble,
    );
  }
  // Pip hops out of hiding, flutters, then ducks out of sight.

  let px = song
      ? 600
      : i < 3
        ? 891
        : i === 3
          ? 891 - 286 * ease(e)
          : english
            ? 510
            : 605,
    py = song ? 469 : english ? 295 : 234;
  if (lesson && bird) {
    px += (600 - px) * emphasis;
    py += 40 * emphasis;
  }
  if (id === "start") py += 650 * (1 - ease((e - 0.9) / 0.64));
  if (film) {
    px = 330 + sin(2 * t) * 39;
    py =
      i === 0 || id === "find" || i === 12
        ? 895
        : id === "hide"
          ? 395 + 510 * ease(e / 0.56)
          : id === "reveal"
            ? 895 - 510 * ease(e / 0.62)
            : 395;
  }
  if (id === "pop") py -= 55 * sin(PI * Math.min(1, e / 0.72));
  if (id === "sleep") py += 110 * emphasis;
  const flutter = sin(t * 6.5);
  g.save();
  g.translate(px + flutter * 14, py + 31 * flutter - 42 * open * Number(bird));
  g.rotate(0.13 * sin(t * 5));
  const w =
    (song ? 241 : film ? 285 : 164) + (bird ? (film ? 65 : 143) * emphasis : 0);
  g.scale(w / 480, w / 480);
  const mouth = bird ? open : 0.05;
  // Beak hinges below the eyes while the lower body follows the jaw.
  const gap = 28 + 55 * mouth;
  g.drawImage(art.pip, 0, 0, 480, 210, -240, -225, 480, 210);
  g.drawImage(art.pip, 0, 210, 480, 80, -240, -15, 480, gap);
  g.drawImage(art.pip, 0, 290, 480, 179, -240, -15 + gap, 480, 179);
  g.restore();
  for (let n = 0; n < (song ? 32 : 12); n++) {
    const x = ((n * 271 + t * (23 + (n % 4) * 9)) % 1250) - 25,
      y = 680 - ((n * 151 + t * (song ? 119 : 40)) % 710);
    g.globalAlpha = 0.54 + 0.34 * sin(t * 3 + n);
    sprite("star", x, y, 8 + (n % 6) * 3, t + n);
  }
  g.globalAlpha = 1;
  if (turn || dance) {
    const step = turn ? Math.ceil(duration - e) : 0;
    g.font = '900 64px "Nunito Variable",sans-serif';
    g.textAlign = "center";
    g.lineWidth = 10;
    g.strokeStyle = "#422376";
    g.fillStyle = "#fff176";
    const word = turn
      ? song
        ? "Clap!"
        : String(Math.max(1, step))
      : dialogue(id)?.text || "";
    g.strokeText(word, 600, 102);
    g.fillText(word, 600, 102);
  }
}
