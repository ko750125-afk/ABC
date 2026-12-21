"use client";
import { useRef, useEffect, useState, type PointerEvent } from "react";
import { ArrowRight, Check, Volume2, Play, Eraser } from "lucide-react";
import {
  alphabet,
  today,
  letters,
  judge,
  distance,
  type Pt,
} from "@/lib/letters";
import { effect } from "@/lib/audio";
import st from "./writing.module.css";
const key = "abc.handwriting.v1";
type State = {
  completed: string;
  repeat: number;
  ghost: boolean;
  auto: boolean;
  passed: boolean;
  selected: string;
  round: number;
};
const base: State = {
  completed: "",
  repeat: 1,
  ghost: true,
  auto: true,
  passed: false,
  selected: "A",
  round: 0,
};
function read() {
  try {
    const val = JSON.parse(localStorage.getItem(key) || "null");
    if (
      val &&
      typeof val.completed === "string" &&
      today.includes(val.selected) &&
      val.selected?.length === 1 &&
      [1, 2, 3, 5].includes(val.repeat) &&
      Number.isInteger(val.round) &&
      val.round >= 0 &&
      val.round < val.repeat
    )
      return val as State;
  } catch {}
  return base;
}
function Glyph({ char }: { char: string }) {
  return (
    <svg className={st.glyph} viewBox="0 0 300 300" aria-hidden="true">
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth={char === char.toUpperCase() ? 35 : 29}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {letters[char].map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  );
}
const pairs = ["A", "b", "C", "a", "B", "c"];
export function Writing({ exit, pair }: { exit: () => void; pair?: string }) {
  const range = pair || today;
  const [state, store] = useState(() =>
      pair ? { ...base, selected: pair[0] } : read(),
    ),
    [free, chooseFree] = useState(false),
    [choice, select] = useState("A");
  const [ink, addInk] = useState<string[]>([]),
    [message, tell] = useState(""),
    [locked, lock] = useState(false),
    [error, fail] = useState("");
  const [quiz, ask] = useState(-1),
    [version, bump] = useState(0);
  const [practiceCount, count] = useState(0);
  const model = useRef<SVGPathElement>(null),
    board = useRef<SVGSVGElement>(null),
    trace = useRef<SVGPathElement>(null),
    marker = useRef<SVGGElement>(null),
    origin = useRef<SVGGElement>(null),
    grid = useRef<HTMLDivElement>(null);
  const pen = useRef<{ id: number; points: Pt[] } | null>(null),
    timer = useRef(0),
    audio = useRef<HTMLAudioElement | null>(null);
  const char = free ? choice : state.selected;
  const weight = char === char.toUpperCase() ? 34 : 27;
  const paths = letters[char],
    index = Math.min(ink.length, paths.length - 1),
    path = paths[index];
  const round = free ? practiceCount : state.round;
  function update(change: Partial<State>) {
    const next = { ...state, ...change };
    store(next);
    if (pair) return;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      fail("이 기기에서는 진도가 저장되지 않아요.");
    }
  }
  function name(c: string) {
    audio.current?.pause();
    const a = new Audio(
      /[do]/i.test(c) && pair
        ? "/day05/d5" + c.toUpperCase() + ".wav"
        : /[in]/i.test(c) && pair
        ? "/day04/d4" + c.toUpperCase() + ".wav"
        : /[sp]/i.test(c) && pair
          ? "/day03/d3" + c.toUpperCase() + ".wav"
          : /[tm]/i.test(c) && pair
            ? "/day02/d2" + c.toUpperCase() + ".wav"
            : /[abc]/i.test(c)
              ? "/day01/letter" + c.toUpperCase() + ".wav"
              : "/letters/" + c.toUpperCase() + ".wav",
    );
    audio.current = a;
    void a.play().catch(() => {
      if (a === audio.current) fail("글자 이름을 다시 눌러 봐요.");
    });
  }
  function reset() {
    clearTimeout(timer.current);
    pen.current = null;
    trace.current?.setAttribute("d", "");
    lock(false);
    addInk([]);
    tell("");
    bump((v) => v + 1);
  }
  function change(c: string) {
    reset();
    count(0);
    if (free) select(c);
    else update({ selected: c, round: 0 });
    name(c);
  }
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      const a = audio.current;
      audio.current = null;
      a?.pause();
    },
    [],
  );
  useEffect(() => {
    const guide = model.current,
      dot = marker.current;
    if (!guide || !dot || locked || quiz !== -1) return;
    let id = 0;
    const first = guide.getPointAtLength(0);
    origin.current?.setAttribute(
      "transform",
      "translate(" + first.x + " " + first.y + ")",
    );
    const length = guide.getTotalLength(),
      start = performance.now();
    const show = (now: number) => {
      const fraction = state.auto
        ? Math.min(1, ((now - start) % 1250) / 900)
        : 0;
      const p = guide.getPointAtLength(length * fraction);
      dot.setAttribute("transform", "translate(" + p.x + " " + p.y + ")");
      guide.style.strokeDasharray = length + " " + (length + 1);
      guide.style.strokeDashoffset = String((1 - fraction) * length);
      if (state.auto) id = requestAnimationFrame(show);
    };
    show(start);
    return () => cancelAnimationFrame(id);
  }, [index, path, version, locked, quiz, state.auto, char]);
  useEffect(() => {
    const list = grid.current;
    const item = list?.querySelector("button[aria-pressed=true]");
    if (!list || !item || !free) return;
    const r = list.getBoundingClientRect(),
      b = item.getBoundingClientRect();
    if (b.top < r.top || b.bottom > r.bottom)
      list.scrollTop += b.top - r.top - (r.height - b.height) / 2;
  }, [char, free, quiz]);
  function position(e: PointerEvent) {
    const rect = board.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * 300) / rect.width,
      y: ((e.clientY - rect.top) * 300) / rect.height,
    };
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (locked || pen.current || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    tell("");
    const p = position(e);
    pen.current = { id: e.pointerId, points: [p] };
    trace.current!.setAttribute("d", "M" + p.x + " " + p.y + "l0 .1");
  }
  function move(e: PointerEvent) {
    if (pen.current?.id !== e.pointerId) return;
    const pts = pen.current.points,
      p = position(e);
    if (distance(p, pts.at(-1)!) < 1.5) return;
    pts.push(p);
    trace.current!.setAttribute(
      "d",
      "M" + pts.map((v) => v.x + " " + v.y).join("L"),
    );
  }
  function up(e: PointerEvent) {
    if (pen.current?.id !== e.pointerId) return;
    move(e);
    const pts = pen.current.points;
    pen.current = null;
    const actual = trace.current!.getAttribute("d")!;
    trace.current!.setAttribute("d", "");
    const guide = model.current!,
      len = guide.getTotalLength();
    const reason = judge(
      pts,
      Array.from({ length: 55 }, (_, i) =>
        guide.getPointAtLength((len * i) / 54),
      ),
    );
    if (reason) {
      tell(reason);
      bump((v) => v + 1);
      return;
    }
    addInk([...ink, actual]);
    if (ink.length + 1 < paths.length) {
      tell("좋아! 다음 획도 이어 가자.");
      return;
    }
    lock(true);
    effect();
    name(char);
    const again = round + 1 < state.repeat;
    const completed = state.completed.includes(char)
      ? state.completed
      : state.completed + char;
    const options = free ? alphabet : range;
    const rest = [...range].filter((c) => !completed.includes(c));
    const dest = again
      ? char
      : free
        ? options[(options.indexOf(char) + 1) % options.length]
        : (rest[0] ?? range[(range.indexOf(char) + 1) % range.length]);
    if (!free) update(again ? { round: round + 1 } : { completed, round: 0 });
    tell(again ? "한 번 더 써 보자!" : char + " 완성!");
    timer.current = window.setTimeout(() => {
      reset();
      if (free) {
        select(dest);
        count(again ? round + 1 : 0);
      } else if (!again) {
        update({ completed, selected: dest, round: 0 });
        if (!rest.length) {
          if (pair && pair !== "Cc") {
            exit();
            return;
          }
          ask(0);
          name(pairs[0]);
          return;
        }
      }
      if (dest !== char) name(dest);
    }, 1250);
  }
  function answer(c: string) {
    const q = pairs[quiz];
    if (c.toUpperCase() !== q.toUpperCase()) {
      tell("이름이 같은 글자를 다시 찾아 봐!");
      name(q);
      return;
    }
    effect();
    tell("");
    ask(quiz + 1);
    if (quiz === pairs.length - 1) update({ passed: true });
    else name(pairs[quiz + 1]);
  }
  const q = pairs[quiz];
  return (
    <div className={st.wrap}>
      <div className={st.head}>
        <h1>알파벳 쓰기</h1>
        <span>
          {pair ? "쓴 글자" : "오늘 쓴 글자"} {state.completed.length} /{" "}
          {range.length}
        </span>
      </div>
      {error && <p role="status">{error}</p>}
      {quiz >= 0 ? (
        <section className={st.quiz}>
          {q ? (
            <>
              <strong>글자 맞히기　{quiz + 1} / 6</strong>
              <h2>짝꿍 글자를 찾아 봐!</h2>
              <button
                aria-label="글자 이름 듣기"
                className={st.question}
                onClick={() => name(q)}
              >
                <Glyph char={q} />
                <Volume2 />
              </button>
              <div className={st.answers}>
                {[...["bca", "CAB", "acb", "BCA", "cab", "ACB"][quiz]].map(
                  (c) => (
                    <button key={c} aria-label={c} onClick={() => answer(c)}>
                      <Glyph char={c} />
                    </button>
                  ),
                )}
              </div>
              <p role="status">{message}</p>
              <button
                className={st.back}
                onClick={() => {
                  ask(-1);
                  reset();
                }}
              >
                쓰기로 돌아가기
              </button>
            </>
          ) : (
            <>
              <img src="/art/momo.webp" alt="모모" />
              <h2>대문자와 소문자 세 쌍을 찾았어!</h2>
              <p>A와 a　·　B와 b　·　C와 c</p>
              <button className="primary" onClick={exit}>
                {pair ? "다음 모험으로" : "모험 홈으로"} <ArrowRight />
              </button>
              <button
                className={st.back}
                onClick={() => {
                  ask(-1);
                  reset();
                }}
              >
                다시 쓰기
              </button>
            </>
          )}
        </section>
      ) : (
        <>
          {!pair && (
            <div className={st.tabs}>
              {["오늘 쓰기", "자유 연습", "글자 맞히기"].map((label, i) => (
                <button
                  key={label}
                  disabled={locked}
                  aria-pressed={i === (free ? 1 : 0)}
                  onClick={() => {
                    reset();
                    count(0);
                    if (i === 2) {
                      ask(0);
                      name(pairs[0]);
                      return;
                    }
                    chooseFree(i === 1);
                  }}
                >
                  {label}
                  {i === 2 && state.passed && <Check size={17} />}
                </button>
              ))}
            </div>
          )}
          <div className={st.content}>
            <section className={st.pad}>
              <div className={st.controls}>
                <button onClick={() => name(char)} aria-label="글자 이름 듣기">
                  <Glyph char={char} />
                  <Volume2 size={21} />
                </button>
                <span>
                  {locked ? paths.length : index + 1} / {paths.length}획
                </span>
                <button disabled={locked} onClick={reset}>
                  <Eraser size={18} />
                  지우기
                </button>
              </div>
              <svg
                ref={board}
                className={st.board}
                viewBox="0 0 300 300"
                aria-label={char + " 쓰기판"}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={up}
                onLostPointerCapture={(e) => {
                  if (pen.current?.id === e.pointerId) {
                    pen.current = null;
                    trace.current?.setAttribute("d", "");
                  }
                }}
              >
                <defs>
                  <filter
                    id="wax"
                    filterUnits="userSpaceOnUse"
                    x="0"
                    y="0"
                    width="300"
                    height="300"
                    colorInterpolationFilters="sRGB"
                  >
                    <feTurbulence
                      type="fractalNoise"
                      baseFrequency=".59 .76"
                      numOctaves="3"
                      seed="4"
                      result="grain"
                    />
                    <feDisplacementMap
                      in="SourceGraphic"
                      in2="grain"
                      scale="2.7"
                      xChannelSelector="R"
                      yChannelSelector="G"
                      result="pencil"
                    />
                    <feColorMatrix
                      in="grain"
                      type="matrix"
                      values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .73 0 0 0 -.33"
                      result="dust"
                    />
                    <feComposite in="dust" in2="pencil" operator="atop" />
                  </filter>
                </defs>
                {[45, 125, 225, 275].map((y) => (
                  <path
                    key={y}
                    d={"M0 " + y + "H300"}
                    stroke={y === 225 ? "#55a5ec" : "#8ec2ee"}
                    strokeDasharray={y === 125 || y === 275 ? "8 7" : "none"}
                  />
                ))}
                <g
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                  strokeWidth={weight}
                >
                  {state.ghost &&
                    paths.map((d) => <path key={d} d={d} stroke="#b4cafa" />)}
                  <g filter="url(#wax)">
                    {ink.map((d, i) => (
                      <path
                        key={i}
                        d={d}
                        stroke="#0625ed"
                        strokeWidth={char === "A" && i === 2 ? 27 : weight}
                      />
                    ))}
                  </g>
                  {!locked && (
                    <>
                      <path
                        key={path}
                        ref={model}
                        d={path}
                        stroke="#5bcbbb"
                        strokeWidth={weight - 4}
                        strokeDasharray="0 2000"
                      />
                      <g ref={marker}>
                        <circle
                          r="10"
                          fill="#008b80"
                          stroke="white"
                          strokeWidth="2"
                        />
                      </g>
                      <g
                        ref={origin}
                        fill="#ff7046"
                        stroke="#fff"
                        strokeWidth="2"
                      >
                        <circle r="15" />
                        <text
                          textAnchor="middle"
                          stroke="none"
                          y="5"
                          fill="white"
                          fontSize="15"
                          fontWeight="900"
                        >
                          {index + 1}
                        </text>
                      </g>
                    </>
                  )}
                  <path ref={trace} stroke="#0625ed" pointerEvents="none" />
                </g>
              </svg>
              <p role="status">
                {message ||
                  (state.auto
                    ? "숫자부터 초록 점을 따라 써 봐!"
                    : "숫자에서 시작해 봐!")}
              </p>
              <div className={st.settings}>
                <button
                  disabled={locked}
                  aria-pressed={state.auto}
                  onClick={() => update({ auto: !state.auto })}
                >
                  <Play size={15} />
                  가이드
                </button>
                <button
                  disabled={locked}
                  aria-pressed={state.ghost}
                  onClick={() => update({ ghost: !state.ghost })}
                >
                  그림자
                </button>
              </div>
              <div className={st.repeat}>
                <span>
                  반복 {Math.min(round + 1, state.repeat)}/{state.repeat}
                </span>
                {[1, 2, 3, 5].map((n) => (
                  <button
                    disabled={locked}
                    key={n}
                    aria-pressed={state.repeat === n}
                    onClick={() => {
                      reset();
                      count(0);
                      update({ repeat: n, round: 0 });
                    }}
                  >
                    {n}회
                  </button>
                ))}
              </div>
            </section>
            <section className={st.list}>
              <img src="/art/writing.webp" alt="공책에 A를 쓰는 루미" />
              <h2>{free ? "쓰고 싶은 글자를 골라 봐" : "오늘의 글자"}</h2>
              <div ref={grid} className={st.grid}>
                {[...(free ? alphabet : range)].map((c) => (
                  <button
                    key={c}
                    aria-label={c}
                    disabled={locked}
                    aria-pressed={c === char}
                    onClick={() => change(c)}
                  >
                    <Glyph char={c} />
                    {!free && state.completed.includes(c) && (
                      <Check size={17} />
                    )}
                  </button>
                ))}
              </div>
              <small>
                {free
                  ? "자유 연습은 오늘의 기록을 바꾸지 않아요."
                  : pair
                    ? "짝꿍 글자를 모두 써 봐!"
                    : "여섯 글자를 다 쓰면 글자 맞히기로 넘어가요."}
              </small>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
