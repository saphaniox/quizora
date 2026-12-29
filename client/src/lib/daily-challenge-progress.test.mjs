import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(new URL("./daily-challenge-progress.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { getDailyChallengeProgress, recordDailyChallengeCompletion } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`
);

test("daily challenge progress tracks consecutive days and the next milestone", () => {
  const progress = getDailyChallengeProgress(
    ["2026-02-18", "2026-02-19", "2026-02-20"],
    "2026-02-20",
  );

  assert.deepEqual(progress, {
    completedToday: true,
    streak: 3,
    milestoneTarget: 7,
    milestoneProgress: 3,
    milestoneReached: false,
  });
});

test("daily streaks stop at a missing day and stay active through yesterday", () => {
  const brokenStreak = getDailyChallengeProgress(
    ["2026-02-17", "2026-02-19", "2026-02-20"],
    "2026-02-20",
  );
  const yesterdayStreak = getDailyChallengeProgress(["2026-02-18", "2026-02-19"], "2026-02-20");

  assert.equal(brokenStreak.streak, 2);
  assert.equal(yesterdayStreak.completedToday, false);
  assert.equal(yesterdayStreak.streak, 2);
});

test("the 30-day milestone stays complete after it is reached", () => {
  const completedDays = Array.from({ length: 30 }, (_, index) => {
    const date = new Date("2026-01-22T00:00:00.000Z");
    date.setUTCDate(date.getUTCDate() + index);
    return date.toISOString().slice(0, 10);
  });
  const progress = getDailyChallengeProgress(completedDays, "2026-02-20");

  assert.equal(progress.streak, 30);
  assert.equal(progress.milestoneReached, true);
  assert.equal(progress.milestoneProgress, 30);
});

test("a completion is stored only for the current valid UTC day", () => {
  const values = new Map();
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
      },
    },
  });

  try {
    assert.equal(recordDailyChallengeCompletion("2026-02-20", "2026-02-20"), true);
    assert.equal(recordDailyChallengeCompletion("2026-02-20", "2026-02-20"), true);
    assert.equal(recordDailyChallengeCompletion("2026-02-19", "2026-02-20"), false);
    assert.deepEqual(JSON.parse(values.get("quitech-daily-challenge-days")), ["2026-02-20"]);
  } finally {
    delete globalThis.window;
  }
});
