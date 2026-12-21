"use client";
import { useEffect, useState } from "react";
import {
  House,
  Play,
  Check,
  ChevronRight,
  ChevronLeft,
  LockKeyhole,
  Volume2,
} from "lucide-react";
import { Movie } from "@/components/movie";
import { Quiz, Speak, Surf, Gift } from "@/components/activities";
import { effect, hush, unlock, speak } from "@/lib/audio";
import { initial, load, save, finish, localDay } from "@/lib/progress";
const titles = [
  "수상한 알",
  "소라 속 목소리",
  "코코와 인사해",
  "별빛 서핑",
  "리듬 파티",
  "삐오를 찾아라!",
  "마지막 도전",
  "알을 깨워 봐!",
];
const types = [
  "이야기",
  "듣기",
  "따라 말하기",
  "게임",
  "리듬",
  "미니 극장",
  "복습",
  "보상",
];
const covers = [
  "cover",
  "listen",
  "speak",
  "game",
  "music",
  "beach",
  "hello",
  "jungle",
];
export default function Page() {
  const [progress, update] = useState(initial),
    [active, show] = useState(-1),
    [problem, warn] = useState(false),
    [day, today] = useState(""),
    [ready, enable] = useState(false);
  useEffect(() => {
    const hydrate = () => {
      update(load());
      today(localDay());
      enable(true);
    };
    const init = requestAnimationFrame(hydrate);
    const refresh = () => today(localDay());
    window.addEventListener("focus", refresh);
    const timer = setInterval(refresh, 60000);
    return () => {
      cancelAnimationFrame(init);
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  function begin(n: number, p = progress) {
    unlock();
    hush();
    const next = n === -1 || p.date ? p : { ...p, active: n };
    if (n >= 0) {
      warn(!save(next));
      update(next);
    }
    show(n);
    window.scrollTo(0, 0);
  }
  function done() {
    effect();
    const next = finish(progress, active);
    warn(!save(next));
    update(next);
    const dest =
      active === 7
        ? -1
        : active === 6 && next.finished.length < 7
          ? next.active
          : active + 1;
    begin(dest, next);
  }
  const complete = !!progress.date;
  const count = progress.finished.length;
  const current = complete ? 0 : progress.active;
  const number = String(active + 1).padStart(2, "0");
  return (
    <main className={active === -1 ? "home" : "lesson"}>
      <header>
        <button
          className="brand"
          onClick={() => begin(-1)}
          aria-label="ABC 아일랜드 홈"
        >
          <img alt="" src="/art/egg.webp" />
          <span>
            <b>A</b>
            <b>B</b>
            <b>C</b>
          </span>
          아일랜드
        </button>
        <div className="flex items-center gap-3">
          {active === -1 ? (
            <>
              <div className="wallet" aria-label="모은 별">
                <img src="/art/star.webp" alt="별" />
                {complete ? 5 : 0}
              </div>
              <button
                className="guide"
                aria-label="음성 안내"
                onClick={() => void speak("ready")}
              >
                <Volume2 />
              </button>
            </>
          ) : (
            <button className="exit" onClick={() => begin(-1)}>
              <House size={20} />
              모험 홈
            </button>
          )}
        </div>
      </header>
      {problem && (
        <p role="alert">이 브라우저에서는 진도를 저장할 수 없어요.</p>
      )}
      {active === -1 ? (
        <div className="dashboard">
          <section className="hero">
            <img
              fetchPriority="high"
              className="hero-art"
              src="/art/cover.webp"
              alt="반짝이는 알에 숨은 아기 용과 탐험대"
            />
            <div className="hero-text">
              <span className="day">
                DAY 01 <i />
                {complete ? "모험 완료" : "오늘의 모험"}
              </span>
              <h1>
                알 속에서
                <br />
                <em>누가 말했지?</em>
              </h1>
              <div className="vocab">
                Hello! <i /> Bye!
              </div>
              <button
                disabled={!ready}
                className="primary start"
                onClick={() => begin(current)}
              >
                <Play fill="currentColor" />
                {complete
                  ? "다시 보기"
                  : count || current
                    ? "이어서 모험하기"
                    : "모험 시작"}
              </button>
            </div>
            {complete && (
              <img className="pet" src="/art/momo.webp" alt="친구가 된 모모" />
            )}
          </section>
          <div className="section-title">
            <h2>{complete ? "다시 즐기는 모험" : "오늘의 미션"}</h2>
            <div className="meter">
              <span>
                <b>{count}</b> / 8
              </span>
              <div>
                <div style={{ width: count * 12.5 + "%" }} />
              </div>
            </div>
            <div className="arrows">
              {[-1, 1].map((k) => (
                <button
                  key={k}
                  aria-label={k < 0 ? "앞 미션" : "뒤 미션"}
                  onClick={() =>
                    document
                      .getElementById("cards")
                      ?.scrollBy({
                        left:
                          k *
                          document.getElementById("cards")!.clientWidth *
                          0.94,
                        behavior: "smooth",
                      })
                  }
                >
                  {k === 1 ? <ChevronRight /> : <ChevronLeft />}
                </button>
              ))}
            </div>
          </div>
          <div className="cards" id="cards">
            {titles.map((title, i) => {
              const checked = progress.finished.includes(i),
                locked = i === 7 && count < 7;
              return (
                <button
                  key={title}
                  disabled={locked || !ready}
                  onClick={() => begin(i)}
                  className={
                    "card " + (i === current && !complete ? "current" : "")
                  }
                >
                  <div className="photo">
                    <img src={"/art/" + covers[i] + ".webp"} alt="" />
                    {i === 5 && (
                      <img className="cutout" src="/art/pip.webp" alt="" />
                    )}
                    {i === 7 && (
                      <img
                        className="cutout"
                        src={complete ? "/art/momo.webp" : "/art/egg.webp"}
                        alt=""
                      />
                    )}
                    <span className={"num " + (checked ? "checked" : "")}>
                      {checked ? (
                        <Check size={18} strokeWidth={4} />
                      ) : locked ? (
                        <LockKeyhole size={16} />
                      ) : (
                        i + 1
                      )}
                    </span>
                  </div>
                  <div className="label">
                    <small>{types[i]}</small>
                    <strong>{title}</strong>
                  </div>
                </button>
              );
            })}
          </div>
          {complete ? (
            <p className="notice">
              {progress.date === day
                ? "오늘의 모험을 마쳤어! 좋아하는 미션을 다시 해 봐."
                : "첫 모험을 마쳤어! 다음 이야기는 준비 중이야."}
            </p>
          ) : (
            <p className="notice">
              미션 7개를 마치면 신비한 알을 깨울 수 있어!
            </p>
          )}
        </div>
      ) : (
        <div className="adventure" key={active}>
          <div className="track">
            <span>{number}</span>
            <h1>{titles[active]}</h1>
            <div>
              {titles.map((v, i) => (
                <i
                  key={v}
                  className={
                    i === active
                      ? "here"
                      : progress.finished.includes(i)
                        ? "ok"
                        : ""
                  }
                />
              ))}
            </div>
          </div>
          {active === 0 || active === 4 || active === 5 ? (
            <Movie
              mode={active === 0 ? "lesson" : active === 4 ? "song" : "film"}
              done={done}
            />
          ) : active === 1 || active === 6 ? (
            <Quiz review={active === 6} done={done} />
          ) : active === 2 ? (
            <Speak done={done} />
          ) : active === 3 ? (
            <Surf done={done} />
          ) : (
            <Gift done={done} received={complete} />
          )}
        </div>
      )}
    </main>
  );
}
