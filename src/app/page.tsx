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
import { Weekend, DAY06_END } from "@/components/weekend";
import { Day05 } from "@/components/day05";
import { Day04 } from "@/components/day04";
import { Day03 } from "@/components/day03";
import { Day02 } from "@/components/day02";
import { Writing } from "@/components/writing";
import { Movie } from "@/components/movie";
import { Choose, Talk } from "@/components/practice";
import {
  chapter,
  assessment,
  fresh,
  readDay,
  storageKey,
  marks,
  type RecordDay,
  type Result,
  type Say,
} from "@/lib/course";
import { localDay } from "@/lib/progress";
import { effect, hush, unlock, speak } from "@/lib/audio";
const titles = [
  "누구의 공일까?",
  "사과를 든 개미",
  "바나나 소동",
  "자동차 속 소리",
  "이름을 알려 줘",
  "파도 속 보물",
  "혼자 해 보기",
  "모모의 비밀",
];
const types = [
  "첫인사",
  "A a · 쓰기",
  "B b · 쓰기",
  "C c · 쓰기",
  "묻고 답하기",
  "듣고 말하기",
  "실력 확인",
  "작별 인사",
];
const covers = [
  "mystery",
  "walk",
  "hug",
  "drive",
  "speak",
  "game",
  "return",
  "jungle",
];
function ResultCard({ record }: { record: RecordDay }) {
  const missed = record.answers.filter((x) => !x.first);
  const names: Record<Say, string> = {
    introduce: "내 이름",
    ask: "이름 묻기",
    apple: "apple",
    ball: "ball",
    cat: "cat",
    solo: "혼자 대답",
  };
  return (
    <details className="dayReport" open>
      <summary>보호자와 함께 보는 DAY 01 기록</summary>
      <div>
        {(["picture", "pair", "initial"] as const).map((k, i) => {
          const a = record.answers.filter((x) => x.kind === k);
          return (
            <strong key={k}>
              {["그림 듣기", "대소문자", "첫소리"][i]}　
              {a.filter((x) => x.first).length} / {i ? 3 : 6}
            </strong>
          );
        })}
      </div>
      <p>첫 시도에 맞힌 수예요.　직접 쓴 글자　A a · B b · C c</p>
      {missed.length > 0 && (
        <p>
          다시 연습할 것　
          {missed
            .map(
              (x) =>
                (x.kind === "initial" ? "첫소리 " : "") +
                x.voice.replace("letter", ""),
            )
            .join(" · ")}
        </p>
      )}
      <h3>말하기 · 아이가 직접 고른 기록</h3>
      {marks.map((v, i) => {
        const list = (Object.keys(names) as Say[])
          .filter((k) => record.spoken[k] === i)
          .map((k) => names[k]);
        return list.length ? (
          <p key={v}>
            {v}　{list.join(" · ")}
          </p>
        ) : null;
      })}
    </details>
  );
}
function Egg({ done }: { done: () => void }) {
  const [taps, tap] = useState(0);
  return (
    <section className="panel practice hatch">
      <h2>{taps === 3 ? "모모가 깨어났어!" : "알을 세 번 두드려 줘!"}</h2>
      <button
        key={taps}
        disabled={taps === 3}
        aria-label="알 두드리기"
        onClick={() => {
          tap(taps + 1);
          effect();
        }}
      >
        <img src={taps === 3 ? "/art/momo.webp" : "/art/egg.webp"} alt="" />
      </button>
      {taps < 3 ? (
        <h2>{taps} / 3</h2>
      ) : (
        <button className="primary" onClick={done}>
          비밀 메시지 보기 <ChevronRight />
        </button>
      )}
    </section>
  );
}
export default function Page() {
  const [weekend, setWeekend] = useState<6 | 7 | null>(null);
  const [day5Done, setDay5Done] = useState(false),
    [day5When, setDay5When] = useState("");
  const [day6Done, setDay6Done] = useState(false),
    [day6When, setDay6When] = useState("");
  function readDay5() {
    try {
      const p = JSON.parse(
        localStorage.getItem("abc.island.day05.v1") || "null",
      );
      setDay5Done(!!p?.done || p?.index >= 34);
      setDay5When(p?.completedAt || "");
    } catch {}
  }
  function readDay6() {
    try {
      const p = JSON.parse(
        localStorage.getItem("abc.island.day06.v1") || "null",
      );
      setDay6Done(!!p?.done || p?.index >= DAY06_END);
      setDay6When(p?.completedAt || "");
    } catch {}
  }
  const [day5, setDay5] = useState(false);
  const [day4Done, setDay4Done] = useState(false),
    [day4When, setDay4When] = useState("");
  function readDay4() {
    try {
      const p = JSON.parse(
        localStorage.getItem("abc.island.day04.v1") || "null",
      );
      setDay4Done(!!p?.done || p?.index >= 28);
      setDay4When(p?.completedAt || "");
    } catch {}
  }
  const [day4, setDay4] = useState(false);
  const [day3Done, setDay3Done] = useState(false),
    [day3When, setDay3When] = useState("");
  function readDay3() {
    try {
      const p = JSON.parse(
        localStorage.getItem("abc.island.day03.v1") || "null",
      );
      setDay3Done(p?.index >= 25);
      setDay3When(p?.completedAt || "");
    } catch {}
  }
  const [day3, setDay3] = useState(false);
  const [day2Done, setDay2Done] = useState(false);
  const [day2When, setDay2When] = useState("");
  function readDay2() {
    try {
      const p = JSON.parse(
        localStorage.getItem("abc.island.day02.v1") || "null",
      );
      setDay2Done(p?.index >= (p?.version === 2 ? 27 : 25));
      setDay2When(p?.completedAt || "");
    } catch {}
  }
  const [day2, setDay2] = useState(false);
  const [progress, update] = useState(fresh),
    [pos, setPos] = useState(fresh),
    [active, show] = useState(-1),
    [ready, enable] = useState(false),
    [writing, setWriting] = useState(false),
    [problem, warn] = useState(false),
    [day, today] = useState("");
  useEffect(() => {
    const check = () => {
      hush();
      setWriting(location.hash === "#writing");
      show(-1);
      window.scrollTo(0, 0);
    };
    const id = requestAnimationFrame(() => {
      readDay2();
      readDay3();
      readDay4();
      readDay5();
      readDay6();
      const p = readDay();
      update(p);
      setPos(p);
      today(localDay());
      enable(true);
      check();
    });
    window.addEventListener("hashchange", check);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("hashchange", check);
    };
  }, []);
  function home() {
    hush();
    if (location.hash === "#writing")
      history.replaceState(null, "", location.pathname + location.search);
    setWriting(false);
    show(-1);
    window.scrollTo(0, 0);
  }
  function begin(n: number) {
    unlock();
    hush();
    setPos(
      !progress.date && n === progress.position
        ? progress
        : { ...fresh, position: n },
    );
    show(n);
    window.scrollTo(0, 0);
  }
  const complete = !!progress.date,
    count = complete ? 8 : progress.position,
    current = complete ? 0 : progress.position;
  const number = String(active + 1).padStart(2, "0");
  const replay = complete || active < progress.position;
  function persist(p: RecordDay) {
    setPos(p);
    if (replay) return;
    update(p);
    try {
      localStorage.setItem(storageKey, JSON.stringify(p));
    } catch {
      warn(true);
    }
  }
  function advance(change: Partial<RecordDay> = {}) {
    hush();
    const p = { ...pos, ...change };
    p.step++;
    if (p.step >= chapter[active].length) {
      if (replay) {
        home();
        return;
      }
      if (active === 7) {
        effect();
        p.date = localDay();
        today(p.date);
        p.step = 0;
        persist(p);
        home();
        return;
      }
      p.position++;
      p.step = 0;
      show(p.position);
    }
    if (chapter[p.position][p.step] === "check") p.queue = assessment();
    persist(p);
    window.scrollTo(0, 0);
  }
  const step = chapter[active]?.[pos.step];
  function activity() {
    if (!step) return null;
    if (step === "break")
      return (
        <section className="panel practice restDay">
          <img src="/art/drive.webp" alt="고양이가 탄 차" />
          <div>
            <img src="/art/bag.webp" alt="가방" />
            <img src="/art/ball.webp" alt="공" />
          </div>
          <h2>세 쌍을 다 썼어!</h2>
          <p>잠깐 쉬었다가 공의 주인을 만나자.</p>
          <div className="choiceBar">
            <button onClick={home}>쉬었다 할래</button>
            <button className="primary" onClick={() => advance()}>
              계속할래 <Play />
            </button>
          </div>
        </section>
      );
    if (step === "egg") return <Egg done={() => advance()} />;
    if (step === "check") {
      const q = pos.queue[0];
      const found = (x: Result) => x.kind === q.kind && x.voice === q.voice;
      const prev = pos.answers.find(found);
      function log(first: boolean) {
        return prev
          ? pos.answers
          : [...pos.answers, { kind: q.kind, voice: q.voice, first }];
      }
      return (
        <Choose
          q={q}
          prior={pos.prior}
          count={Math.min(12, pos.answers.length + (prev ? 0 : 1))}
          repeat={!!prev?.retried}
          miss={() => {
            if (!prev) persist({ ...pos, answers: log(false) });
          }}
          next={(first, prior) => {
            const answers = log(first),
              entry = answers.find(found)!;
            const queue = pos.queue.slice(1);
            if (!entry.first && !entry.retried) {
              queue.push({ ...q, guide: undefined });
            }
            const change = {
              answers: answers.map((x) =>
                found(x) ? { ...x, retried: !x.first } : x,
              ),
              queue,
              prior,
            };
            if (queue.length) persist({ ...pos, ...change });
            else advance(change);
          }}
        />
      );
    }
    if (typeof step === "string")
      return <Movie mode={step} done={() => advance()} />;
    if ("write" in step)
      return <Writing pair={step.write} exit={() => advance()} />;
    if ("say" in step)
      return (
        <Talk
          id={step.say}
          done={(grade) =>
            advance({ spoken: { ...pos.spoken, [step.say]: grade } })
          }
        />
      );
    return (
      <Choose
        q={step}
        prior={pos.prior}
        next={(_, prior) => advance({ prior })}
      />
    );
  }
  if (weekend)
    return (
      <Weekend
        key={weekend}
        day={weekend}
        exit={() => {
          setWeekend(null);
          readDay6();
        }}
      />
    );
  if (day5)
    return (
      <Day05
        exit={() => {
          setDay5(false);
          readDay5();
        }}
      />
    );
  if (day4)
    return (
      <Day04
        exit={() => {
          setDay4(false);
          readDay4();
        }}
      />
    );
  if (day3)
    return (
      <Day03
        exit={() => {
          setDay3(false);
          readDay3();
        }}
      />
    );
  if (day2)
    return (
      <Day02
        exit={() => {
          setDay2(false);
          readDay2();
        }}
      />
    );
  return (
    <main className={active === -1 && !writing ? "home" : "lesson"}>
      <header>
        <button className="brand" onClick={home} aria-label="ABC 아일랜드 홈">
          <img alt="" src="/art/egg.webp" />
          <span>
            <b>A</b>
            <b>B</b>
            <b>C</b>
          </span>
          아일랜드
        </button>
        <div className="flex items-center gap-3">
          {active === -1 && !writing ? (
            <>
              <div className="wallet" aria-label="모은 별">
                <img src="/art/star.webp" alt="별" />
                {complete ? 5 : 0}
              </div>
              <button
                className="guide"
                aria-label="음성 안내"
                onClick={() => void speak("greet")}
              >
                <Volume2 />
              </button>
            </>
          ) : (
            <button className="exit" onClick={home}>
              <House size={20} />
              모험 홈
            </button>
          )}
        </div>
      </header>
      {problem && (
        <p role="alert">이 브라우저에서는 진도를 저장할 수 없어요.</p>
      )}
      {active === -1 && !writing ? (
        <div className="dashboard">
          <section className="hero">
            <img
              fetchPriority="high"
              className="hero-art"
              src="/art/mystery.webp"
              alt="알에서 튀어나온 공과 고양이를 만난 탐험대"
            />
            <div className="hero-text">
              <span className="day">
                DAY 01 <i />
                {complete ? "모험 완료" : "오늘의 모험"}
              </span>
              <h1>
                누구의
                <br />
                <em>공일까?</em>
              </h1>
              <div className="vocab">
                Aa Bb Cc <i /> 단어 6개 <i /> 자기소개
              </div>
              <button
                disabled={!ready}
                className="primary start"
                onClick={() => begin(current)}
              >
                <Play fill="currentColor" />
                {complete
                  ? "첫 장면 다시 보기"
                  : count || current || progress.step
                    ? "이어서 모험하기"
                    : "모험 시작"}
              </button>
            </div>
            {complete && (
              <img className="pet" src="/art/momo.webp" alt="친구가 된 모모" />
            )}
          </section>
          <button
            className="write-link"
            disabled={!ready || !complete || progress.date === day}
            onClick={() => {
              unlock();
              setDay2(true);
            }}
          >
            <img src="/art/d2-tiger.webp" alt="" />
            <div>
              <strong>DAY 02 · 사라진 T</strong>
              <span>
                {!ready
                  ? "진도를 불러오는 중이에요"
                  : !complete
                    ? "DAY 01을 마치면 열려요"
                    : progress.date === day
                      ? "내일 새로운 모험이 열려요"
                      : "T t · M m · 호랑이와 보물 지도"}
              </span>
            </div>
            {!ready || !complete || progress.date === day ? (
              <LockKeyhole aria-label="잠김" />
            ) : (
              <ChevronRight />
            )}
          </button>
          <button
            className="write-link"
            disabled={
              !ready || !day2Done || (day2When !== "" && day2When === day)
            }
            onClick={() => {
              unlock();
              setDay3(true);
            }}
          >
            <img src="/art/d3-pig.webp" alt="" />
            <div>
              <strong>DAY 03 · 보물 지도</strong>
              <span>
                {!ready
                  ? "진도를 불러오는 중이에요"
                  : !day2Done
                    ? "DAY 02를 마치면 열려요"
                    : day2When === day
                      ? "내일 새로운 모험이 열려요"
                      : "S s · P p · 돼지를 찾아보자"}
              </span>
            </div>
            {!ready || !day2Done || (day2When !== "" && day2When === day) ? (
              <LockKeyhole aria-label="잠김" />
            ) : (
              <ChevronRight />
            )}
          </button>
          <button
            className="write-link"
            disabled={
              !ready || !day3Done || (day3When !== "" && day3When === day)
            }
            onClick={() => {
              unlock();
              setDay4(true);
            }}
          >
            <img src="/art/d4-insect.webp" alt="" />
            <div>
              <strong>DAY 04 · 곤충 탐정</strong>
              <span>
                {!ready
                  ? "진도를 불러오는 중이에요"
                  : !day3Done
                    ? "DAY 03을 마치면 열려요"
                    : day3When === day
                      ? "내일 새로운 모험이 열려요"
                      : "I i · N n · 곤충 탐정 놀이"}
              </span>
            </div>
            {!ready || !day3Done || (day3When !== "" && day3When === day) ? (
              <LockKeyhole aria-label="잠김" />
            ) : (
              <ChevronRight />
            )}
          </button>
          <button
            className="write-link"
            disabled={
              !ready || !day4Done || (day4When !== "" && day4When === day)
            }
            onClick={() => {
              unlock();
              setDay5(true);
            }}
          >
            <img src="/art/d5-dog.webp" alt="" />
            <div>
              <strong>DAY 05 · 섬의 동물원</strong>
              <span>
                {!ready
                  ? "진도를 불러오는 중이에요"
                  : !day4Done
                    ? "DAY 04를 마치면 열려요"
                    : day4When === day
                      ? "내일 새로운 모험이 열려요"
                      : "D d · O o · 동물 친구들을 만나자"}
              </span>
            </div>
            {!ready || !day4Done || (day4When !== "" && day4When === day) ? (
              <LockKeyhole aria-label="잠김" />
            ) : (
              <ChevronRight />
            )}
          </button>
          <button
            className="write-link"
            disabled={
              !ready || !day5Done || (day5When !== "" && day5When === day)
            }
            onClick={() => {
              unlock();
              setWeekend(6);
            }}
          >
            <img src="/art/d6-shop.webp" alt="" />
            <div>
              <strong>DAY 06 · 가게 열기</strong>
              <span>
                {!ready
                  ? "진도를 불러오는 중이에요"
                  : !day5Done
                    ? "DAY 05를 마치면 열려요"
                    : day5When === day
                      ? "내일 새로운 모험이 열려요"
                      : "가게 놀이 · 부탁하고 건네기"}
              </span>
            </div>
            {!ready || !day5Done || (day5When !== "" && day5When === day) ? (
              <LockKeyhole aria-label="잠김" />
            ) : (
              <ChevronRight />
            )}
          </button>
          <button
            className="write-link"
            disabled={
              !ready || !day6Done || (day6When !== "" && day6When === day)
            }
            onClick={() => {
              unlock();
              setWeekend(7);
            }}
          >
            <img src="/art/d7-path.webp" alt="" />
            <div>
              <strong>DAY 07 · 모모의 첫 여행</strong>
              <span>
                {!ready
                  ? "진도를 불러오는 중이에요"
                  : !day6Done
                    ? "DAY 06을 마치면 열려요"
                    : day6When === day
                      ? "내일 새로운 모험이 열려요"
                      : "첫 주 종합 모험 · 읽고 말하기"}
              </span>
            </div>
            {!ready || !day6Done || (day6When !== "" && day6When === day) ? (
              <LockKeyhole aria-label="잠김" />
            ) : (
              <ChevronRight />
            )}
          </button>
          {complete && <ResultCard record={progress} />}
          <a href="#writing" className="write-link" aria-label="알파벳 쓰기">
            <img src="/art/writing.webp" alt="" />
            <div>
              <strong>알파벳 쓰기</strong>
              <span>오늘은 A a · B b · C c</span>
            </div>
            <ChevronRight />
          </a>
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
                    document.getElementById("cards")?.scrollBy({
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
              const checked = i < count,
                locked = i > count;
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
                : "두 번째 모험에서 사라진 T를 찾아보자!"}
            </p>
          ) : (
            <p className="notice">
              약 15분 · 글자 세 쌍을 쓰고 잠깐 쉬어도 돼!
            </p>
          )}
        </div>
      ) : writing ? (
        <Writing exit={home} />
      ) : (
        <div className="adventure" key={active}>
          <div className="track">
            <span>{number}</span>
            <h1>{titles[active]}</h1>
            <div>
              {titles.map((v, i) => (
                <i
                  key={v}
                  className={i === active ? "here" : i < count ? "ok" : ""}
                />
              ))}
            </div>
          </div>
          <div
            key={
              pos.step +
              "-" +
              pos.queue.length +
              "-" +
              pos.queue[0]?.voice +
              "-" +
              pos.answers.filter((a) => a.retried).length
            }
            className="activity"
          >
            {activity()}
          </div>
        </div>
      )}
    </main>
  );
}
