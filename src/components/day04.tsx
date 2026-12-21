"use client";
import { useEffect, useState } from "react";
import { localDay } from "@/lib/progress";
import { Writing } from "./writing";

import { Vowels } from "./vowels";
import { Coach } from "./practice";
import day04lines from "@/lib/day04-lines.json";
import { unlock, effect } from "@/lib/audio";
type Task =
  | { kind: "story"; voice: string; title: string; art?: string }
  | { kind: "write"; letters: string }
  | { kind: "vowels" }
  | {
      kind: "choice";
      voice: string;
      answer: string;
      choices: string[];
      title: string;
      test?: boolean;
      text?: boolean;
      scene?: "cat" | "insect";
    }
  | { kind: "talk"; voice: string; title: string }
  | { kind: "pause" }
  | { kind: "finish" };
const seq: Task[] = [
  { kind: "story", voice: "d4start d4hello", title: "곤충 탐정이 되어 보자!" },
  {
    kind: "story",
    voice: "d4inkIntro d4ink d4insect d4Iteach d4I",
    title: "잉크 옆의 작은 친구",
  },
  {
    kind: "choice",
    voice: "d4ink",
    title: "들은 그림을 골라 줘!",
    answer: "ink",
    choices: ["ink", "insect"],
  },
  {
    kind: "choice",
    voice: "d4insect",
    title: "이번에는 무엇일까?",
    answer: "insect",
    choices: ["insect", "ink"],
  },
  { kind: "story", voice: "d4trace", title: "I와 i를 써 보자!" },
  { kind: "write", letters: "Ii" },
  { kind: "story", voice: "d4Nintro d4net d4nest d4N", title: "그물과 둥지" },
  {
    kind: "choice",
    voice: "d4net",
    title: "그물을 찾아 줘!",
    answer: "net",
    choices: ["net", "nest"],
  },
  {
    kind: "choice",
    voice: "d4nest",
    title: "어떤 그림일까?",
    answer: "nest",
    choices: ["nest", "net"],
  },
  { kind: "write", letters: "Nn" },
  { kind: "story", voice: "d4pause", title: "잠깐 쉬어도 좋아!" },
  { kind: "pause" },
  { kind: "story", voice: "d4ask d4question", title: "고양이일까?" },
  {
    kind: "choice",
    voice: "d4question",
    title: "고양이가 맞을까?",
    answer: "yes",
    choices: ["yes", "no"],
    text: true,
    scene: "cat",
  },
  {
    kind: "choice",
    voice: "d4question",
    title: "이번에는 고양이일까?",
    answer: "no",
    choices: ["yes", "no"],
    text: true,
    scene: "insect",
  },
  { kind: "talk", voice: "d4question", title: "Is it a cat? 물어봐!" },
  { kind: "talk", voice: "d4yes", title: "Yes, it is. 대답해 봐!" },
  { kind: "story", voice: "d4read d4pan", title: "가운데 글자를 바꿔 봐!" },
  { kind: "vowels" },
  { kind: "story", voice: "d4pinExplain d4pin", title: "새 단어가 나타났어!" },
  {
    kind: "choice",
    voice: "d4pin",
    title: "pin에 어울리는 그림을 골라 줘!",
    answer: "pin",
    choices: ["pin", "pan", "cat"],
  },
  {
    kind: "choice",
    voice: "d4ink",
    title: "혼자 해 보기 1 / 6",
    answer: "ink",
    choices: ["insect", "ink", "nest"],
    test: true,
  },
  {
    kind: "choice",
    voice: "d4insect",
    title: "혼자 해 보기 2 / 6",
    answer: "insect",
    choices: ["insect", "ink", "net"],
    test: true,
  },
  {
    kind: "choice",
    voice: "d4net",
    title: "혼자 해 보기 3 / 6",
    answer: "net",
    choices: ["nest", "net", "ink"],
    test: true,
  },
  {
    kind: "choice",
    voice: "d4nest",
    title: "혼자 해 보기 4 / 6",
    answer: "nest",
    choices: ["net", "nest", "insect"],
    test: true,
  },
  {
    kind: "choice",
    voice: "d4I",
    title: "I의 짝꿍 글자는?",
    answer: "i",
    choices: ["i", "n", "p"],
    test: true,
  },
  {
    kind: "choice",
    voice: "d4N",
    title: "N의 짝꿍 글자는?",
    answer: "n",
    choices: ["n", "i", "m"],
    test: true,
  },
  { kind: "story", voice: "d4end d4byeP d4bye", title: "멋진 꼬마 탐정!" },
  { kind: "finish" },
];
const label: Record<string, string> = {
  ink: "잉크",
  insect: "곤충",
  net: "그물",
  nest: "둥지",
  pan: "프라이팬",
  pin: "핀",
  cat: "고양이",
};
const key = "abc.island.day04.v1";
export function Day04({ exit }: { exit: () => void }) {
  const [index, setIndex] = useState(0),
    [ready, setReady] = useState(false),
    [line, setLine] = useState(""),
    [wrong, setWrong] = useState(false),
    [won, setWon] = useState(false),
    [replay, setReplay] = useState(0),
    [record, setRecord] = useState<boolean[]>([]);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const p = JSON.parse(localStorage.getItem(key) || "null");
        if (p && Number.isInteger(p.index) && seq[p.index]) {
          setIndex(p.index);
          setRecord(p.record || []);
        }
      } catch {}
    });
    return () => cancelAnimationFrame(id);
  }, []);
  const step = seq[index];
  function next(result?: boolean) {
    const v = result === undefined ? record : [...record, result];
    const n = Math.min(index + 1, seq.length - 1);
    setIndex(n);
    setRecord(v);
    setReady(false);
    setWrong(false);
    setWon(false);
    setReplay(0);
    try {
      const previous = JSON.parse(localStorage.getItem(key) || "null");
      const alreadyDone = !!previous?.done || previous?.index >= seq.length - 1;
      const completedAt = previous?.completedAt || (!alreadyDone && n === seq.length - 1 ? localDay() : "");
      localStorage.setItem(
        key,
        JSON.stringify({ version: 2, index: n, record: v, done: alreadyDone || n === seq.length - 1, ...(completedAt ? { completedAt } : {}) }),
      );
    } catch {}
    window.scrollTo(0, 0);
  }
  function startAgain() {
    setIndex(0);
    setRecord([]);
    try {
      const previous = JSON.parse(localStorage.getItem(key) || "null");
      if (previous?.done || previous?.index >= seq.length - 1) {
        localStorage.setItem(key, JSON.stringify({ version: 2, index: 0, record: [], done: true, ...(previous.completedAt ? { completedAt: previous.completedAt } : {}) }));
      } else localStorage.removeItem(key);
    } catch {}
  }
  const sound =
    step.kind === "story" || step.kind === "choice"
      ? step.voice
      : step.kind === "talk" && replay
        ? step.voice
        : "";
  return (
    <main className="lesson">
      <header>
        <button className="brand" onClick={exit}>
          <img src="/art/egg.webp" alt="" /> ABC 아일랜드
        </button>
        <button className="exit" onClick={exit}>
          모험 홈
        </button>
      </header>
      <div className="adventure">
        <div className="track">
          <span>DAY 04</span>
          <h1>곤충 탐정</h1>
          <b>
            {index + 1} / {seq.length}
          </b>
        </div>
        {step.kind === "vowels" ? (
          <Vowels key={index} done={() => next()} />
        ) : step.kind === "write" ? (
          <Writing key={index} pair={step.letters} exit={() => next()} />
        ) : step.kind === "pause" ? (
          <section className="panel practice">
            <img className="otherPic" src="/art/d2-map.webp" alt="보물 지도" />
            <h2>잠깐 쉬어 가자!</h2>
            <div className="choiceBar">
              <button onClick={exit}>쉬었다 할래</button>
              <button className="primary" onClick={() => next()}>
                계속할래
              </button>
            </div>
          </section>
        ) : step.kind === "finish" ? (
          <section className="panel practice">
            <img className="otherPic" src="/art/d4-insect.webp" alt="곤충" />
            <h2>DAY 04 모험 완료!</h2>
            <p>
              혼자 고른 문제 {record.filter(Boolean).length} / {record.length}
            </p>
            <div className="choiceBar">
              <button onClick={exit}>모험 홈</button>
              <button onClick={startAgain}>다시 하기</button>
            </div>
          </section>
        ) : (
          <section className="panel practice">
            <h2>{step.title}</h2>
            <div className="talkstage">
              {step.kind === "choice" && step.scene && (
                <img
                  className="otherPic"
                  src={
                    step.scene === "cat"
                      ? "/art/cat.webp"
                      : "/art/d4-insect.webp"
                  }
                  alt={step.scene === "cat" ? "고양이" : "곤충"}
                />
              )}
              {sound && (
                <div className={step.kind === "story" ? "day02-film" : "coach"}>
                  <Coach
                    cinematic={step.kind === "story"}
                    key={index + "-" + replay}
                    clip={sound}
                    onEnd={() => setReady(true)}
                    onLine={setLine}
                  />
                </div>
              )}
            </div>
            {step.kind === "story" && line in day04lines && (
              <p className="subtitle">
                {day04lines[line as keyof typeof day04lines].text}
              </p>
            )}
            {step.kind === "story" ? (
              <button
                disabled={!ready}
                className="primary"
                onClick={() => next()}
              >
                다음 모험
              </button>
            ) : step.kind === "talk" ? (
              <>
                <p>네 차례야! 먼저 말해 보고 친구의 목소리와 비교해 봐.</p>
                <div className="choiceBar">
                  <button
                    onClick={() => {
                      unlock();
                      setReplay(replay + 1);
                    }}
                  >
                    친구 목소리 듣기
                  </button>
                  <button className="primary" onClick={() => next()}>
                    말했어!
                  </button>
                </div>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    unlock();
                    setReady(false);
                    setReplay(replay + 1);
                  }}
                >
                  다시 듣기
                </button>
                <div className={"pick " + (step.scene ? "answers-speech" : "")}>
                  {step.choices.map((c) => (
                    <button
                      disabled={!ready || won}
                      key={c}
                      onClick={() => {
                        if (c === step.answer) {
                          effect();
                          setWon(true);
                        } else setWrong(true);
                      }}
                    >
                      {c.length === 1 || step.text ? (
                        c === "yes" ? (
                          "Yes, it is."
                        ) : c === "no" ? (
                          "No, it isn’t."
                        ) : (
                          c
                        )
                      ) : (
                        <img
                          src={
                            c === "cat"
                              ? "/art/quiz-cat.webp"
                              : c === "pan"
                                ? "/art/d3-quiz-pan.webp"
                                : c === "pin"
                                  ? "/art/d4-sprite-pin.webp"
                                  : "/art/" +
                                    (step.test ? "d4-quiz-" : "d4-") +
                                    c +
                                    ".webp"
                          }
                          alt={label[c]}
                        />
                      )}
                    </button>
                  ))}
                </div>
                <p role="status">
                  {won
                    ? "잘했어!"
                    : wrong
                      ? "다시 들어 보고 골라 봐!"
                      : "친구의 말을 듣고 골라 줘."}
                </p>
                {won && step.scene && (
                  <div className="coach">
                    <Coach clip={step.answer === "yes" ? "d4yes" : "d4no"} />
                  </div>
                )}
                {won && (
                  <button
                    className="primary"
                    onClick={() => next(step.test ? !wrong : undefined)}
                  >
                    다음
                  </button>
                )}
              </>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
