"use client";
import { useEffect, useState } from "react";
import { Writing } from "./writing";
import { Blend } from "./blend";
import { Coach } from "./practice";
import day02lines from "@/lib/day02-lines.json";
import { localDay } from "@/lib/progress";
import { unlock, effect } from "@/lib/audio";
type Task =
  | { kind: "story"; voice: string; title: string; art?: string }
  | { kind: "write"; letters: string }
  | { kind: "blend"; word: "cat" | "mat" }
  | {
      kind: "choice";
      voice: string;
      answer: string;
      choices: string[];
      title: string;
      test?: boolean;
    }
  | { kind: "talk"; voice: string; title: string }
  | { kind: "pause" }
  | { kind: "finish" };
const seq: Task[] = [
  { kind: "story", voice: "d2start", title: "사라진 T를 찾아라!", art: "momo" },
  { kind: "story", voice: "d2pip", title: "삐오와 다시 인사해!", art: "pip" },
  { kind: "talk", voice: "d2pip", title: "네 이름으로 인사해 봐!" },
  {
    kind: "story",
    voice: "d2look d2find d2tiger d2tent d2teachT d2T",
    title: "텐트 뒤에 누가 있지?",
    art: "d2-tiger",
  },
  {
    kind: "choice",
    voice: "d2tiger",
    title: "잘 듣고 골라 줘!",
    answer: "tiger",
    choices: ["tiger", "tent"],
  },
  {
    kind: "choice",
    voice: "d2tent",
    title: "이번엔 무엇일까?",
    answer: "tent",
    choices: ["tent", "tiger"],
  },
  { kind: "write", letters: "Tt" },
  {
    kind: "story",
    voice: "d2map d2mat d2teachM d2M",
    title: "보물 지도와 돗자리",
    art: "d2-map",
  },
  {
    kind: "choice",
    voice: "d2map",
    title: "잘 듣고 골라 줘!",
    answer: "map",
    choices: ["map", "mat"],
  },
  {
    kind: "choice",
    voice: "d2mat",
    title: "이번에는 무엇일까?",
    answer: "mat",
    choices: ["mat", "map"],
  },
  { kind: "write", letters: "Mm" },
  { kind: "pause" },
  {
    kind: "story",
    voice: "d2what d2cat d2read d2catword",
    title: "소리를 이어서 읽어 보자",
    art: "cat",
  },
  { kind: "blend", word: "cat" },
  {
    kind: "choice",
    voice: "d2catword",
    title: "cat의 마지막 소리는 어떤 글자일까?",
    answer: "t",
    choices: ["t", "m", "b"],
  },
  {
    kind: "story",
    voice: "d2change d2matword",
    title: "첫소리를 바꾸면?",
    art: "d2-mat",
  },
  { kind: "blend", word: "mat" },
  {
    kind: "choice",
    voice: "d2matword",
    title: "mat의 첫 글자를 골라 줘!",
    answer: "m",
    choices: ["t", "m", "c"],
  },
  { kind: "talk", voice: "d2what", title: "그림을 보고 물어봐! What’s this?" },
  { kind: "talk", voice: "d2cat", title: "이번엔 대답해 봐!" },
  {
    kind: "choice",
    voice: "d2tent",
    title: "혼자 해 보기 1 / 6",
    answer: "tent",
    choices: ["tiger", "tent", "map"],
    test: true,
  },
  {
    kind: "choice",
    voice: "d2tiger",
    title: "혼자 해 보기 2 / 6",
    answer: "tiger",
    choices: ["tent", "tiger", "mat"],
    test: true,
  },
  {
    kind: "choice",
    voice: "d2map",
    title: "혼자 해 보기 3 / 6",
    answer: "map",
    choices: ["map", "mat", "tent"],
    test: true,
  },
  {
    kind: "choice",
    voice: "d2mat",
    title: "혼자 해 보기 4 / 6",
    answer: "mat",
    choices: ["map", "mat", "tiger"],
    test: true,
  },
  {
    kind: "choice",
    voice: "d2T",
    title: "T의 짝꿍 글자는?",
    answer: "t",
    choices: ["m", "t", "a"],
    test: true,
  },
  {
    kind: "choice",
    voice: "d2M",
    title: "M의 짝꿍 글자는?",
    answer: "m",
    choices: ["t", "m", "c"],
    test: true,
  },
  {
    kind: "story",
    voice: "d2bye d2see d2end",
    title: "다음 모험에서 만나!",
    art: "d2-map",
  },
  { kind: "finish" },
];
const label: Record<string, string> = {
  tiger: "호랑이",
  tent: "텐트",
  map: "지도",
  mat: "돗자리",
};
const key = "abc.island.day02.v1";
export function Day02({ exit }: { exit: () => void }) {
  const [review, setReview] = useState<"cat" | "mat" | null>(null);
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
          setIndex(
            p.version === 2
              ? p.index
              : p.index >= 15
                ? p.index + 2
                : p.index >= 13
                  ? p.index + 1
                  : p.index,
          );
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
          <span>DAY 02</span>
          <h1>사라진 T</h1>
          <b>
            {index + 1} / {seq.length}
          </b>
        </div>
        {review ? (
          <Blend
            key={review}
            word={review}
            done={() => setReview(review === "cat" ? "mat" : null)}
          />
        ) : step.kind === "blend" ? (
          <Blend key={index} word={step.word} done={() => next()} />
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
            <img className="otherPic" src="/art/d2-tiger.webp" alt="호랑이" />
            <h2>DAY 02 모험 완료!</h2>
            <p>
              혼자 고른 문제 {record.filter(Boolean).length} / {record.length}
            </p>
            <div className="choiceBar">
              <button onClick={exit}>모험 홈</button>
              <button
                onClick={() => {
                  unlock();
                  setReview("cat");
                }}
              >
                cat·mat 다시 연습
              </button>
              <button onClick={startAgain}>다시 하기</button>
            </div>
          </section>
        ) : (
          <section className="panel practice">
            <h2>{step.title}</h2>
            <div className="talkstage">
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
            {step.kind === "story" && line in day02lines && (
              <p className="subtitle">
                {day02lines[line as keyof typeof day02lines].text}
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
                      {c.length === 1 ? (
                        c
                      ) : (
                        <img
                          src={
                            "/art/" +
                            (step.test ? "d2-quiz-" : "d2-") +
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
