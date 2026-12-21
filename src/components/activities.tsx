import { useEffect, useRef, useState } from "react";
import { ArrowRight, Volume2, Mic, Square, Play, Snail } from "lucide-react";
import { hush, speak, effect, unlock, type Key } from "@/lib/audio";
type Done = { done: () => void };
type Word = "hello" | "bye";
const words = { hello: "Hello!", bye: "Bye!" };
const names = { hello: "코코가 다가와요", bye: "코코가 떠나요" };
function useIntro(...keys: Key[]) {
  const init = useRef(keys);
  useEffect(() => {
    void speak(...init.current);
    return hush;
  }, []);
}
function useDelay() {
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (fn: () => void, ms: number) => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(fn, ms);
  };
}
function Continue({ done, text = "다음 모험" }: Done & { text?: string }) {
  return (
    <button className="primary" onClick={done}>
      {text}
      <ArrowRight />
    </button>
  );
}
function Answer({
  answer,
  choose,
  locked,
}: {
  answer: Word;
  choose: (w: Word) => void;
  locked: boolean;
}) {
  return (
    <div className={"word " + answer}>
      <button
        aria-label={words[answer] + " 미리 듣기"}
        disabled={locked}
        onClick={() => void speak(answer)}
      >
        <Volume2 />
      </button>
      <button
        aria-label={words[answer]}
        disabled={locked}
        onClick={() => choose(answer)}
      >
        {words[answer]}
      </button>
    </div>
  );
}
export function Quiz({ review, done }: Done & { review: boolean }) {
  const [n, set] = useState(0),
    [status, feedback] = useState(""),
    [sample, show] = useState(false);
  const word: Word = (
    review ? ["bye", "hello", "bye"] : ["hello", "bye", "bye", "hello"]
  )[n] as Word;
  const reverse = review && n === 1,
    oral = review && n === 2;
  const order: Word[] =
    !review && n === 3 ? ["bye", "hello"] : ["hello", "bye"];
  const delay = useDelay();
  useIntro(review ? "review" : "listen", word);
  function choose(w: Word) {
    if (w !== word) {
      feedback("다시 한번 들어 볼까?");
      effect(false);
      void speak(word === "hello" ? "nohello" : "nobye", word);
      return;
    }
    feedback("정답이야!");
    effect();
    void speak("yes");
    delay(() => {
      feedback("");
      set(n + 1);
      if (review) void speak(n === 0 ? "which" : "last");
      else if (n < 3)
        void speak((["hello", "bye", "bye", "hello"] as const)[n + 1]);
    }, 1900);
  }
  const lock = status === "정답이야!";
  if (!review && n === 4)
    return (
      <Finish done={done} text="소라 속 목소리를 다 찾았어!" art="listen" />
    );
  return (
    <section className="panel">
      <span className="count">
        {n + 1} / {review ? 3 : 4}
      </span>
      <h2>
        {oral
          ? "코코에게 잘 가라고 말해 볼까?"
          : reverse
            ? "어떤 인사가 어울릴까?"
            : "어떤 장면이 어울릴까?"}
      </h2>
      {oral || reverse ? (
        <img
          className="single"
          src={"/art/" + word + ".webp"}
          alt={names[word]}
        />
      ) : (
        <button className="sound" onClick={() => void speak(word)}>
          <Volume2 />
          다시 듣기
        </button>
      )}
      {oral ? (
        <div className="actions">
          <button
            className="sound"
            onClick={() => {
              void speak(word);
              show(true);
            }}
          >
            <Volume2 />
            {sample ? "Bye!" : "코코 목소리 듣기"}
          </button>
          <Continue done={done} text="인사했어!" />
        </div>
      ) : (
        <div className={reverse ? "actions" : "choices"}>
          {order.map((w) =>
            reverse ? (
              <Answer
                key={w}
                answer={w}
                locked={lock}
                choose={(w) => {
                  if (w === word) {
                    void speak(w);
                    effect();
                    feedback("정답이야!");
                    delay(() => {
                      feedback("");
                      set(2);
                      void speak("last");
                    }, 1750);
                  } else {
                    feedback("코코가 다가오고 있어!");
                    void speak("nohello");
                  }
                }}
              />
            ) : (
              <button
                key={w}
                aria-label={names[w]}
                disabled={lock}
                onClick={() => choose(w)}
                className={lock && w === word ? "correct" : ""}
              >
                <img src={"/art/" + w + ".webp"} alt={names[w]} />
              </button>
            ),
          )}
        </div>
      )}
      <p className="feedback" role="status">
        {status}
      </p>
    </section>
  );
}
function Finish({ done, text, art }: Done & { text: string; art: string }) {
  return (
    <section className="panel finish">
      <img src={"/art/" + art + ".webp"} alt="" />
      <h2>{text}</h2>
      <Continue done={done} />
    </section>
  );
}
export function Speak({ done }: Done) {
  const [word, change] = useState<Word>("hello");
  const [busy, setBusy] = useState(false),
    [recording, record] = useState(false),
    [message, say] = useState(""),
    [clip, save] = useState("");
  const rec = useRef<MediaRecorder | null>(null),
    live = useRef(false),
    url = useRef(""),
    player = useRef<HTMLAudioElement | null>(null);
  const delay = useDelay();
  useIntro("record", "hello");
  function clean() {
    player.current?.pause();
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = "";
  }
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      const r = rec.current;
      if (r) {
        r.onstop = null;
        if (r.state === "recording") r.stop();
        r.stream.getTracks().forEach((t) => t.stop());
      }
      clean();
    };
  }, []);
  async function mic() {
    if (recording) {
      rec.current?.stop();
      return;
    }
    hush();
    clean();
    save("");
    setBusy(true);
    say("마이크를 허용하면 녹음할 수 있어요.");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!live.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = new MediaRecorder(stream);
      rec.current = r;
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      r.onstop = () => {
        r.stream.getTracks().forEach((t) => t.stop());
        if (!live.current) return;
        record(false);
        if (!chunks.length) {
          say("다시 녹음해 볼까?");
          return;
        }
        url.current = URL.createObjectURL(
          new Blob(chunks, { type: r.mimeType }),
        );
        save(url.current);
        say("내 목소리와 코코 목소리를 비교해 봐!");
      };
      r.start();
      record(true);
      say("지금 말해 봐! 5초 뒤에 멈출게.");
      delay(() => {
        if (r.state === "recording") r.stop();
      }, 5000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      say("마이크를 쓸 수 없어요. 소리 내어 따라 하고 계속해도 좋아요.");
    } finally {
      if (live.current) setBusy(false);
    }
  }
  function listen(k: Key) {
    player.current?.pause();
    void speak(k);
  }
  const disabled = recording || busy;
  return (
    <section className="panel">
      <span className="count">{word === "hello" ? 1 : 2} / 2</span>
      <div className="rec-card">
        <img src="/art/speak.webp" alt="마이크를 건네는 코코" />
        <div>
          <h2 lang="en">{words[word]}</h2>
          <p>{word === "hello" ? "만나서 반가울 때" : "헤어질 때"}</p>
          <div className="actions">
            <button
              className="sound"
              disabled={disabled}
              onClick={() => listen(word)}
            >
              <Volume2 />
              듣기
            </button>
            <button
              className="sound"
              disabled={disabled}
              onClick={() => listen(word === "hello" ? "slowhello" : "slowbye")}
            >
              <Snail />
              천천히
            </button>
          </div>
        </div>
      </div>
      <div className="actions">
        <button
          disabled={busy}
          className={"record " + (recording ? "on" : "")}
          onClick={mic}
        >
          {recording ? (
            <>
              <Square />
              멈추기
            </>
          ) : (
            <>
              <Mic />
              {clip ? "다시 녹음" : "녹음하기"}
            </>
          )}
        </button>
        {clip && (
          <button
            className="sound"
            onClick={() => {
              hush();
              player.current?.pause();
              const p = new Audio(clip);
              player.current = p;
              void p.play().catch(() => say("녹음을 다시 해 볼까?"));
            }}
          >
            <Play />내 목소리
          </button>
        )}
      </div>
      <p role="status" className="note">
        {message || "녹음은 이 화면을 나가면 사라져요."}
      </p>
      {!disabled && (
        <Continue
          text="따라 했어!"
          done={() => {
            clean();
            save("");
            say("");
            if (word === "bye") done();
            else {
              change("bye");
              void speak("saybye", "bye");
            }
          }}
        />
      )}
    </section>
  );
}
const waves: Word[] = ["hello", "bye", "hello", "hello", "bye"];
export function Surf({ done }: Done) {
  useIntro("surf");
  const [n, set] = useState(0),
    [jump, leap] = useState(false),
    [miss, hint] = useState(false);
  const delay = useDelay(),
    target = waves[n];
  if (n === 5)
    return <Finish done={done} text="별 다섯 개를 모았어!" art="game" />;
  function choose(w: Word) {
    if (target !== w) {
      hint(true);
      void speak(w, target === "hello" ? "nohello" : "nobye");
      return;
    }
    leap(true);
    hint(false);
    effect();
    void speak(w);
    delay(() => {
      set(n + 1);
      leap(false);
      if (n === 4) void speak("win");
    }, 1470);
  }
  return (
    <section className="panel surf">
      <h2>코코에게 인사하고 별을 모아 봐!</h2>
      <div className="sea">
        <div className="stars">
          {waves.map((_, i) => (
            <img
              key={i}
              alt={i < n ? "모은 별" : "빈 별"}
              className={i < n ? "" : "dim"}
              src="/art/star.webp"
            />
          ))}
        </div>
        <img
          key={n}
          className="target"
          src={"/art/" + target + ".webp"}
          alt={names[target]}
        />
        <div className={"surfer " + (jump ? "jump" : "")}>
          <img src="/art/board.webp" alt="서핑하는 루미" />
        </div>
        <img
          className={"catch " + (jump ? "caught" : "")}
          src="/art/star.webp"
          alt="별"
        />
      </div>
      <p role="status" className="note">
        {jump
          ? "야호! 별을 잡았어!"
          : miss
            ? names[target] + "! 다시 골라 봐."
            : names[target]}
      </p>
      <div className="actions">
        {(["hello", "bye"] as const).map((w) => (
          <Answer key={w} answer={w} choose={choose} locked={jump} />
        ))}
      </div>
    </section>
  );
}
export function Gift({ done, received }: Done & { received: boolean }) {
  useIntro("gift");
  const [taps, tap] = useState(0);
  return (
    <section className="panel prize">
      <h2>
        {taps === 3
          ? "아기 용 모모와 친구가 됐어!"
          : "신비한 알을 세 번 두드려 봐!"}
      </h2>
      <button
        className={"egg " + (taps === 3 ? "shine" : "")}
        key={taps}
        disabled={taps === 3}
        aria-label="알 두드리기"
        onClick={() => {
          unlock();
          effect();
          tap(taps + 1);
          if (taps === 2) void speak("reward");
        }}
      >
        <img
          src={taps === 3 ? "/art/momo.webp" : "/art/egg.webp"}
          alt={taps === 3 ? "아기 용 모모" : "보라색 눈이 보이는 알"}
        />
      </button>
      {taps < 3 ? (
        <p className="count">{taps} / 3</p>
      ) : (
        <>
          <p className="note">
            {received
              ? "다시 만나서 반가워!"
              : "첫 번째 알과 별 다섯 개를 받았어!"}
          </p>
          <Continue done={done} text="모험 마치기" />
        </>
      )}
    </section>
  );
}
