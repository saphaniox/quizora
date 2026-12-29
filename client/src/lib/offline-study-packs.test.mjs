import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = (
  await readFile(new URL("./offline-study-packs.ts", import.meta.url), "utf8")
).replace(
  'import { loadApiCache, removeApiCache } from "@/lib/attempt-store";',
  "const loadApiCache = () => null; const removeApiCache = () => {};",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { getStudyPackQuizCachePath, OFFLINE_PACK_QUESTION_LIMIT } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`
);

test("study packs use the same compact quiz request as the offline quick-practice flow", () => {
  assert.equal(OFFLINE_PACK_QUESTION_LIMIT, 10);
  assert.equal(
    getStudyPackQuizCachePath("professional-career-readiness"),
    "/quizzes/professional-career-readiness?limit=10&seed=start",
  );
});
