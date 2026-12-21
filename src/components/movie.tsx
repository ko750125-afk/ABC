import { useState, useRef, useEffect } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Captions,
} from "lucide-react";
import {
  dialogue,
  playMovie,
  timeline,
  type Mode,
  type Shot,
} from "@/lib/audio";
import { atlas, draw } from "@/lib/stage";

export function Movie({ mode, done }: { mode: Mode; done: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const controls = useRef<(cmd: string) => void>(() => {});
  const [shot, setShot] = useState<Shot>(),
    [paused, pause] = useState(false),
    [sub, subs] = useState(true),
    [end, ended] = useState(false),
    [error, failure] = useState(false),
    [attempt, retry] = useState(0);
  useEffect(() => {
    let disposed = false,
      raf = 0,
      player: ReturnType<typeof playMovie> | undefined;
    Promise.all([timeline(mode), atlas()])
      .then(([cues, art]) => {
        if (disposed) return;
        let frozen = false,
          frame: Shot,
          last = -1,
          finish = false;
        function tick() {
          if (!player || !canvas.current) return;
          frame = player.frame();
          draw(canvas.current, art, mode, frame);
          if (last !== frame.index) {
            setShot(frame);
            last = frame.index;
          }
          if (frame.time >= frame.total) {
            finish = true;
            ended(true);
            player.stop();
            return;
          }
          raf = requestAnimationFrame(tick);
        }
        function start(offset: number) {
          player?.stop();
          cancelAnimationFrame(raf);
          player = playMovie(cues, mode, offset);
          frozen = false;
          pause(false);
          ended(false);
          finish = false;
          tick();
        }
        controls.current = (cmd) => {
          if (cmd === "hidden" && (frozen || finish)) return;
          if ((cmd === "pause" || cmd === "hidden") && !frozen && !finish) {
            player?.stop();
            cancelAnimationFrame(raf);
            frozen = true;
            pause(true);
            return;
          }
          if (cmd === "next" && frame.index === cues.length - 1) return;
          start(
            cmd === "replay" || (finish && cmd === "pause")
              ? 0
              : cmd === "pause"
                ? frame.time
                : cues[Math.max(0, frame.index + (cmd === "next" ? 1 : -1))]
                    .time,
          );
        };
        start(0);
      })
      .catch(() => {
        if (!disposed) failure(true);
      });
    // Background tabs must not continue a lesson without the child.
    const hide = () => {
      if (document.hidden && player && !disposed) controls.current("hidden");
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      player?.stop();
      document.removeEventListener("visibilitychange", hide);
    };
  }, [mode, attempt]);
  const cue = shot?.cue.id,
    line = cue ? dialogue(cue) : null;
  const labels: Record<string, string> = {
    l: "루미",
    c: "코코",
    p: "삐오",
    b: "삐오",
  };
  return (
    <section className="theater">
      <div className="screen">
        <canvas
          ref={canvas}
          width="1440"
          height="810"
          aria-label="루미와 코코의 영어 모험"
        />
        {!shot && !error && <strong>친구들이 오고 있어요…</strong>}
        {error && (
          <button
            onClick={() => {
              failure(false);
              retry(attempt + 1);
            }}
          >
            소리 다시 불러오기
          </button>
        )}
        {(paused || end) && (
          <div className="veil">
            {end ? (
              <button className="primary" onClick={done}>
                다음 모험으로 <Play fill="currentColor" />
              </button>
            ) : (
              <button
                className="round"
                aria-label="계속 보기"
                onClick={() => controls.current("pause")}
              >
                <Play fill="currentColor" />
              </button>
            )}
          </div>
        )}
      </div>
      <div className="subtitle" aria-live="polite">
        {sub &&
          (line ? (
            <>
              <small data-role={line.who}>{labels[line.who]}</small>
              <span lang={"cb".includes(line.who) ? "en" : "ko"}>
                {line.text}
              </span>
            </>
          ) : cue === "wait" ? (
            mode === "song" ? (
              "박수 치며 따라 해 봐!"
            ) : (
              "네 차례야! 소리 내서 말해 봐."
            )
          ) : cue === "hide" ? (
            "삐오는 어디로 갔지?"
          ) : cue === "reveal" ? (
            "찾았다!"
          ) : (
            ""
          ))}
      </div>
      <div className="seek">
        <div
          style={{
            width: end
              ? "100%"
              : ((shot?.cue.time || 0) / (shot?.total || 1)) * 100 + "%",
          }}
        />
      </div>
      <div className="movie-buttons">
        {(
          [
            ["replay", "처음부터", RotateCcw],
            ["back", "이전 대사", SkipBack],
            [
              "pause",
              paused || end ? "재생" : "일시정지",
              paused || end ? Play : Pause,
            ],
            ["next", "다음 대사", SkipForward],
            ["sub", "자막", Captions],
          ] as const
        ).map(([cmd, label, Icon]) => (
          <button
            key={cmd}
            disabled={!shot}
            aria-label={label}
            title={label}
            aria-pressed={cmd === "sub" ? sub : undefined}
            onClick={() => (cmd === "sub" ? subs(!sub) : controls.current(cmd))}
          >
            <Icon />
          </button>
        ))}
      </div>
    </section>
  );
}
