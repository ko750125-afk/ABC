export type Progress = { finished: number[]; date: string; active: number };
export const initial: Progress = { finished: [], date: "", active: 0 };
export function localDay(day = new Date()) {
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()].join("-");
}
export function finish(p: Progress, n: number, today = localDay()): Progress {
  const finished = Array.from(new Set([...p.finished, n]));
  const active =
    Array.from({ length: 8 }, (_, i) => i).find((i) => !finished.includes(i)) ??
    0;
  return {
    finished,
    active,
    date: finished.length === 8 ? p.date || today : "",
  };
}
export function load(): Progress {
  try {
    const p = JSON.parse(localStorage.getItem("abc.v1") || "null");
    if (
      p &&
      Array.isArray(p.finished) &&
      p.finished.every((n: number) => Number.isInteger(n) && n >= 0 && n < 8) &&
      Number.isInteger(p.active) &&
      p.active >= 0 &&
      p.active < 8
    )
      return p;
  } catch {}
  return initial;
}
export function save(p: Progress) {
  try {
    localStorage.setItem("abc.v1", JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}
