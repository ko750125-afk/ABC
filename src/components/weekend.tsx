"use client";
import { useEffect, useState } from "react";
import { Coach } from "./practice";
import { Blend } from "./blend";
import { effect, unlock } from "@/lib/audio";
import { localDay } from "@/lib/progress";
import lines from "@/lib/weekend-lines.json";

type Task =
  | { kind: "story"; title: string; clip: string }
  | { kind: "speak"; title: string; clip: string }
  | { kind: "seller" }
  | { kind: "customer" }
  | {
      kind: "choice";
      title: string;
      clip: string;
      answer: string;
      choices: string[];
      picture?: boolean;
      test?: boolean;
    }
  | { kind: "read"; word: "cat" | "map" | "cap"; clip: string }
  | { kind: "blendCap" }
  | { kind: "pause" }
  | { kind: "finish" };

const day06: Task[] = [
  {
    kind: "story",
    title: "섬에 가게가 생겼어!",
    clip: "d6start d6hello d6helloP",
  },
  { kind: "story", title: "공을 부탁해 볼까?", clip: "d6ask d6ball" },
  {
    kind: "story",
    title: "물건을 주고 고마움을 말해",
    clip: "d6give d6ballP d6here d6thanksP d6welcome",
  },
  { kind: "story", title: "네 차례야!", clip: "d6practice" },
  { kind: "speak", title: "공을 부탁해 봐! · A ball, please.", clip: "d6ball" },
  { kind: "speak", title: "물건을 건네줘! · Here you are.", clip: "d6here" },
  { kind: "speak", title: "고마워! · Thank you!", clip: "d6thanks" },
  { kind: "story", title: "이번엔 네가 가게 주인!", clip: "d6switch" },
  { kind: "seller" },
  { kind: "story", title: "손님이 되어 볼까?", clip: "d6customer" },
  { kind: "customer" },
  { kind: "story", title: "잠깐 쉬어도 좋아!", clip: "d6break" },
  { kind: "pause" },
  { kind: "story", title: "이번에는 글자 카드야!", clip: "d6read" },
  {
    kind: "choice",
    title: "들은 단어의 글자를 골라 줘!",
    clip: "d6cat",
    answer: "cat",
    choices: ["cat", "mat", "map"],
  },
  {
    kind: "choice",
    title: "이번에는 어떤 글자일까?",
    clip: "d6mat",
    answer: "mat",
    choices: ["map", "cat", "mat"],
  },
  {
    kind: "choice",
    title: "마지막 글자 카드!",
    clip: "d6map",
    answer: "map",
    choices: ["mat", "map", "cat"],
  },
  {
    kind: "choice",
    title: "혼자 해 보기 1 / 3",
    clip: "d6map",
    answer: "map",
    choices: ["cat", "map", "mat"],
    test: true,
  },
  {
    kind: "choice",
    title: "혼자 해 보기 2 / 3",
    clip: "d6cat",
    answer: "cat",
    choices: ["mat", "cat", "map"],
    test: true,
  },
  {
    kind: "choice",
    title: "혼자 해 보기 3 / 3",
    clip: "d6mat",
    answer: "mat",
    choices: ["mat", "map", "cat"],
    test: true,
  },
  { kind: "story", title: "가게 놀이 대성공!", clip: "d6end" },
  { kind: "finish" },
];
const day07: Task[] = [
  { kind: "story", title: "모모의 첫 여행", clip: "d7start" },
  { kind: "story", title: "새 친구를 만났어!", clip: "d7name" },
  { kind: "speak", title: "친구의 이름을 물어봐!", clip: "d7question" },
  { kind: "story", title: "이제 네 이름을 알려 줘!", clip: "d7self" },
  { kind: "speak", title: "네 이름을 영어로 말해 봐!", clip: "d7answer" },
  { kind: "story", title: "부탁을 잘 들어 봐", clip: "d7request" },
  { kind: "seller" },
  { kind: "speak", title: "물건을 줄 때 뭐라고 할까?", clip: "d6here" },
  { kind: "story", title: "그림을 가리고 읽어 보자!", clip: "d7read" },
  { kind: "read", word: "cat", clip: "d6cat" },
  { kind: "read", word: "map", clip: "d6map" },
  { kind: "story", title: "처음 보는 단어에 도전!", clip: "d7capintro" },
  { kind: "read", word: "cap", clip: "d7cap" },
  { kind: "blendCap" },
  { kind: "story", title: "cap은 모자야!", clip: "d7capmean" },
  { kind: "pause" },
  { kind: "story", title: "이제 인사할 시간이야", clip: "d7farewell" },
  { kind: "speak", title: "친구에게 작별 인사를 해 봐!", clip: "d7bye" },
  { kind: "story", title: "첫 주 모험을 마쳤어!", clip: "d7end d7byeP d7bye" },
  { kind: "finish" },
];
export const DAY06_END = day06.length - 1;
const choices: Record<string, { image: string; label: string }> = {
  ball: { image: "/art/d6-ball.webp", label: "공" },
  apple: { image: "/art/d6-apple.webp", label: "사과" },
  banana: { image: "/art/d6-banana.webp", label: "바나나" },
  cat: { image: "/art/d7-cat.webp", label: "고양이" },
  map: { image: "/art/d7-map.webp", label: "지도" },
  cap: { image: "/art/d7-cap.webp", label: "모자" },
};
type ReadResult = { word: string; self: "alone" | "help"; meaning: boolean };
export function Weekend({ day, exit }: { day: 6 | 7; exit: () => void }) {
  const seq = day === 6 ? day06 : day07,
    key = "abc.island.day0" + day + ".v1";
  const [index, setIndex] = useState(0),
    [ready, setReady] = useState(false),
    [line, setLine] = useState(""),
    [replay, setReplay] = useState(0),
    [wrong, setWrong] = useState(false),
    [won, setWon] = useState(false),
    [record, setRecord] = useState<boolean[]>([]),
    [reads, setReads] = useState<ReadResult[]>([]),
    [phase, setPhase] = useState(0),
    [picked, setPicked] = useState(""),
    [model, setModel] = useState(""),
    [self, setSelf] = useState<"alone" | "help" | null>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const p = JSON.parse(localStorage.getItem(key) || "null");
        if (p && Number.isInteger(p.index) && seq[p.index]) {
          setIndex(p.index);
          setRecord(Array.isArray(p.record) ? p.record : []);
          setReads(Array.isArray(p.reads) ? p.reads : []);
        }
      } catch {}
    });
    return () => cancelAnimationFrame(id);
  }, [key, seq]);
  const step = seq[index];
  function next(result?: boolean, reading?: ReadResult) {
    const rec = result === undefined ? record : [...record, result],
      rr = reading ? [...reads, reading] : reads,
      n = Math.min(index + 1, seq.length - 1);
    setIndex(n);
    setRecord(rec);
    setReads(rr);
    setReady(false);
    setLine("");
    setReplay(0);
    setWrong(false);
    setWon(false);
    setPhase(0);
    setPicked("");
    setModel("");
    setSelf(null);
    try {
      const old = JSON.parse(localStorage.getItem(key) || "null");
      const done = !!old?.done || old?.index >= seq.length - 1;
      const completedAt =
        old?.completedAt || (!done && n === seq.length - 1 ? localDay() : "");
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 2,
          index: n,
          record: rec,
          reads: rr,
          done: done || n === seq.length - 1,
          ...(completedAt ? { completedAt } : {}),
        }),
      );
    } catch {}
    window.scrollTo(0, 0);
  }
  function startAgain() {
    setIndex(0);
    setRecord([]);
    setReads([]);
    setReady(false);
    setPhase(0);
    setModel("");
    try {
      const old = JSON.parse(localStorage.getItem(key) || "null");
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 2,
          index: 0,
          record: [],
          reads: [],
          done: true,
          ...(old?.completedAt ? { completedAt: old.completedAt } : {}),
        }),
      );
    } catch {}
  }
  function play(clip: string) {
    unlock();
    setReady(false);
    setModel(clip);
    setReplay((v) => v + 1);
  }
  const sound =
    step.kind === "story" || step.kind === "choice"
      ? step.clip
      : step.kind === "seller"
        ? won
          ? "d6here d6thanksP"
          : "d6ballP"
        : model;
  const readChoices = ["cat", "map", "cap"];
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
          <span>DAY 0{day}</span>
          <h1>{day === 6 ? "가게 열기" : "모모의 첫 여행"}</h1>
          <b>
            {index + 1} / {seq.length}
          </b>
        </div>
        {step.kind === "pause" ? (
          <section className="panel practice">
            <img
              className="otherPic"
              src={day === 6 ? "/art/d6-shop.webp" : "/art/momo.webp"}
              alt=""
            />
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
            <img
              className="otherPic"
              src={day === 6 ? "/art/d6-shop.webp" : "/art/momo.webp"}
              alt=""
            />
            <h2>DAY 0{day} 모험 완료!</h2>
            {day === 6 ? (
              <p>
                혼자 고른 글자 카드 {record.filter(Boolean).length} /{" "}
                {record.length}
              </p>
            ) : (
              <p>
                첫 주 모험을 모두 마쳤어!
                <br />
                글자 읽기 {reads.length}개에 도전했어.
              </p>
            )}
            {day === 7 && reads.length > 0 && (
              <details className="dayReport">
                <summary>보호자와 함께 보는 읽기 기록</summary>
                {reads.map((r, i) => (
                  <p key={r.word + i}>
                    <strong>{r.word}</strong> ·{" "}
                    {r.self === "alone"
                      ? "아이가 혼자 읽었다고 표시"
                      : "친구의 도움을 받음"}{" "}
                    · {r.meaning ? "뜻을 처음에 찾음" : "뜻을 다시 골랐음"}
                  </p>
                ))}
              </details>
            )}
            <div className="choiceBar">
              <button onClick={exit}>모험 홈</button>
              <button onClick={startAgain}>다시 하기</button>
            </div>
          </section>
        ) : step.kind === "blendCap" ? (
          <Blend word="cap" done={() => next()} />
        ) : (
          <section className="panel practice">
            <h2>
              {step.kind === "seller"
                ? "친구가 부탁한 물건을 건네줘!"
                : step.kind === "customer"
                  ? "손님이 되어 물건을 부탁해 봐!"
                  : step.kind === "read"
                    ? "그림 없이 글자를 읽어 봐!"
                    : step.title}
            </h2>
            {step.kind === "read" && (
              <div className="bigLetter" aria-label={step.word + " 읽기"}>
                {step.word}
              </div>
            )}
            {sound && (
              <div className={step.kind === "story" ? "day02-film" : "coach"}>
                <Coach
                  key={index + "-" + replay + "-" + sound}
                  clip={sound}
                  cinematic={step.kind === "story"}
                  onEnd={() => setReady(true)}
                  onLine={setLine}
                />
              </div>
            )}
            {step.kind === "story" && line in lines && (
              <p className="subtitle">
                {lines[line as keyof typeof lines].text}
              </p>
            )}
            {step.kind === "story" ? (
              <button
                className="primary"
                disabled={!ready}
                onClick={() => next()}
              >
                다음 모험
              </button>
            ) : step.kind === "speak" ? (
              <>
                <p>먼저 네가 말해 보고 친구의 목소리도 들어 봐.</p>
                <div className="choiceBar">
                  <button onClick={() => play(step.clip)}>
                    친구 목소리 듣기
                  </button>
                  <button className="primary" onClick={() => next()}>
                    말했어!
                  </button>
                </div>
              </>
            ) : step.kind === "choice" ? (
              <>
                <button onClick={() => play(step.clip)}>다시 듣기</button>
                <div className="pick">
                  {step.choices.map((c) => (
                    <button
                      key={c}
                      disabled={!ready || won}
                      onClick={() => {
                        if (c === step.answer) {
                          effect();
                          setWon(true);
                        } else setWrong(true);
                      }}
                    >
                      {step.picture ? (
                        <img src={choices[c].image} alt={choices[c].label} />
                      ) : (
                        c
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
            ) : step.kind === "seller" ? (
              <>
                <p>친구가 부탁한 물건을 찾아 눌러 줘.</p>
                <div className="pick">
                  {["ball", "apple", "banana"].map((c) => (
                    <button
                      key={c}
                      disabled={!ready || won}
                      onClick={() => {
                        if (c === "ball") {
                          effect();
                          setWon(true);
                          setReady(false);
                        } else setWrong(true);
                      }}
                    >
                      <img src={choices[c].image} alt={choices[c].label} />
                    </button>
                  ))}
                </div>
                <p role="status">
                  {won
                    ? "Here you are! 물건을 건넸어!"
                    : wrong
                      ? "친구의 부탁을 다시 들어 봐."
                      : "무엇을 부탁했을까?"}
                </p>
                {!won && (
                  <button onClick={() => play("d6ballP")}>
                    부탁 다시 듣기
                  </button>
                )}
                {won && (
                  <button
                    className="primary"
                    disabled={!ready}
                    onClick={() => next()}
                  >
                    다음
                  </button>
                )}
              </>
            ) : step.kind === "customer" ? (
              <>
                <p>
                  {phase === 0
                    ? "원하는 물건을 고르고 영어로 부탁해 봐."
                    : phase === 1
                      ? "네 차례야! 원하는 물건을 부탁해 봐."
                      : "물건을 받았어! 고맙다고 말해 봐."}
                </p>
                <div className="pick">
                  {["ball", "apple"].map((c) => (
                    <button
                      key={c}
                      disabled={phase > 1}
                      onClick={() => {
                        setPicked(c);
                        setPhase(1);
                        play(c === "ball" ? "d6ball" : "d6apple");
                      }}
                    >
                      <img src={choices[c].image} alt={choices[c].label} />
                    </button>
                  ))}
                </div>
                {phase === 1 && (
                  <>
                    <p>
                      {picked === "ball"
                        ? "A ball, please."
                        : "An apple, please."}
                    </p>
                    <button
                      className="primary"
                      onClick={() => {
                        setPhase(2);
                        play("d6here");
                      }}
                    >
                      말했어! 물건 받기
                    </button>
                  </>
                )}
                {phase === 2 && (
                  <div className="choiceBar">
                    <button onClick={() => play("d6thanks")}>
                      고마워 듣기
                    </button>
                    <button className="primary" onClick={() => next()}>
                      고맙다고 말했어!
                    </button>
                  </div>
                )}
              </>
            ) : step.kind === "read" ? (
              <>
                {phase === 0 ? (
                  <>
                    <p>그림을 보지 않고 소리를 이어 읽어 봐.</p>
                    <button className="primary" onClick={() => setPhase(1)}>
                      읽어 봤어!
                    </button>
                  </>
                ) : (
                  <>
                    {!self ? (
                      <>
                        <p>어떻게 읽었어? 네가 직접 골라 줘.</p>
                        <div className="choiceBar">
                          <button onClick={() => setSelf("alone")}>
                            혼자 읽었어
                          </button>
                          <button
                            onClick={() => {
                              setSelf("help");
                              play(step.clip);
                            }}
                          >
                            도움이 필요해
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <button onClick={() => play(step.clip)}>
                          친구 목소리 듣기
                        </button>
                        <p>어떤 뜻일까? 이제 그림을 골라 봐.</p>
                        <div className="pick">
                          {readChoices.map((c) => (
                            <button
                              key={c}
                              disabled={won}
                              onClick={() => {
                                if (c === step.word) {
                                  effect();
                                  setWon(true);
                                } else setWrong(true);
                              }}
                            >
                              <img
                                src={choices[c].image}
                                alt={choices[c].label}
                              />
                            </button>
                          ))}
                        </div>
                        <p role="status">
                          {won
                            ? step.word + " · " + choices[step.word].label
                            : wrong
                              ? "한 번 더 골라 봐!"
                              : "알맞은 그림을 골라 줘."}
                        </p>
                        {won && (
                          <button
                            className="primary"
                            onClick={() =>
                              next(undefined, {
                                word: step.word,
                                self,
                                meaning: !wrong,
                              })
                            }
                          >
                            다음
                          </button>
                        )}
                      </>
                    )}
                  </>
                )}
              </>
            ) : null}
          </section>
        )}
      </div>
    </main>
  );
}
