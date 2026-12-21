import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  copyFileSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import lines from "../src/lib/lines.json" with { type: "json" };
const model = "gemini-3.8-flash-tts";
const url = "https://generativelanguage.googleapis.com/v1beta/interactions";
const roles = {
  l: [
    "Zephyr",
    "루미",
    "한국어 표준어를 쓰는 다정하고 활기찬 여우 탐험가. 초등학교 2학년 친구 한 명에게 바로 옆에서 이야기하듯, 웃음기와 호기심을 담아 자연스럽고 또렷하게. 아이가 생각할 틈을 주며 짧게 호흡해.",
  ],
  p: [
    "Puck",
    "삐오",
    "한국어로 말하는 작고 호기심 많은 병아리. 밝고 경쾌한 목소리, 깜짝 놀랄 때도 사랑스럽게. 짧고 생생한 반응을 살려 줘.",
  ],
  c: [
    "Leda",
    "코코",
    "A friendly, bright animated rabbit greeting one young learner in clear, natural General American English. Smile warmly. Keep the natural vowel glide and word stress, with no extra words.",
  ],
  b: [
    "Puck",
    "삐오",
    "A curious little animated chick, with a light playful bounce; clear natural American English.",
  ],
};
const direction = {
  start:
    "첫 마디는 작은 비밀을 나누듯 살짝 속삭이고, 풀숲을 바라보듯 호기심을 키워 줘.",
  pop: "알이 튀어 오르는 순간 깜짝 놀라서 외쳐 줘.",
  peek: "무서움보다 신기함이 앞서는 목소리로.",
  sleep: "잠든 친구가 깨지 않게 살짝 목소리를 낮춰 줘.",
  song: "마지막 네 박자는 같은 간격으로 신나게 세어 줘.",
  find: "Call out gently with rising intonation as you look for a hidden friend.",
  double: "Two short rhythmic calls in an even beat.",
  twobye: "Two short rhythmic farewell calls in an even beat.",
  hello: "A delighted first greeting, stress the second syllable.",
  bye: "One warm farewell as you wave to a friend.",
  slowhello:
    "At about two thirds of normal speed, say one continuous greeting. Keep the first syllable unstressed and gently lengthen the stressed second vowel.",
  slowbye:
    "At about two thirds of normal speed, gently lengthen the vowel glide in one connected syllable.",
  reward: "친구를 만난 기쁨을 가득 담아, 마지막 인사는 부드럽게.",
};
export function payload(id) {
  if (!Object.hasOwn(lines, id) || !/^\w+$/.test(id))
    throw Error("알 수 없는 대사");
  const { who, text } = lines[id];
  if (!Object.hasOwn(roles, who) || !text?.trim() || text.length > 256)
    throw Error("대본 확인 필요");
  const [voice, , style] = roles[who];
  return {
    model,
    input: [
      {
        type: "user_input",
        content: [
          {
            type: "text",
            text,
            annotations: [
              {
                type: "speech_metadata",
                style: [style, direction[id]].filter(Boolean).join(" "),
              },
            ],
          },
        ],
      },
    ],
    response_format: { type: "audio" },
    generation_config: { speech_config: [{ voice }] },
    store: false,
  };
}
const keyOf = (data) =>
  createHash("sha256").update(JSON.stringify(data)).digest("hex").slice(0, 16);
export function checkWav(buf, maxSeconds = 20) {
  const invalid = () => {
    throw Error("24kHz 단일 채널 PCM WAV가 비어 있거나 손상됨");
  };
  if (
    buf.length < 44 ||
    buf.length > 48000 * maxSeconds + 8192 ||
    buf.toString("ascii", 0, 4) !== "RIFF" ||
    buf.toString("ascii", 8, 12) !== "WAVE" ||
    buf.readUInt32LE(4) + 8 !== buf.length
  )
    invalid();
  let fmt = false,
    data;
  for (let at = 12; at + 8 <= buf.length;) {
    const tag = buf.toString("ascii", at, at + 4),
      size = buf.readUInt32LE(at + 4);
    at += 8;
    if (at + size > buf.length) invalid();
    if (tag === "fmt ")
      fmt =
        size >= 16 &&
        buf.readUInt16LE(at) === 1 &&
        buf.readUInt16LE(at + 2) === 1 &&
        buf.readUInt32LE(at + 4) === 24000 &&
        buf.readUInt16LE(at + 14) === 16;
    if (tag === "data") data = buf.subarray(at, at + size);
    at += size + (size % 2);
  }
  if (!fmt || !data || data.length % 2 || data.length < 6200) invalid();
  let sound = 0;
  for (let i = 0; i < data.length; i += 2)
    if (Math.abs(data.readInt16LE(i)) > 96) sound++;
  if (sound < 300) invalid();
  return data.length / 48000;
}
export async function requestSpeech(id, key, send = fetch) {
  if (!key?.trim())
    throw Error("ABC/.env.local 파일에 GEMINI_API_KEY를 설정해 주세요.");
  let res;
  try {
    res = await send(url, {
      method: "POST",
      headers: { "x-goog-api-key": key, "content-type": "application/json" },
      body: JSON.stringify(payload(id)),
      signal: AbortSignal.timeout(75000),
      redirect: "error",
    });
  } catch {
    throw Error(
      "Gemini 연결 실패 또는 시간 초과. 과금 중복 방지를 위해 자동 재시도하지 않습니다.",
    );
  }
  if (!res.ok)
    throw Error(
      "Gemini HTTP " +
        res.status +
        " · " +
        ({
          400: "요청 형식과 키를 확인하세요.",
          403: "프로젝트와 모델 사용 권한을 확인하세요.",
          429: "사용 한도를 확인하고 나중에 다시 실행하세요.",
        }[res.status] || "API 상태를 확인하세요."),
    );
  const body = await res.json().catch(() => null);
  if (
    !body ||
    body.error ||
    (body.status && body.status !== "completed") ||
    !Array.isArray(body.steps)
  )
    throw Error("음성 생성 미완료");
  const audio = body.steps
    .filter((s) => s.type === "model_output")
    .flatMap((s) => s.content || [])
    .filter((c) => c.type === "audio");
  if (
    audio.length !== 1 ||
    typeof audio[0].data !== "string" ||
    audio[0].data.length > 1300000
  )
    throw Error("음성 응답이 비었거나 분할됨");
  const data = Buffer.from(audio[0].data, "base64");
  checkWav(data);
  return data;
}
function atomic(path, content) {
  const tmp = path + "." + process.pid + ".tmp";
  writeFileSync(tmp, content);
  renameSync(tmp, path);
}
const escape = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export async function run(mode, root, apiKey, send = fetch) {
  const all = Object.keys(lines);
  if (!["plan", "sample", "all", "activate"].includes(mode))
    throw Error("plan, sample, all, activate 중 선택하세요.");
  const work = join(root, "output", "gemini");
  const list = mode === "sample" ? ["start", "pop", "hello"] : all;
  const manifest = list.map((id) => ({
    id,
    file: id + "-" + keyOf(payload(id)) + ".wav",
  }));
  if (mode === "plan") {
    console.log(model, all.length + "개 대사 / 샘플 3개 / 네트워크 호출 없음");
    return;
  }
  mkdirSync(work, { recursive: true });
  const rows = [];
  for (const { id, file } of manifest) {
    const path = join(work, file);
    if (!existsSync(path)) {
      if (mode === "activate")
        throw Error(id + " 음원이 없어 적용하지 않았습니다.");
      const buf = await requestSpeech(id, apiKey, send);
      atomic(path, buf);
    }
    const duration = checkWav(readFileSync(path));
    const { text, who } = lines[id];
    rows.push(
      "<section><b>" +
        roles[who][1] +
        " · " +
        duration.toFixed(2) +
        "초</b><p>" +
        escape(text) +
        '</p><audio controls preload="none" src="' +
        file +
        '"></audio></section>',
    );
  }
  if (mode !== "activate") {
    const page = join(work, mode + ".html");
    atomic(
      page,
      '<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><title>ABC 음성 검토</title><style>body{margin:40px auto;max-width:650px;padding:0 16px;font:18px system-ui;color:#143553}section{padding:20px;background:#eff7ff;border-radius:24px;margin-bottom:16px}audio{width:100%}</style><h1>DAY 01 · Gemini 음성 검토</h1>' +
        rows.join("") +
        "</html>",
    );
    console.log("음성 검토", page);
    return;
  }
  const pack = "gemini-" + keyOf(manifest);
  const dest = join(root, "public", "audio", pack);
  mkdirSync(dest, { recursive: true });
  for (const { id, file } of manifest)
    copyFileSync(join(work, file), join(dest, id + ".wav"));
  atomic(
    join(root, "src", "lib", "voice.json"),
    JSON.stringify(
      { folder: "/audio/" + pack + "/", ext: "wav", provider: model },
      null,
      2,
    ) + "\n",
  );
  console.log("전 대사 적용 완료. npm run build 후 새로 고침하세요.");
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  try {
    await run(
      process.argv[2] || "plan",
      process.cwd(),
      process.env.GEMINI_API_KEY?.trim(),
    );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
