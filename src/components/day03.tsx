"use client";
import { useEffect, useState } from "react";
import { Writing } from "./writing";

import { Coach } from "./practice";
import day03lines from "@/lib/day03-lines.json";
import { localDay } from "@/lib/progress";
import { unlock, effect } from "@/lib/audio";
type Task =
  | { kind: "story"; voice: string; title: string; art?: string }
  | { kind: "write"; letters: string }
  | {
      kind: "choice";
      voice: string;
      answer: string;
      choices: string[];
      title: string;
      test?: boolean;
      text?: boolean;
    }
  | { kind: "talk"; voice: string; title: string }
  | { kind: "pause" }
  | { kind: "finish" };
const seq: Task[] = [
  { kind: "story", voice: "d3start d3hello", title: "보물 지도를 펼쳐 봐!" },
  {
    kind: "choice",
    voice: "d3map",
    title: "지도라고 적힌 글자를 찾아 줘!",
    answer: "map",
    choices: ["map", "mat", "cat"],
    text: true,
  },
  {
    kind: "story",
    voice: "d3find d3sun d3sock d3teachS d3S",
    title: "햇님과 양말",
  },
  {
    kind: "choice",
    voice: "d3sun",
    title: "잘 듣고 찾아 봐!",
    answer: "sun",
    choices: ["sun", "sock"],
  },
  {
    kind: "choice",
    voice: "d3sock",
    title: "이번에는 무엇일까?",
    answer: "sock",
    choices: ["sock", "sun"],
  },
  { kind: "story", voice: "d3trace", title: "S와 s를 써 보자!" },
  { kind: "write", letters: "Ss" },
  {
    kind: "story",
    voice: "d3pigIntro d3pip d3pig d3pan d3teachP d3P",
    title: "풀숲 속 친구",
  },
  {
    kind: "choice",
    voice: "d3pig",
    title: "누가 숨어 있었을까?",
    answer: "pig",
    choices: ["pig", "pan"],
  },
  {
    kind: "choice",
    voice: "d3pan",
    title: "이번에는 무엇일까?",
    answer: "pan",
    choices: ["pan", "pig"],
  },
  { kind: "write", letters: "Pp" },
  { kind: "story", voice: "d3break", title: "잠깐 쉬어도 좋아!" },
  { kind: "pause" },
  { kind: "story", voice: "d3read", title: "지도를 영어로 읽어 봐!" },
  { kind: "talk", voice: "d3map", title: "map을 먼저 읽어 봐!" },
  {
    kind: "choice",
    voice: "d3read",
    title: "map에 어울리는 그림을 찾아 줘!",
    answer: "map",
    choices: ["mat", "map", "cat"],
  },
  { kind: "story", voice: "d3say d3seePig", title: "돼지를 찾았어!" },
  { kind: "talk", voice: "d3seePig", title: "I see a pig. 너도 말해 봐!" },
  {
    kind: "choice",
    voice: "d3sun",
    title: "혼자 해 보기 1 / 6",
    answer: "sun",
    choices: ["sun", "sock", "pig"],
    test: true,
  },
  {
    kind: "choice",
    voice: "d3sock",
    title: "혼자 해 보기 2 / 6",
    answer: "sock",
    choices: ["sock", "sun", "pan"],
    test: true,
  },
  {
    kind: "choice",
    voice: "d3pig",
    title: "혼자 해 보기 3 / 6",
    answer: "pig",
    choices: ["pig", "pan", "sun"],
    test: true,
  },
  {
    kind: "choice",
    voice: "d3pan",
    title: "혼자 해 보기 4 / 6",
    answer: "pan",
    choices: ["pan", "pig", "sock"],
    test: true,
  },
  {
    kind: "choice",
    voice: "d3S",
    title: "S의 짝꿍 글자는?",
    answer: "s",
    choices: ["p", "s", "m"],
    test: true,
  },
  {
    kind: "choice",
    voice: "d3P",
    title: "P의 짝꿍 글자는?",
    answer: "p",
    choices: ["s", "p", "t"],
    test: true,
  },
  {
    kind: "story",
    voice: "d3thanks d3finish d3byeP d3bye",
    title: "다음 보물도 찾아보자!",
  },
  { kind: "finish" },
];
const label: Record<string, string> = {
  sun: "태양",
  sock: "양말",
  pig: "돼지",
  pan: "프라이팬",
  map: "지도",
  mat: "돗자리",
  cat: "고양이",
};
const key = "abc.island.day03.v1";
export function Day03({ exit }: { exit: () => void }) {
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
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 2,
          index: n,
          record: v,
          ...(n === seq.length - 1 ? { completedAt: localDay() } : {}),
        }),
      );
    } catch {}
    window.scrollTo(0, 0);
  }
  function startAgain() {
    setIndex(0);
    setRecord([]);
    try {
      localStorage.removeItem(key);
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
          <span>DAY 03</span>
          <h1>보물 지도</h1>
          <b>
            {index + 1} / {seq.length}
          </b>
        </div>
        {step.kind === "write" ? (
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
            <img className="otherPic" src="/art/d3-pig.webp" alt="호랑이" />
            <h2>DAY 03 모험 완료!</h2>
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
              {step.kind === "talk" && step.voice === "d3seePig" && (
                <img className="otherPic" src="/art/d3-pig.webp" alt="돼지" />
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
            {step.kind === "story" && line in day03lines && (
              <p className="subtitle">
                {day03lines[line as keyof typeof day03lines].text}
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
                <div className="pick">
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
                        c
                      ) : (
                        <img
                          src={
                            c === "cat"
                              ? "/art/quiz-cat.webp"
                              : c === "map" || c === "mat"
                                ? "/art/d2-quiz-" + c + ".webp"
                                : "/art/" +
                                  (step.test ? "d3-quiz-" : "d3-") +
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
