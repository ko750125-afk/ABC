"use client";
import { useState, useEffect, useRef } from "react";
import { Volume2, Mic, RotateCcw, Play, ArrowRight } from "lucide-react";
import { timeline, playMovie, unlock, effect } from "@/lib/audio";
import { atlas, draw } from "@/lib/stage";
import {
  mix,
  marks,
  labels,
  type Question,
  type Word,
  type Say,
  type Voice,
} from "@/lib/course";
import lines from "@/lib/day-lines.json";

export function Coach({
  clip,
  onEnd,
  speed = 1,
  cinematic = false,
  onLine,
}: {
  clip: string;
  onEnd?: () => void;
  speed?: number;
  cinematic?: boolean;
  onLine?: (id: string) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    finish = useRef(onEnd),
    lineCallback = useRef(onLine);
  const [error, fail] = useState(false),
    [version, retry] = useState(0);
  useEffect(() => {
    finish.current = onEnd;
    lineCallback.current = onLine;
  }, [onEnd, onLine]);
  useEffect(() => {
    let raf = 0,
      off = false,
      player: ReturnType<typeof playMovie> | undefined;
    unlock();
    Promise.all([
      atlas(),
      timeline(cinematic ? "day02" : "coach", clip.split(" ") as Voice[]),
    ])
      .then(([art, cues]) => {
        if (off) return;
        player = playMovie(cues, cinematic ? "day02" : "coach", 0, speed);
        let called = false,
          current = "";
        function tick() {
          if (off || !ref.current || !player) return;
          const frame = player.frame();
          if (frame.cue.id !== current) {
            current = frame.cue.id;
            lineCallback.current?.(current);
          }
          draw(ref.current, art, cinematic ? "day02" : "coach", frame);
          if (frame.time >= frame.total && !called) {
            called = true;
            finish.current?.();
          }
          raf = requestAnimationFrame(tick);
        }
        tick();
      })
      .catch(() => {
        if (!off) fail(true);
      });
    return () => {
      off = true;
      cancelAnimationFrame(raf);
      player?.stop();
    };
  }, [clip, speed, version, cinematic]);
  return error ? (
    <button
      onClick={() => {
        fail(false);
        retry(version + 1);
      }}
    >
      소리 다시 불러오기
    </button>
  ) : (
    <canvas aria-label="말하는 친구" width={660} height={372} ref={ref} />
  );
}
export function Choose({
  q,
  next,
  prior,
  miss,
  count,
  repeat,
}: {
  q: Question;
  next: (first: boolean, order: string) => void;
  prior?: string;
  miss?: () => void;
  count?: number;
  repeat?: boolean;
}) {
  const [order] = useState(() => {
    const a = mix(q.choices);
    if (prior === a.join(",")) a.reverse();
    return a;
  });
  const [wrong, missed] = useState<string[]>([]),
    [play, again] = useState(0),
    [win, success] = useState(false),
    [ready, enable] = useState(false);
  const [help, hint] = useState(false);
  const surf = q.kind === "surf",
    letters = q.kind === "pair" || q.kind === "initial";
  const question =
    q.kind === "pair"
      ? "짝꿍 글자를 찾아 봐!"
      : letters
        ? "첫소리에 맞는 글자는?"
        : surf
          ? "무엇을 건져 줄까?"
          : q.voice.startsWith("bring")
            ? "코코에게 건네줘!"
            : "들은 그림을 찾아 봐!";
  const visible = help
    ? order.filter(
        (x) =>
          x === q.answer ||
          x === order.find((v) => v !== q.answer && !wrong.includes(v)) ||
          (!order.some((v) => v !== q.answer && !wrong.includes(v)) &&
            x === order.find((v) => v !== q.answer)),
      )
    : order;
  const prompt = (q.guide && !play ? q.guide + " " : "") + q.voice;
  function choose(value: string) {
    if (win || !ready) return;
    if (value !== q.answer) {
      if (!wrong.length) miss?.();
      missed([...wrong, value]);
      hint(wrong.length >= 1);
      enable(false);
      again(play + 1);
      return;
    }
    success(true);
    effect();
  }
  return (
    <section className={"panel practice " + (surf ? "rescue" : "")}>
      <div className="prompt">
        <div className={"coach " + (win ? "leap" : "")}>
          <Coach
            key={play}
            clip={win ? (surf ? "thanks" : q.voice) : prompt}
            onEnd={() => enable(true)}
          />
        </div>
        <div>
          {count !== undefined && (
            <small>
              {repeat ? "다시 도전" : "혼자 해 보기　" + count + " / 12"}
            </small>
          )}
          <h2>{win ? "찾았다!" : question}</h2>
          <button
            className="repeatVoice"
            disabled={win}
            onClick={() => {
              enable(false);
              again(play + 1);
            }}
          >
            <Volume2 />
            {ready || win ? "다시 듣기" : "귀 기울여 봐"}
          </button>
        </div>
        {q.kind === "pair" && (
          <b className="bigLetter">{q.answer.toUpperCase()}</b>
        )}
      </div>
      <div className={"pick " + (letters ? "alpha" : "")}>
        {visible.map((key) => (
          <button
            key={key}
            disabled={!ready || win}
            className={win ? (q.answer === key ? "right" : "faded") : ""}
            onClick={() => choose(key)}
          >
            {letters ? (
              key
            ) : (
              <img
                src={"/art/" + (q.test ? "quiz-" : "") + key + ".webp"}
                alt={labels[key as Word]}
              />
            )}
          </button>
        ))}
      </div>
      <div className="response" role="status">
        {win ? (
          <>
            <strong>
              {letters
                ? q.answer.toUpperCase() + " " + q.answer
                : q.answer + " · " + labels[q.answer as Word]}
            </strong>
            <button
              className="primary"
              onClick={() => next(!wrong.length, order.join(","))}
            >
              다음 <ArrowRight />
            </button>
          </>
        ) : wrong.length ? (
          help ? (
            "천천히 듣고 한 번 더!"
          ) : (
            "아깝다! 다시 들어 봐."
          )
        ) : ready ? (
          "네가 골라 봐!"
        ) : (
          "친구의 말을 끝까지 들어 봐."
        )}
      </div>
    </section>
  );
}

const talk = {
  introduce: ["네 이름으로 대답해 봐!", "myName", "I’m ___."],
  ask: ["친구의 이름을 물어봐!", "askName", "What’s your name?"],
  apple: ["영어로 뭐라고 할까?", "apple", ""],
  ball: ["영어로 뭐라고 할까?", "ball", ""],
  cat: ["영어로 뭐라고 할까?", "cat", ""],
  solo: ["네가 대답해 볼래?", "myName", ""],
} as const;

export function Talk({ id, done }: { id: Say; done: (grade: number) => void }) {
  const [title, model, hint] = talk[id];
  const picture = ["apple", "ball", "cat"].includes(id);
  const [phase, set] = useState<"ready" | "permit" | "talk" | "review">(
      "ready",
    ),
    [url, recording] = useState(""),
    [error, report] = useState(""),
    [sec, tick] = useState(5);
  const [sample, show] = useState<{
    key: Voice;
    speed: number;
    v: number;
  } | null>(null);
  const object = useRef(""),
    rec = useRef<MediaRecorder | null>(null),
    self = useRef<HTMLAudioElement>(null),
    session = useRef(0),
    timer = useRef(0);
  const [helped, help] = useState(false);
  function stop() {
    const m = rec.current;
    if (m && m.state !== "inactive") m.stop();
    m?.stream.getTracks().forEach((t) => t.stop());
    rec.current = null;
    clearInterval(timer.current);
  }
  useEffect(() => {
    const cancelSession = () => {
      session.current++;
    };
    function hide() {
      if (document.hidden) {
        cancelSession();
        stop();
        show(null);
        self.current?.pause();
        set((v) => (v === "review" ? v : "ready"));
      }
    }
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      cancelSession();
      stop();
      URL.revokeObjectURL(object.current);
    };
  }, []);
  function play(key: Voice, speed = 1) {
    self.current?.pause();
    show({ key, speed, v: ++session.current });
  }
  async function begin(mic: boolean) {
    const tag = ++session.current;
    stop();
    self.current?.pause();
    show(null);
    report("");
    recording("");
    URL.revokeObjectURL(object.current);
    if (mic) {
      set("permit");
      let stream: MediaStream | undefined;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (tag !== session.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const media = new MediaRecorder(stream);
        rec.current = media;
        const blobs: Blob[] = [];
        media.ondataavailable = (e) => {
          if (e.data.size) blobs.push(e.data);
        };
        media.onstop = () => {
          if (tag === session.current && blobs.length) {
            object.current = URL.createObjectURL(
              new Blob(blobs, { type: media.mimeType }),
            );
            recording(object.current);
          }
        };
        media.start();
      } catch {
        stream?.getTracks().forEach((t) => t.stop());
        if (tag !== session.current) return;
        report("녹음은 쉴게. 그냥 말해도 돼!");
      }
    }
    tick(5);
    set("talk");
    let n = 5;
    timer.current = window.setInterval(() => {
      tick(--n);
      if (!n) {
        stop();
        set("review");
        show({ key: model, speed: 1, v: tag });
      }
    }, 1000);
  }
  const review = phase === "review",
    busy = phase === "talk" || phase === "permit";
  return (
    <section className="panel practice speakDay">
      <h2>{title}</h2>
      <div className="talkstage">
        {picture && (
          <img
            className="otherPic"
            alt="말해 볼 그림"
            src={"/art/new-" + id + ".webp"}
          />
        )}
        {sample ? (
          <div className="coach">
            <Coach key={sample.v} clip={sample.key} speed={sample.speed} />
          </div>
        ) : !picture ? (
          <img
            alt=""
            className="otherPic"
            src={id === "solo" ? "/art/pip.webp" : "/art/speak.webp"}
          />
        ) : null}
        {phase === "talk" && <span className="clock">{sec}</span>}
      </div>
      <h3>
        {review
          ? lines[model].text
          : hint || (id === "solo" ? "What’s your name?" : "")}
      </h3>
      {error && <p role="status">{error}</p>}
      {review ? (
        <>
          <div className="choiceBar">
            <button onClick={() => play(model)}>
              <Volume2 />
              코코 듣기
            </button>
            <button onClick={() => play(model, 0.82)}>천천히 듣기</button>
            <button
              onClick={() => {
                self.current?.pause();
                show(null);
                set("ready");
              }}
            >
              <RotateCcw />
              다시 말하기
            </button>
          </div>
          {url && (
            <div className="myVoice">
              내 목소리
              <audio controls ref={self} src={url} onPlay={() => show(null)} />
            </div>
          )}
          <p>어떻게 말했어?</p>
          <div className="choiceBar grade">
            {marks.map((m, i) => (
              <button key={m} onClick={() => done(i)}>
                {m}
              </button>
            ))}
          </div>
        </>
      ) : busy ? (
        phase === "permit" ? (
          <button onClick={() => begin(false)}>
            기다리지 않고 그냥 말하기
          </button>
        ) : (
          <p role="status">지금 말해 봐!　{sec}초</p>
        )
      ) : (
        <>
          <div className="choiceBar">
            <button className="primary" onClick={() => begin(true)}>
              <Mic />
              5초 녹음
            </button>
            <button onClick={() => begin(false)}>
              <Play />
              그냥 말하기
            </button>
          </div>
          <div className="choiceBar">
            <button
              onClick={() =>
                play(
                  id === "solo"
                    ? "testName"
                    : id === "introduce"
                      ? "askName"
                      : id === "ask"
                        ? "teachAsk"
                        : "first",
                )
              }
            >
              <Volume2 />
              다시 듣기
            </button>
            {id === "solo" && (
              <button
                onClick={() => {
                  help(true);
                  play("lead");
                }}
              >
                {helped ? "I’m …" : "시작 힌트"}
              </button>
            )}
          </div>
          <small>녹음은 이 화면에서만 들어. 나가면 사라져.</small>
        </>
      )}
    </section>
  );
}
