import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(new URL("./learning-paths.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { buildLearningPaths } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`
);

const lesson = (slug, levelId = "foundations", subject = "Maths") => ({
  slug,
  levelId,
  levelName: levelId,
  subject,
});

test("learning paths group lessons and select the first incomplete lesson", () => {
  const paths = buildLearningPaths(
    [lesson("fractions"), lesson("percentages"), lesson("grammar", "secondary", "English")],
    [
      { lessonSlug: "fractions", status: "completed" },
      { lessonSlug: "percentages", status: "started" },
    ],
  );

  assert.equal(paths.length, 2);
  assert.equal(paths[0].completedCount, 1);
  assert.equal(paths[0].nextLessonSlug, "percentages");
  assert.equal(paths[0].lessons.length, 2);
  assert.equal(paths[1].nextLessonSlug, "grammar");
});

test("completed paths do not offer a next lesson and guests start at the first lesson", () => {
  const lessons = [lesson("fractions"), lesson("percentages")];
  const completed = buildLearningPaths(
    lessons,
    lessons.map(({ slug }) => ({ lessonSlug: slug, status: "completed" })),
  );
  const guest = buildLearningPaths(lessons, []);

  assert.equal(completed[0].nextLessonSlug, null);
  assert.equal(completed[0].completedCount, 2);
  assert.equal(guest[0].nextLessonSlug, "fractions");
});
