"use client";
import { useEffect, useState } from "react";
import { Coach } from "./practice";
import { unlock } from "@/lib/audio";
const items = {
  cat: [
    ["c", "blendK"],
    ["a", "blendA"],
    ["t", "blendT"],
    ["cat", "blendCat"],
  ],
  mat: [
    ["m", "blendM"],
    ["a", "blendA2"],
    ["t", "blendT2"],
    ["mat", "blendMat"],
  ],
  cap: [["c", "blendK"], ["a", "blendA"], ["p", "d5PhP"], ["cap", "d7cap"]],
  sit: [["s", "d5PhS"], ["i", "d4vI"], ["t", "blendT"], ["sit", "d5sit"]],
  pot: [["p", "d5PhP"], ["o", "d5PhO"], ["t", "blendT2"], ["pot", "d5pot"]],
} as const;
export function Blend({
  word,
  done,
}: {
  word: "cat" | "mat" | "sit" | "pot" | "cap";
  done: () => void;
}) {
  const data = items[word];
  const [clip, setClip] = useState(data.map((x) => x[1]).join(" "));
  const [selected, setSelected] = useState("");
  const [version, setVersion] = useState(0);
  const [ready, setReady] = useState(false);
  const [turn, setTurn] = useState(false);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const pause = () => {
      if (document.hidden) {
        setReady(false);
        setPaused(true);
      }
    };
    document.addEventListener("visibilitychange", pause);
    return () => document.removeEventListener("visibilitychange", pause);
  }, []);
  function play(id: string) {
    unlock();
    setReady(false);
    setPaused(false);
    setTurn(false);
    setSelected("");
    setClip(id);
    setVersion((n) => n + 1);
  }
  const current = data.find((x) => x[1] === selected)?.[0];
  return (
    <section className="panel practice blend">
      <h2>소리를 하나씩 이어 읽어 봐!</h2>
      <div className="day02-film">
        {paused ? (
          <button className="primary" onClick={() => play(clip)}>
            계속 듣기
          </button>
        ) : (
          <Coach
            key={version}
            cinematic
            clip={clip}
            onLine={setSelected}
            onEnd={() => {
              setReady(true);
              setTurn(true);
            }}
          />
        )}
      </div>
      <div className="blend-letters" aria-label={word + " 낱소리"}>
        {data.slice(0, 3).map(([letter, id]) => (
          <button
            key={id}
            className={selected === id ? "sounding" : ""}
            aria-label={letter + " 소리 듣기"}
            onClick={() => play(id)}
          >
            {letter}
          </button>
        ))}
        <button
          className={"blend-word " + (current === word ? "sounding" : "")}
          onClick={() => play(data[3][1])}
          aria-label={word + " 단어 듣기"}
        >
          {word}
        </button>
      </div>
      <p role="status">
        {turn
          ? "네 차례야! 소리를 이어서 말해 봐."
          : "코코가 내는 소리를 잘 들어 봐."}
      </p>
      <div className="choiceBar">
        <button onClick={() => play(data.map((x) => x[1]).join(" "))}>
          처음부터 다시 듣기
        </button>
        <button className="primary" disabled={!ready} onClick={done}>
          다음으로
        </button>
      </div>
    </section>
  );
}
