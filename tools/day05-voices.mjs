// Production-only voice batching. Keep each original take for offline editing.
import { payload, checkWav } from "./gemini.mjs";
import lines from "../src/lib/day05-lines.json" with { type: "json" };
import { createHash } from "node:crypto";
import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  renameSync,
} from "node:fs";
const work = "output/gemini",
  dir = work + "/day05-new";
mkdirSync(dir, { recursive: true });
const hash = (x) =>
  createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 16);
const cast = { coco: ["c", "hello"], pip: ["b", "ans"], lumi: ["l", "peek"] };
const groups = Object.fromEntries(
  Object.entries(cast).map(([n, [actor]]) => [
    n,
    Object.keys(lines).filter((k) => lines[k].who === actor && !k.startsWith("d5Ph")),
  ]),
);
const selected = process.argv.slice(2);
const names = selected.length ? selected : Object.keys(groups);
for (const name of names) {
  if (!Object.hasOwn(groups, name)) throw Error("Choose coco, pip or lumi");
  const path = dir + "/" + name;
  const ids = groups[name];
  if (!ids.length) {
    console.log(name, "complete");
    continue;
  }
  const req = payload(cast[name][1]);
  req.input[0].content = ids.map((id, i) => {
    const item = structuredClone(req.input[0].content[0]);
    item.text = id === "d5start" ? lines[id].text.replace("따라갔더니", "따라왔더니") : lines[id].text;
    const style = item.annotations[0];
    if (name === "lumi")
      style.style =
        style.style.split(" 무서움")[0] +
        " 문장의 상황에 맞게 어린이 애니메이션 성우처럼 감정을 살려.";
    else
      style.style =
        style.style.split(". ")[0] +
        ". Speak engagingly, slowly and very clearly to a young beginner, with natural American pronunciation, no extra words." +
        (id.startsWith("letter")
          ? " Say the isolated alphabet letter name " +
            item.text[0] +
            " clearly and with emphasis, as in the ABC song."
          : "");
    if (i < ids.length - 1) item.text += " <long pause>";
    return item;
  });
  const plan = { ids, hash: hash(req) };
  if (
    existsSync(path + ".json") &&
    JSON.parse(readFileSync(path + ".json")).hash !== plan.hash
  )
    throw Error("Existing take is different: " + name);
  writeFileSync(path + ".json", JSON.stringify(plan, null, 2));
  if (existsSync(path + ".wav")) {
    console.log("reuse", name);
    continue;
  }
  if (!process.env.GEMINI_API_KEY) throw Error("GEMINI_API_KEY missing");
  console.log("generate", name, ids.length);
  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/interactions",
    {
      method: "POST",
      headers: {
        "x-goog-api-key": process.env.GEMINI_API_KEY,
        "content-type": "application/json",
      },
      body: JSON.stringify(req),
      signal: AbortSignal.timeout(240000),
      redirect: "error",
    },
  );
  const data = await response.json();
  if (!response.ok) {
    console.log(
      response.status,
      String(data.error?.message || "")
        .replaceAll(process.env.GEMINI_API_KEY, "***")
        .slice(0, 400),
    );
    process.exit(1);
  }
  const parts =
    data.steps
      ?.filter((s) => s.type === "model_output")
      .flatMap((s) => s.content || [])
      .filter((p) => p.type === "audio") || [];
  if (parts.length !== 1 || !parts[0]?.data) {
    writeFileSync(path + ".response.json", JSON.stringify(data));
    console.log("review response", parts.length);
    process.exit(2);
  }
  const bytes = Buffer.from(parts[0].data, "base64");
  writeFileSync(path + ".tmp", bytes);
  renameSync(path + ".tmp", path + ".wav");
  console.log(name, checkWav(bytes, 240), "seconds");
}
