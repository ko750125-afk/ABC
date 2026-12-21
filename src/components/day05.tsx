"use client";
import { useEffect, useState } from "react";
import { Blend } from "./blend";
import { localDay } from "@/lib/progress";
import { Writing } from "./writing";

import { Vowels } from "./vowels";
import { Coach } from "./practice";
import day05lines from "@/lib/day05-lines.json";
import { unlock, effect } from "@/lib/audio";
type Task =
  | { kind: "story"; voice: string; title: string; art?: string }
  | { kind: "write"; letters: string }
  | { kind: "vowels" }
  | { kind: "blend"; word: "mat" | "sit" | "pot" }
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
  | { kind: "finish" }
  | { kind: "preference" };
const seq: Task[] = [
  {kind:"story",voice:"d5start d5hello d5look",title:"동물원에 도착했어!"},
  {kind:"story",voice:"d5Dintro d5dog d5duck d5teachD d5D",title:"강아지와 오리"},
  {kind:"choice",voice:"d5dog",title:"강아지를 찾아 줘!",answer:"dog",choices:["dog","duck"]},
  {kind:"choice",voice:"d5duck",title:"오리는 어디 있을까?",answer:"duck",choices:["duck","dog"]},
  {kind:"story",voice:"d5trace",title:"D와 d를 써 보자!"},
  {kind:"write",letters:"Dd"},
  {kind:"story",voice:"d5Ointro d5ox d5octopus d5teachO d5O",title:"소와 문어"},
  {kind:"choice",voice:"d5ox",title:"소를 찾아 줘!",answer:"ox",choices:["octopus","ox"]},
  {kind:"choice",voice:"d5octopus",title:"문어는 어디 있을까?",answer:"octopus",choices:["octopus","ox"]},
  {kind:"write",letters:"Oo"},
  {kind:"story",voice:"d5pause",title:"잠깐 쉬어도 좋아!"},
  {kind:"pause"},
  {kind:"story",voice:"d5like d5cats d5dogs",title:"어떤 동물이 좋아?"},
  {kind:"talk",voice:"d5cats",title:"I like cats. 고양이를 좋아해."},
  {kind:"talk",voice:"d5dogs",title:"I like dogs. 강아지를 좋아해."},
  {kind:"preference"},
  {kind:"story",voice:"d5read",title:"소리를 이어 읽어 보자!"},
  {kind:"story",voice:"d5readMat",title:"mat을 먼저 읽어 봐!"},
  {kind:"talk",voice:"d5mat",title:"mat · 돗자리"},
  {kind:"blend",word:"mat"},
  {kind:"story",voice:"d5readSit",title:"sit을 먼저 읽어 봐!"},
  {kind:"talk",voice:"d5sit",title:"sit · 앉다"},
  {kind:"blend",word:"sit"},
  {kind:"story",voice:"d5readPot",title:"pot을 먼저 읽어 봐!"},
  {kind:"talk",voice:"d5pot",title:"pot · 냄비"},
  {kind:"blend",word:"pot"},
  {kind:"choice",voice:"d5pot",title:"pot에 어울리는 그림을 골라 줘!",answer:"pot",choices:["pot","mat","dog"]},
  {kind:"choice",voice:"d5dog",title:"혼자 해 보기 1 / 6",answer:"dog",choices:["dog","duck","ox"],test:true},
  {kind:"choice",voice:"d5duck",title:"혼자 해 보기 2 / 6",answer:"duck",choices:["duck","dog","octopus"],test:true},
  {kind:"choice",voice:"d5ox",title:"혼자 해 보기 3 / 6",answer:"ox",choices:["octopus","ox","dog"],test:true},
  {kind:"choice",voice:"d5octopus",title:"혼자 해 보기 4 / 6",answer:"octopus",choices:["ox","octopus","duck"],test:true},
  {kind:"choice",voice:"d5D",title:"D의 짝꿍 글자는?",answer:"d",choices:["d","o","b"],test:true},
  {kind:"choice",voice:"d5O",title:"O의 짝꿍 글자는?",answer:"o",choices:["o","d","a"],test:true},
  {kind:"story",voice:"d5end d5byeP d5bye",title:"동물원 모험 완료!"},
  {kind:"finish"},
];
const label: Record<string,string> = {dog:"강아지",duck:"오리",ox:"소",octopus:"문어",pot:"냄비",mat:"돗자리"};
const key = "abc.island.day05.v1";
export function Day05({ exit }: { exit: () => void }) {
  const [index, setIndex] = useState(0),
    [ready, setReady] = useState(false),
    [line, setLine] = useState(""),
    [wrong, setWrong] = useState(false),
    [won, setWon] = useState(false),
    [replay, setReplay] = useState(0),
    [record, setRecord] = useState<boolean[]>([]),
    [favorite, setFavorite] = useState<"cats" | "dogs" | null>(null);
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
      const old = JSON.parse(localStorage.getItem(key) || "null");
      const done = !!old?.done || old?.index >= seq.length - 1;
      const completedAt = old?.completedAt || (!done && n === seq.length - 1 ? localDay() : "");
      localStorage.setItem(key, JSON.stringify({ version: 2, index: n, record: v, done: done || n === seq.length - 1, ...(completedAt ? { completedAt } : {}) }));
    } catch {}
    window.scrollTo(0, 0);
  }
  function startAgain() {
    setIndex(0);
    setRecord([]);
    try {
      const old = JSON.parse(localStorage.getItem(key) || "null");
      if (old?.done || old?.index >= seq.length - 1) localStorage.setItem(key, JSON.stringify({version:2,index:0,record:[],done:true,...(old.completedAt?{completedAt:old.completedAt}:{})}));
      else localStorage.removeItem(key);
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
          <span>DAY 05</span>
          <h1>섬의 동물원</h1>
          <b>
            {index + 1} / {seq.length}
          </b>
        </div>
        {step.kind === "blend" ? (
          <Blend key={index} word={step.word} done={() => next()} />
        ) : step.kind === "vowels" ? (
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
        ) : step.kind === "preference" ? (
          <section className="panel practice">
            <h2>어떤 동물을 좋아해?</h2>
            <p>좋아하는 동물을 고르고 영어로 말해 보자!</p>
            <div className="pick">
              <button aria-label="고양이" onClick={() => { unlock(); setFavorite("cats"); setReplay(replay + 1); }}><img src="/art/quiz-cat.webp" alt="고양이" /></button>
              <button aria-label="강아지" onClick={() => { unlock(); setFavorite("dogs"); setReplay(replay + 1); }}><img src="/art/d5-dog.webp" alt="강아지" /></button>
            </div>
            {favorite && <><div className="coach"><Coach key={favorite + replay} clip={favorite === "cats" ? "d5cats" : "d5dogs"} /></div><p>{favorite === "cats" ? "I like cats." : "I like dogs."}</p><button className="primary" onClick={() => next()}>따라 말했어!</button></>}
          </section>
        ) : step.kind === "finish" ? (
          <section className="panel practice">
            <img className="otherPic" src="/art/d5-dog.webp" alt="강아지" />
            <h2>DAY 05 모험 완료!</h2>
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
              {step.kind === "talk" && ["d5mat", "d5sit", "d5pot"].includes(step.voice) && (
                <img className="otherPic" src={step.voice === "d5mat" ? "/art/d2-mat.webp" : step.voice === "d5sit" ? "/art/d5-quiz-sit.webp" : "/art/d5-pot.webp"} alt={step.voice === "d5mat" ? "돗자리" : step.voice === "d5sit" ? "앉아 있는 아이" : "냄비"} />
              )}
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
            {step.kind === "story" && line in day05lines && (
              <p className="subtitle">
                {day05lines[line as keyof typeof day05lines].text}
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
                            c === "mat" ? "/art/d2-mat.webp" : "/art/" + (step.test ? "d5-quiz-" : "d5-") + c + ".webp"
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
