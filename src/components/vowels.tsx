"use client";
import { useState, useEffect } from "react";
import { Coach } from "./practice";
import { unlock } from "@/lib/audio";
const sounds = [
  ["a", "d4vA"],
  ["i", "d4vI"],
  ["pan", "d4panBlend"],
  ["pin", "d4pinBlend"],
] as const;
export function Vowels({ done }: { done: () => void }) {
  const [clip, setClip] = useState(sounds.map((x) => x[1]).join(" ")),
    [active, setActive] = useState(""),
    [version, setVersion] = useState(0),
    [ready, setReady] = useState(false),
    [paused, setPaused] = useState(false);
  useEffect(() => {
    const f = () => {
      if (document.hidden) {
        setReady(false);
        setPaused(true);
      }
    };
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, []);
  function play(ids: string) {
    unlock();
    setPaused(false);
    setReady(false);
    setActive("");
    setClip(ids);
    setVersion((v) => v + 1);
  }
  return (
    <section className="panel practice blend">
      <h2>가운데 소리를 바꿔 볼까?</h2>
      <div className="day02-film">
        {paused ? (
          <button className="primary" onClick={() => play(clip)}>
            계속 듣기
          </button>
        ) : (
          <Coach
            cinematic
            key={version}
            clip={clip}
            onLine={setActive}
            onEnd={() => setReady(true)}
          />
        )}
      </div>
      <p>pan의 a를 i로 바꾸면 pin이 돼!</p>
      <div className="blend-letters">
        {sounds.map(([letter, id]) => (
          <button
            key={id}
            className={active === id ? "sounding" : ""}
            aria-label={letter + " 소리 듣기"}
            onClick={() => play(id)}
          >
            {letter}
          </button>
        ))}
      </div>
      <p role="status">
        {ready ? "네 차례야! 두 단어를 말해 봐." : "소리 차이를 잘 들어 봐."}
      </p>
      <div className="choiceBar">
        <button onClick={() => play(sounds.map((x) => x[1]).join(" "))}>
          처음부터 다시 듣기
        </button>
        <button className="primary" disabled={!ready} onClick={done}>
          다음으로
        </button>
      </div>
    </section>
  );
}
