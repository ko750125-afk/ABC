import { dialogue, type Mode, type Shot } from "./audio";
import { articulation } from "./visemes";
type Atlas = Record<string, HTMLImageElement>;
const ids = [
  "d6-shop", "d7-path",
  "d5-sprite-dog", "d5-sprite-duck", "d5-sprite-ox", "d5-sprite-octopus",
  "d4-sprite-ink",
  "d4-sprite-insect",
  "d4-sprite-net",
  "d4-sprite-nest",
  "d4-sprite-pin",
  "d3-sprite-sun",
  "d3-sprite-sock",
  "d3-sprite-pig",
  "d3-sprite-pan",
  "d3-sun",
  "d3-sock",
  "d3-pig",
  "d3-pan",
  "d2-sprite-tiger",
  "d2-sprite-tent",
  "d2-sprite-map",
  "d2-sprite-mat",
  "d2-tiger",
  "d2-tent",
  "d2-map",
  "d2-mat",
  "apple",
  "ant",
  "banana",
  "ball",
  "cat",
  "car",
  "mic",
  "bag",
  "writing",
  "momo",
  "ocean",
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
let cached: Promise<Atlas> | undefined;
export function atlas() {
  return (cached ??= loadArt().catch((e) => {
    cached = undefined;
    throw e;
  }));
}
async function loadArt() {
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
  const modern = !film && !song && mode !== "lesson";
  const beach = modern
    ? !["forest", "penA", "clearPath", "arrival"].includes(mode)
    : film || (!song && i >= 14);
  const bg =
    art[
      mode === "day02" && id.startsWith("d6") ? "d6-shop" : mode === "day02" && id.startsWith("d7") ? "d7-path" : mode === "storm" ? "ocean" : song ? "concert" : beach ? "beach" : "jungle"
    ];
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
    const nod = talking
      ? sin(8 * e) * emphasis * (modern ? 0.35 + open : 1)
      : 0;
    const asking =
      [
        "d2what",
        "d2look",
        "d2change",
        "d2read",
        "d3find",
        "d3read",
        "d3say",
        "d3pigIntro",
        "d7question", "d6ball", "d6apple",
        "askName",
        "testName",
        "teachName",
        "mixup",
        "walk",
        "name",
        "teachAsk",
      ].includes(id) ||
      turn ||
      id === "find" ||
      id === "peek" ||
      id === "what";
    const lift = talking ? emphasis : 0;
    const wave = modern
      ? !fox &&
        [
          "greet",
          "hi",
          "see",
          "farewell",
          "wait",
          "d2pip",
          "d2bye",
          "d2see",
          "d3hello",
          "d3bye", "d6hello", "d6here", "d6thanks", "d7bye",
        ].includes(id)
      : (!fox && talking && id !== "find") ||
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
    if (modern) pose = talking ? articulation(id, e, open) : 0;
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
  if (modern) {
    const speech = articulation(id, e, open);
    function pip(x: number, y: number, w: number, angle = 0) {
      g.save();
      g.translate(x, y + sin(t * 7) * 10);
      g.rotate(angle + 0.06 * sin(t * 6));
      g.scale(w / 480, w / 480);
      // Keep wings and chest fixed while the lower beak opens.
      const gap =
        bird && speech !== 0 ? 16 + 73 * (speech === 5 ? 0.24 : open) : 13;
      g.drawImage(art.pip, -240, -225);
      g.save();
      g.beginPath();
      g.ellipse(21, 17, 35, 55, 0, 0, PI * 2);
      g.clip();
      g.drawImage(art.pip, 228, 201, 69, 87, -12, -24, 69, gap);
      g.drawImage(art.pip, 228, 288, 69, 47, -12, -24 + gap, 69, 140 - gap);
      g.restore();
      g.restore();
    }
    function kitten(x: number, y: number, w: number) {
      g.save();
      g.translate(x, y);
      g.scale(w / 508, w / 508);
      // The tuft pivots from the base, independently of the kitten.
      g.save();
      g.beginPath();
      g.moveTo(72, 130);
      g.lineTo(90, 22);
      g.lineTo(138, -75);
      g.lineTo(249, -75);
      g.lineTo(249, 135);
      g.closePath();
      g.clip();
      g.translate(116, 120);
      g.rotate(0.105 * sin(t * 6));
      g.drawImage(art.cat, -370, -374);
      g.restore();
      g.beginPath();
      g.moveTo(-254, -254);
      g.lineTo(254, -254);
      g.lineTo(254, -75);
      g.lineTo(138, -75);
      g.lineTo(90, 22);
      g.lineTo(72, 130);
      g.lineTo(254, 130);
      g.lineTo(254, 254);
      g.lineTo(-254, 254);
      g.closePath();
      g.clip();
      g.drawImage(art.cat, -254, -254);
      g.restore();
    }
    function title(word: string, y: number, size = 88, hot = false) {
      g.save();
      g.textAlign = "center";
      g.font = "1000 " + size + 'px "Nunito Variable",sans-serif';
      g.lineJoin = "round";
      g.lineWidth = 14;
      g.strokeStyle = "#183274";
      g.fillStyle = "#fff";
      g.strokeText(word, 600, y);
      g.fillText(word, 600, y);
      if (hot) {
        g.fillStyle = "#ffde42";
        g.textAlign = "left";
        g.fillText(word[0], 600 - g.measureText(word).width / 2, y);
      }
      g.restore();
    }
    const pop = (x: number) => sin(PI * Math.min(1, Math.max(0, x)));
    const lift = voice === "c" ? emphasis : 0;
    const bob = sin(t * 3) * 6;
    if (mode === "coach") {
      if (bird) pip(600, 344, 480 + 36 * emphasis);
      else actor(voice === "l", 600, 510, voice === "l" ? 1.22 : 1.02);
      return;
    }
    if (mode === "day02") {
      const name = ["d6ball", "d6ballP"].includes(id) ? "ball"
        : id === "d6apple" ? "apple"
        : id === "d6cat" ? "cat"
        : id === "d6mat" ? "d2-sprite-mat"
        : id === "d6map" ? "d2-sprite-map"
        : ["d5dog", "d5puppy", "d5Dintro"].includes(id) ? "d5-sprite-dog"
        : ["d5duck"].includes(id) ? "d5-sprite-duck"
        : ["d5ox", "d5Ointro"].includes(id) ? "d5-sprite-ox"
        : ["d5octopus"].includes(id) ? "d5-sprite-octopus"
        : ["d4ink", "d4inkIntro", "d4Iteach"].includes(id)
        ? "d4-sprite-ink"
        : ["d4insect", "d4look"].includes(id)
          ? "d4-sprite-insect"
          : ["d4net", "d4Nintro"].includes(id)
            ? "d4-sprite-net"
            : id === "d4nest"
              ? "d4-sprite-nest"
              : ["d4pin", "d4pinExplain", "d4pinBlend", "d4vI"].includes(id)
                ? "d4-sprite-pin"
                : ["d4pan", "d4panBlend", "d4vA", "d4read"].includes(id)
                  ? "d3-sprite-pan"
                  : [
                        "d4question",
                        "d4guess",
                        "d4yes",
                        "d4no",
                        "d4ask",
                      ].includes(id)
                    ? "cat"
                    : ["d3sun", "d3seeSun"].includes(id)
                      ? "d3-sprite-sun"
                      : ["d3sock", "d3find", "d3teachS"].includes(id)
                        ? "d3-sprite-sock"
                        : [
                              "d3pig",
                              "d3oh",
                              "d3seePig",
                              "d3pigIntro",
                              "d3say",
                            ].includes(id)
                          ? "d3-sprite-pig"
                          : ["d3pan", "d3teachP"].includes(id)
                            ? "d3-sprite-pan"
                            : [
                                  "d3map",
                                  "d3read",
                                  "d3start",
                                  "d3finish",
                                ].includes(id)
                              ? "d2-sprite-map"
                              : id.startsWith("d2tiger") || id === "d2find"
                                ? "d2-sprite-tiger"
                                : id === "d2tent" ||
                                    id === "d2look" ||
                                    id === "d2teachT"
                                  ? "d2-sprite-tent"
                                  : id === "d2map" || id === "d2end"
                                    ? "d2-sprite-map"
                                    : id === "d2mat" || id === "d2teachM"
                                      ? "d2-sprite-mat"
                                      : id === "d2cat" ||
                                          [
                                            "blendK",
                                            "blendA",
                                            "blendT",
                                            "blendCat",
                                          ].includes(id) ||
                                          id === "d2catword"
                                        ? "cat"
                                        : [
                                              "blendM",
                                              "blendA2",
                                              "blendT2",
                                              "blendMat",
                                            ].includes(id) || id === "d2matword"
                                          ? "d2-sprite-mat"
                                          : "momo";
      const enter = ease(e / 0.7),
        jump = sin(PI * Math.min(1, Math.max(0, e / 1.1)));
      actor(true, 220, 480, 0.86);
      actor(false, 975, 480, 0.81);
      if (id === "d4inkIntro" || id === "d4Nintro") {
        sprite(
          id === "d4inkIntro" ? "d4-sprite-ink" : "d4-sprite-net",
          515,
          410,
          220,
          0.03 * sin(t * 4),
        );
        sprite(
          id === "d4inkIntro" ? "d4-sprite-insect" : "d4-sprite-nest",
          695,
          410 - 15 * Math.abs(sin(t * 4)),
          220,
          -0.03 * sin(t * 4),
        );
      } else if (id !== "d3pigIntro")
        sprite(
          name,
          600,
          404 - 45 * jump + 8 * sin(t * 3),
          300 + 70 * enter + 24 * open,
          0.035 * sin(t * 4),
        );
      if (
        [
          "d2pip",
          "d2find",
          "d2bye",
          "d3pip",
          "d3oh",
          "d3byeP",
          "d4look",
          "d4guess",
          "d4yesP",
          "d4noP",
          "d6helloP", "d6ballP", "d6thanksP", "d7byeP",
          "d4byeP", "d5look", "d5puppy", "d5wow", "d5byeP",
        ].includes(id)
      )
        pip(610, 235 - 45 * jump, 230 + open * 30, 0.15 * sin(t * 7));
      if (["d5D", "d5O", "d5dog", "d5duck", "d5ox", "d5octopus", "d4I", "d4N", "d4ink", "d4insect", "d4net", "d4nest"].includes(id))
        title(
          (
            {
              d5D: "D d", d5O: "O o", d5dog: "dog", d5duck: "duck", d5ox: "ox", d5octopus: "octopus",
              d4I: "I i",
              d4N: "N n",
              d4ink: "ink",
              d4insect: "insect",
              d4net: "net",
              d4nest: "nest",
            } as Record<string, string>
          )[id],
          110,
          82,
        );
      if (["d3S", "d3P", "d3sun", "d3sock", "d3pig", "d3pan"].includes(id))
        title(
          (
            {
              d3S: "S s",
              d3P: "P p",
              d3sun: "sun",
              d3sock: "sock",
              d3pig: "pig",
              d3pan: "pan",
            } as Record<string, string>
          )[id],
          110,
          82,
        );
      if (["d2T", "d2M", "d2catword", "d2matword"].includes(id))
        title(
          id === "d2T"
            ? "T t"
            : id === "d2M"
              ? "M m"
              : id === "d2catword"
                ? "cat"
                : "mat",
          119,
          90,
        );
      return;
    }
    const one = [
      "penA",
      "clearPath",
      "storm",
      "homecoming",
      "cliffhanger",
    ].includes(mode);
    if (mode !== "answer")
      actor(true, one ? 263 : 221, 486 + 46 * lift, 0.93 - 0.12 * lift);
    if (!one) {
      const enter = mode === "arrival" ? ease((t - 4.7) / 1.14) : 1;
      actor(
        false,
        1440 - 469 * enter - 26 * lift,
        482 + 28 * sin(t * 14) * sin(PI * enter),
        0.81 + 0.14 * lift,
      );
    }
    if (mode === "arrival") {
      const b = ease((t - 3.2) / 1.58),
        hop = pop((t - 3.85) / 1.3);
      sprite(
        "ball",
        574 + 209 * b,
        492 - 354 * sin(PI * b) - 55 * hop,
        151 + 42 * b,
        t * 3 * (1 - b) + b * 11,
      );
      sprite(
        "egg",
        554 + 8 * sin(t * 22) * (1 - b),
        524,
        196,
        0.15 * sin(t * 17) * (1 - b),
      );
      pip(819 + 112 * hop - 134 * b, 310 - 104 * hop + 32 * b, 205, 1.6 * hop);
      if (id === "greet" || id === "hi")
        title(id === "hi" ? "Hi!" : "Hello!", 140);
    } else if (mode === "forest" || mode === "clearPath") {
      const roll = mode === "clearPath" ? ease((e - 0.4) / 2) : 0;
      const walk = mode === "clearPath" ? 1 : ease(t / 4);
      const x = 420 + 184 * walk + 14 * sin(t * 5),
        step = Math.abs(sin(t * 9)) * 10;
      const reveal = mode === "clearPath" ? 1 : ease((t - 2.6) / 1.1);
      sprite(
        "ant",
        x,
        528 - step,
        165 + reveal * 83 + (id === "ant" || id === "a2" ? 50 * emphasis : 0),
        0.06 * sin(t * 10),
      );
      sprite(
        "apple",
        x + 820 * roll,
        438 -
          reveal * 123 +
          200 * ease(roll * 4) -
          step -
          50 * Math.abs(sin(roll * PI * 3)),
        347 - 70 * reveal + (id === "apple" || id === "a1" ? 45 * emphasis : 0),
        sin(t * 6) * 0.09 + roll * 8,
      );
    } else if (mode === "penA") {
      sprite("writing", 815, 340, 671, -0.03);
    } else if (mode === "fruit" || mode === "lips") {
      const run = id === "mixup" ? ease((e - 0.38) / 2) : 0;
      const x = 475 + 284 * run,
        jump = Math.abs(sin(t * 10)) * 62 * sin(PI * run);
      sprite(
        "ball",
        488,
        521 - 128 * Math.abs(sin(t * 3)) * Number(id === "b1" || id === "ball"),
        219,
        t * 0.55,
      );
      pip(x, 269 + 119 * run - jump, 230 + 43 * run, 0.21 * run);
      const reach = id === "mixup" ? ease(e / 0.51) : 0;
      sprite(
        "banana",
        733 + (x - 733) * reach,
        492 -
          125 * reach -
          jump -
          68 * Number(id === "b2" || id === "banana") * emphasis,
        221,
        -0.32 + 0.42 * sin(t * 4),
      );
    } else if (
      mode === "road" ||
      mode === "meetCat" ||
      mode === "answer" ||
      mode === "interview" ||
      mode === "finalAsk"
    ) {
      const road = mode === "road",
        knock = id === "knock";
      const x = road ? -240 + 848 * ease(t / 2) : 597;
      const peek = road ? ease((t - 6.9) / 0.65) : 1;
      if (road || knock) {
        g.save();
        g.beginPath();
        g.rect(0, 0, 1200, 517);
        g.clip();
        if (peek < 1) {
          g.save();
          g.translate(x + 104, 454);
          g.rotate(0.2 * sin(5 * t));
          g.drawImage(art.cat, 345, 177, 147, 190, -21, -111, 91, 118);
          g.restore();
        }
        kitten(
          x - 26,
          644 - 317 * peek + bob - 35 * Number(knock) * Math.abs(sin(t * 9)),
          257 + (id === "cat" ? 45 * emphasis : 0),
        );
        g.restore();
        sprite(
          "car",
          x,
          496 + bob,
          509 + (id === "car" ? 40 * emphasis : 0),
          0.04 * sin(t * 9) * Number(t < 2.4),
        );
      } else {
        if (mode === "answer") {
          kitten(368, 432 + bob, 397);
          title("I’m Coco!", 138, 72);
        } else pip(565, 364, bird ? 349 : 264);
        if (mode !== "finalAsk")
          sprite("mic", 763 - 77 * ease(e * 1.2), 520 + bob, 210, -0.41);
      }
    } else if (mode === "storm") {
      const sweep = ease((t - 1) / 2.7);
      sprite(
        "bag",
        505 + 840 * sweep,
        433 - 190 * sin(PI * sweep),
        312,
        sweep * 6,
      );
      for (const [n, key] of ["ball", "apple", "car"].entries())
        sprite(
          key,
          570 + (n - 1) * 172 * ease(sweep * 2),
          355 - 189 * sin(PI * sweep) + 180 * sweep,
          131,
          sweep * 6 + n,
        );
      pip(937, 355 - 129 * pop((t - 2.65) / 1.6), 230);
    } else if (mode === "homecoming") {
      const come = ease(t / 3.9);
      kitten(
        1012 - 200 * come,
        413 - 67 * Math.abs(sin(t * 5)),
        300 + 132 * come,
      );
      sprite(
        "ball",
        475 + 175 * ease(t / 1.6),
        515 - 237 * pop(t / 1.6),
        184,
        7 * ease(t / 1.6),
      );
    } else if (mode === "goodbye") {
      pip(605, 267, bird ? 302 : 196, 0.18 * sin(t * 7));
      sprite(
        "egg",
        600,
        523,
        230,
        0.21 * sin(t * 17) * Number(id === "tapEgg"),
      );
      if (id === "farewell" || id === "see")
        title(id === "see" ? "See you!" : "Bye!", 109, 83);
    } else if (mode === "cliffhanger") {
      sprite("momo", 924, 393 + bob, 412, 0.06 * sin(t * 5));
      title("c a _", 226 + 23 * sin(t * 3), 139, true);
    }
    if (["forest", "lips", "road"].includes(mode)) {
      const word = ["apple", "ant", "ball", "banana", "car", "cat"].includes(
        id,
      );
      const onset: Record<string, number> = {
        apple: 0.23,
        ant: 0.12,
        ball: 0.12,
        banana: 0.13,
        car: 0.29,
        cat: 0.24,
      };
      if (word)
        title(
          id,
          117,
          85 + 18 * pop((e - onset[id] + 0.08) / 0.34),
          e >= onset[id] - 0.07 && e < onset[id] + 0.24,
        );
      else if (
        id.startsWith("letter") ||
        id.startsWith("sound") ||
        id === "pair"
      )
        title(
          mode === "forest" ? "A a" : mode === "road" ? "C c" : "B b",
          129,
          114 + 12 * open,
        );
    }
    if (turn) title(String(Math.max(1, Math.ceil(duration - e))), 118, 99);
    return;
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
