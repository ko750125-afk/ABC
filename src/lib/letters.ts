// Print handwriting, 300-unit square. Cap line 45, midline 125, baseline 225.
const oval = "M150 45C49 45 49 225 150 225C251 225 251 45 150 45";
const round = "M197 146C178 107 95 118 99 178C101 238 177 236 197 198";
const dot = "M150 82l0 1";
export const letters: Record<string, string[]> = {
  A: ["M150 45L55 225", "M150 45L245 225", "M98 145H202"],
  a: [round, "M197 125V225"],
  B: [
    "M93 45V225",
    "M93 45H149C228 45 227 130 149 130H93",
    "M93 130H157C246 130 247 225 157 225H93",
  ],
  b: [
    "M102 45V225",
    "M102 151C124 108 203 116 202 174C201 232 132 240 102 201",
  ],
  C: ["M221 78C180 14 68 42 73 138C78 237 178 252 223 192"],
  c: ["M194 140C160 108 98 128 101 178C103 226 161 242 195 208"],
  D: ["M89 45V225", "M89 45H129C256 45 256 225 129 225H89"],
  d: [round, "M197 45V225"],
  E: ["M95 45V225", "M95 45H213", "M95 132H194", "M95 225H213"],
  e: ["M102 171H200C197 111 102 104 102 175C102 223 160 242 194 208"],
  F: ["M95 45V225", "M95 45H213", "M95 132H194"],
  f: ["M189 54C166 32 131 44 131 88V225", "M95 125H184"],
  G: ["M219 78C175 14 68 45 72 137C75 233 179 248 220 201V149", "M154 149H220"],
  g: [round, "M197 125V232Q197 301 108 267"],
  H: ["M82 45V225", "M218 45V225", "M82 133H218"],
  h: ["M106 45V225", "M106 162C117 116 196 108 196 162V225"],
  I: ["M150 45V225", "M96 45H204", "M96 225H204"],
  i: ["M150 125V225", dot],
  J: ["M193 45V176C193 239 96 246 90 180", "M121 45H234"],
  j: ["M160 125V238Q160 290 107 270", "M160 82l0 1"],
  K: ["M92 45V225", "M210 45L92 150", "M142 106L222 225"],
  k: ["M105 45V225", "M196 125L105 192", "M146 162L201 225"],
  L: ["M95 45V225H213"],
  l: ["M150 45V225"],
  M: ["M60 45V225", "M60 45L150 174L240 45", "M240 45V225"],
  m: [
    "M70 125V225",
    "M70 156C83 113 150 113 150 158V225",
    "M150 156C163 113 230 113 230 158V225",
  ],
  N: ["M82 45V225", "M82 45L218 225", "M218 45V225"],
  n: ["M106 125V225", "M106 162C117 116 196 108 196 162V225"],
  O: [oval],
  o: ["M150 125C82 125 82 225 150 225C218 225 218 125 150 125"],
  P: ["M93 45V225", "M93 45H157C239 45 239 141 157 141H93"],
  p: [
    "M102 125V275",
    "M102 151C124 108 203 116 202 174C201 232 132 240 102 201",
  ],
  Q: [oval, "M170 175L235 242"],
  q: [round, "M197 125V275"],
  R: ["M93 45V225", "M93 45H157C239 45 239 141 157 141H93", "M151 141L222 225"],
  r: ["M117 125V225", "M117 165Q136 116 188 126"],
  S: [
    "M214 70C177 24 84 40 87 90C90 140 218 122 216 177C214 235 121 239 82 197",
  ],
  s: [
    "M184 139C156 113 113 126 113 150C113 178 191 166 189 199C187 229 135 234 109 208",
  ],
  T: ["M69 45H231", "M150 45V225"],
  t: ["M143 73V195Q143 235 181 220", "M102 125H189"],
  U: ["M82 45V157C82 248 218 248 218 157V45"],
  u: ["M103 125V185C103 239 177 239 197 194", "M197 125V225"],
  V: ["M68 45L150 225L232 45"],
  v: ["M96 125L150 225L204 125"],
  W: ["M40 45L94 225L150 79L206 225L260 45"],
  w: ["M66 125L108 225L150 149L192 225L234 125"],
  X: ["M79 45L221 225", "M221 45L79 225"],
  x: ["M101 125L199 225", "M199 125L101 225"],
  Y: ["M73 45L150 136", "M227 45L150 136", "M150 136V225"],
  y: ["M95 125L150 225", "M204 125L122 275"],
  Z: ["M82 45H218L82 225H218"],
  z: ["M106 125H194L106 225H194"],
};
export const today = "AaBbCc";
export const alphabet = Object.keys(letters).join("");
export type Pt = { x: number; y: number };
export const distance = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
function resample(path: Pt[]) {
  const d = [0];
  for (let i = 1; i < path.length; i++)
    d.push(d[i - 1] + distance(path[i], path[i - 1]));
  const len = d.at(-1)!;
  let j = 1;
  const points = Array.from({ length: 33 }, (_, i) => {
    const s = (len * i) / 32;
    while (j < path.length - 1 && d[j] < s) j++;
    const a = path[j - 1],
      b = path[j],
      ratio = (s - d[j - 1]) / (d[j] - d[j - 1] || 1);
    return { x: a.x + ratio * (b.x - a.x), y: a.y + ratio * (b.y - a.y) };
  });
  return { points, len };
}
// Compare equal fractions of distance along each stroke, independent of hand speed.
export function judge(input: Pt[], target: Pt[]) {
  if (!input.length || distance(input[0], target[0]) > 37)
    return "숫자가 있는 점에서 시작해 봐!";
  const line = resample([...input, input.at(-1)!]),
    model = resample(target);
  if (model.len < 5)
    return line.len < 32 && distance(input.at(-1)!, target[0]) < 26
      ? ""
      : "점만 톡 찍어 봐!";
  if (
    distance(input.at(-1)!, target.at(-1)!) > 39 ||
    line.len < model.len * 0.6
  )
    return "선을 따라 끝까지 이어 봐!";
  const errors = model.points.map((pt, i) => distance(pt, line.points[i]));
  return line.len <= model.len * 1.88 &&
    Math.max(...errors) < 64 &&
    errors.filter((d) => d <= 34).length >= 25
    ? ""
    : "움직이는 점을 따라 천천히 써 봐!";
}


