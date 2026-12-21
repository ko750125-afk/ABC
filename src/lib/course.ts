import type lines from "./day-lines.json";
export type Voice = keyof typeof lines;
export const scenes = {
  arrival: ["oops", "greet", "intro", "hi", "respond", 4, "hi"],
  forest: [
    "walk",
    "a1",
    "a2",
    "showA",
    "letterA",
    "soundA",
    "apple",
    "ant",
    "pair",
  ],
  penA: ["trace"],
  clearPath: ["roll"],
  fruit: ["b1", "b2", "listenB", "bringBall", "mixup"],
  lips: ["namesBC", "letterB", "soundB", "ball", "banana"],
  road: ["drive", "c1", "c2", "namesBC", "letterC", "soundC", "car", "cat"],
  meetCat: ["knock", "name", "pipName", "teachName"],
  interview: ["teachAsk", "askName"],
  answer: ["myName"],
  storm: ["waveHit"],
  homecoming: ["back", "first"],
  challenge: ["test"],
  finalAsk: ["lastName", "testName"],
  goodbye: ["byeTalk", "farewell", "see", 4, "tapEgg"],
  cliffhanger: ["tomorrow"],
} satisfies Record<string, (Voice | number)[]>;
export type Scene = keyof typeof scenes;
export const words = ["apple", "ant", "ball", "banana", "car", "cat"] as const;
export type Word = (typeof words)[number];
export const labels = {
  apple: "사과",
  ant: "개미",
  ball: "공",
  banana: "바나나",
  car: "자동차",
  cat: "고양이",
};
export type Question = {
  kind: "picture" | "pair" | "initial" | "surf";
  voice: Voice;
  answer: string;
  choices: string[];
  guide?: Voice;
  test?: boolean;
};
export type Say = "introduce" | "ask" | "apple" | "ball" | "cat" | "solo";
export type Step =
  | Scene
  | Question
  | { write: string }
  | { say: Say }
  | "break"
  | "egg"
  | "check";
const pair = (letter: "A" | "B" | "C"): Question => ({
  kind: "pair",
  voice: ("letter" + letter) as Voice,
  answer: letter.toLowerCase(),
  choices: ["a", "b", "c"],
});
const initial = (voice: Word): Question => ({
  kind: "initial",
  voice,
  answer: voice[0],
  choices: ["a", "b", "c"],
});
function pic(answer: Word, voice: Voice = answer, full = false): Question {
  const options: Word[][] = [
    ["ant", "apple", "cat"],
    ["ball", "banana", "car"],
    ["cat", "car", "ball"],
  ];
  return {
    kind: "picture",
    answer,
    voice,
    choices: options[Math.floor(words.indexOf(answer) / 2)].slice(
      0,
      full ? 3 : 2,
    ),
  };
}
const surf = (answer: Word, voice: Voice, choices: Word[]): Question => ({
  kind: "surf",
  voice,
  answer,
  choices,
});
export function mix<T>(items: readonly T[]) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
export const chapter: Step[][] = [
  ["arrival"],
  [
    "forest",
    pair("A"),
    "penA",
    { write: "Aa" },
    { ...pic("apple"), guide: "whichPic" },
    pic("ant"),
    "clearPath",
  ],
  [
    "fruit",
    pic("ball", "bringBall"),
    pic("banana", "bringBanana"),
    "lips",
    pair("B"),
    { write: "Bb" },
    pic("banana"),
    pic("ball"),
  ],
  [
    "road",
    pair("C"),
    { write: "Cc" },
    pic("car"),
    pic("cat"),
    { ...initial("cat"), guide: "initial" },
    "break",
  ],
  ["meetCat", { say: "introduce" }, "interview", { say: "ask" }, "answer"],
  [
    "storm",
    surf("ball", "getBall", ["ball", "banana", "cat"]),
    surf("apple", "getApple", ["apple", "car", "ant"]),
    surf("car", "getCar", ["banana", "cat", "car"]),
    "homecoming",
    { say: "apple" },
    { say: "ball" },
    { say: "cat" },
  ],
  ["challenge", "check", "finalAsk", { say: "solo" }],
  ["goodbye", "egg", "cliffhanger"],
];
export function assessment() {
  const quiz = [
    ...mix(words).map((w) => pic(w, w, true)),
    ...mix([pair("A"), pair("B"), pair("C")]),
    ...mix([initial("apple"), initial("ball"), initial("cat")]),
  ];
  return quiz.map((q, i) => ({
    ...q,
    test: true,
    guide:
      i === 6 ? ("pair" as const) : i === 9 ? ("initial" as const) : undefined,
  }));
}
export const marks = ["혼자 말했어요", "듣고 말했어요", "다음에 해 볼래요"];
export type Result = {
  kind: Question["kind"];
  voice: Voice;
  first: boolean;
  retried?: boolean;
};
export type RecordDay = {
  position: number;
  step: number;
  date: string;
  answers: Result[];
  spoken: Partial<Record<Say, number>>;
  queue: Question[];
  prior?: string;
  order?: string[];
};
export const fresh: RecordDay = {
  position: 0,
  step: 0,
  date: "",
  answers: [],
  spoken: {},
  queue: [],
};
export const storageKey = "abc.island.day01.v2";
export function readDay() {
  try {
    const val = JSON.parse(
      localStorage.getItem(storageKey) || "null",
    ) as RecordDay;
    if (
      val &&
      chapter[val.position]?.[val.step] &&
      Array.isArray(val.answers) &&
      Array.isArray(val.queue) &&
      val.spoken
    )
      return val;
  } catch {}
  return fresh;
}
