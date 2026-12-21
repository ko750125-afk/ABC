import voicePack from "./voice.json";
import { scenes, type Scene } from "./course";
import day from "./day-lines.json";
import day02 from "./day02-lines.json";
import day03 from "./day03-lines.json";
import day04 from "./day04-lines.json";
import day05 from "./day05-lines.json";
import weekend from "./weekend-lines.json";
import legacy from "./lines.json";
const lines = { ...legacy, ...day, ...day02, ...day03, ...day04, ...day05, ...weekend };
export type Key = keyof typeof lines;
export type Cue = {
  id: Key | "wait" | "hide" | "reveal";
  time: number;
  duration: number;
  voice?: AudioBuffer;
  phonemes?: number[];
};
export type Shot = {
  cue: Cue;
  elapsed: number;
  index: number;
  time: number;
  total: number;
  open: number;
};
export type Mode = Scene | "coach" | "day02" | "lesson" | "song" | "film";
export const lesson: (Key | number)[] = [
  "start",
  "pop",
  "peek",
  "friend",
  "hello",
  "what",
  "mean",
  "slowhello",
  "try",
  4,
  "again",
  "with",
  "hello",
  3,
  "sleep",
  "leave",
  "bye",
  "meaning",
  "slowbye",
  "wave",
  4,
  "later",
  "meet",
  "hello",
  "part",
  "bye",
  "go",
];
export const film: (Key | number | "hide" | "reveal")[] = [
  "film",
  "hide",
  "find",
  "reveal",
  "ans",
  "double",
  "hide",
  "find",
  "reveal",
  "ans",
  "bye",
  "birdbye",
  "hide",
  "find",
  "reveal",
  "hello",
  "birdbye",
  "bye",
];
const song: (Key | number)[] = [
  "song",
  "double",
  2.4,
  "double",
  2.4,
  "twobye",
  2.4,
  "twobye",
  2.4,
  "hello",
  "bye",
  "hello",
  "bye",
  "double",
  "twobye",
];
let ctx: AudioContext;
const buffers = new Map<string, Promise<AudioBuffer>>();
export function unlock() {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}
export function decode(k: Key) {
  if (!buffers.has(k)) {
    const promise = fetch(
      Object.hasOwn(weekend, k)
        ? "/weekend/" + k + ".wav"
        : Object.hasOwn(day05, k)
        ? "/day05/" + k + ".wav"
        : Object.hasOwn(day04, k)
        ? "/day04/" + k + ".wav"
        : Object.hasOwn(day03, k)
          ? "/day03/" + k + ".wav"
          : Object.hasOwn(day02, k)
            ? "/day02/" + k + ".wav"
            : Object.hasOwn(day, k)
              ? "/day01/" + k + ".wav"
              : voicePack.folder + k + "." + voicePack.ext,
    )
      .then((r) => r.arrayBuffer())
      .then((b) => ctx.decodeAudioData(b))
      .catch((err) => {
        buffers.delete(k);
        throw err;
      });
    buffers.set(k, promise);
  }
  return buffers.get(k)!;
}
// Each mouth pose samples a small window of the same waveform being played.
function envelope(buffer: AudioBuffer) {
  const data = buffer.getChannelData(0),
    step = Math.round(buffer.sampleRate / 30),
    peaks = [];
  for (let i = 0; i < data.length; i += step) {
    let power = 0;
    for (let j = i; j < i + step; j++) power += (data[j] || 0) ** 2;
    peaks.push(Math.sqrt(power / step));
  }
  const reference =
    [...peaks].sort((a, b) => b - a)[Math.floor(peaks.length * 0.09)] || 0.12;
  return peaks.map((v) =>
    Math.min(1, Math.max(0, (v / reference - 0.043) * 1.13)),
  );
}
export async function timeline(mode: Mode, clips: Key[] = []) {
  const list =
    mode === "lesson"
      ? lesson
      : mode === "film"
        ? film
        : mode === "song"
          ? song
          : mode === "coach" || mode === "day02"
            ? clips
            : scenes[mode];
  const tracks = await Promise.all(
    list.map((k) =>
      typeof k === "number" || k === "hide" || k === "reveal"
        ? null
        : decode(k),
    ),
  );
  let time = 0;
  return list.map((item, i): Cue => {
    const voice = tracks[i] || undefined;
    const id = typeof item === "number" ? "wait" : item;
    const duration =
      typeof item === "number"
        ? item
        : mode === "song" && i > 0
          ? Math.max(1, Math.ceil((voice?.duration || 0) / 2.4)) * 2.4
          : voice
            ? voice.duration + (mode === "film" ? 0.95 : 0.48)
            : 1.65;
    const cue: Cue = {
      id,
      time,
      duration,
      voice,
      phonemes: voice && envelope(voice),
    };
    time += duration;
    return cue;
  });
}
function note(
  bus: AudioNode,
  at: number,
  hz: number,
  dur: number,
  level: number,
  type: OscillatorType = "sine",
  end?: number,
) {
  const o = ctx.createOscillator(),
    v = ctx.createGain();
  o.type = type;
  o.frequency.value = hz;
  if (end) o.frequency.exponentialRampToValueAtTime(end, at + dur);
  v.gain.setValueAtTime(0, at);
  v.gain.linearRampToValueAtTime(level, at + 0.012);
  v.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(v).connect(bus);
  o.start(at);
  o.stop(at + dur + 0.01);
}
export function effect(good = true) {
  const a = unlock();
  (good ? [523, 659, 784, 1047] : [440, 370]).forEach((f, i) =>
    note(a.destination, a.currentTime + i * 0.085, f, 0.34, 0.09),
  );
}
let voiceSession = 0,
  active: AudioBufferSourceNode | undefined;
export function hush() {
  voiceSession++;
  active?.stop();
  active = undefined;
}
export async function speak(...keys: Key[]) {
  hush();
  const session = voiceSession;
  const audio = unlock();
  for (const k of keys) {
    const b = await decode(k);
    if (session !== voiceSession) return;
    const src = audio.createBufferSource();
    src.buffer = b;
    src.connect(audio.destination);
    active = src;
    await new Promise<void>((resolve) => {
      src.onended = () => resolve();
      src.start();
    });
    if (session !== voiceSession) return;
    active = undefined;
  }
}
export function playMovie(cues: Cue[], mode: Mode, offset: number, rate = 1) {
  const start = ctx.currentTime + 0.045 - offset / rate,
    bus = ctx.createGain();
  bus.connect(ctx.destination);
  const last = cues[cues.length - 1],
    total = last.time + last.duration;
  for (const c of cues) {
    if (c.time + c.duration <= offset) continue;
    if (c.voice && c.time + c.voice.duration > offset) {
      const source = ctx.createBufferSource();
      source.buffer = c.voice;
      source.playbackRate.value = rate;
      source.connect(bus);
      source.start(
        start + Math.max(offset, c.time) / rate,
        Math.max(0, offset - c.time),
      );
    }
    if (
      c.time >= offset &&
      ["pop", "reveal", "again", "hide", "peek", "wait"].includes(c.id)
    ) {
      const f = c.id === "hide" ? 700 : 350;
      note(
        bus,
        start + c.time,
        f,
        0.34,
        0.08,
        "sine",
        c.id === "hide" ? 160 : 965,
      );
    }
  }
  const beat = mode === "song" ? 0.6 : 0.8,
    origin = mode === "song" ? cues[1].time : 0;
  const melody = [
    523, 659, 784, 659, 880, 784, 659, 587, 523, 659, 784, 988, 880, 784, 587,
    523,
  ];
  for (
    let i = 0;
    mode !== "coach" && mode !== "day02" && origin + i * beat < total;
    i++
  ) {
    const t = origin + i * beat;
    if (t < offset) continue;
    const at = start + t,
      f = melody[i % 16];
    if (mode === "song") {
      note(bus, at, 135, 0.21, 0.16, "sine", 46);
      note(bus, at, f / 4, 0.47, 0.08, "triangle");
      note(bus, at + 0.29, f, 0.32, 0.065, "triangle");
      if (i % 2 === 1) note(bus, at, 1430, 0.095, 0.044, "triangle", 340);
    } else if (i % 2 === 0) {
      note(bus, at, f, 0.65, 0.022);
      note(bus, at + 0.22, f * 1.5, 0.74, 0.014);
    }
  }
  return {
    stop: () => bus.disconnect(),
    frame(): Shot {
      const time = Math.max(offset, (ctx.currentTime - start) * rate);
      let index = cues.findIndex((c) => c.time + c.duration > time);
      if (index === -1) index = cues.length - 1;
      const cue = cues[index],
        elapsed = Math.max(0, time - cue.time);
      return {
        time,
        total,
        index,
        cue,
        elapsed,
        open: cue.phonemes?.[Math.round(elapsed * 30)] || 0,
      };
    },
  };
}
export function dialogue(id: Cue["id"]) {
  return id === "wait" || id === "hide" || id === "reveal" ? null : lines[id];
}
