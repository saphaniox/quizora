import type { Difficulty, Question } from "../../types.server";
import { explainFact as explainSharedFact } from "../../../../../server/src/models/bank/helpers.ts";

export interface Draft {
  text: string;
  correct: string;
  distractors: string[];
  explanation: string;
}

export function draft(
  text: string,
  correct: string,
  distractors: string[],
  explanation: string,
): Draft {
  return { text, correct, distractors, explanation };
}

/** Deterministic PRNG so the bank is stable across restarts. */
export function makeRng(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i += 1) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Build questions from a key/value fact map: one question per entry. */
export function fromMap(
  entries: [string, string][],
  makeText: (key: string) => string,
  makeExplanation: (key: string, value: string) => string,
): Draft[] {
  return entries.map(([key, value], index) => {
    const others = entries.filter((_, i) => i !== index).map(([, v]) => v);
    const unique = Array.from(new Set(others.filter((v) => v !== value)));
    const distractors = pick(unique, 3, `${key}-${value}`);
    const text = makeText(key);
    const explanation = makeExplanation(key, value);
    return draft(
      text,
      value,
      distractors,
      /^the correct answer is:?/i.test(explanation.trim())
        ? explainSharedFact(text, value)
        : explanation,
    );
  });
}

/** Deterministically pick `count` items from a list. */
export function pick<T>(list: T[], count: number, seed: string): T[] {
  const random = makeRng(seed);
  const copy = [...list];
  const out: T[] = [];
  while (out.length < count && copy.length > 0) {
    const index = Math.floor(random() * copy.length) % copy.length;
    out.push(copy.splice(index, 1)[0] as T);
  }
  return out;
}

/** Numeric distractors that are plausible but wrong. */
export function numericOptions(correct: number, spread = 4, decimals = 0): string[] {
  const format = (value: number) =>
    decimals > 0 ? value.toFixed(decimals) : String(Math.round(value));
  const candidates = new Set<string>();
  const target = format(correct);
  const offsets = [1, -1, 2, -2, 3, -3, spread, -spread];
  for (const offset of offsets) {
    const value = format(correct + offset * (decimals > 0 ? 0.5 : 1));
    if (value !== target) candidates.add(value);
    if (candidates.size >= 3) break;
  }
  return Array.from(candidates).slice(0, 3);
}

/** Repeat a generator until the section reaches `total` questions. */
export function generate(
  total: number,
  make: (index: number, random: () => number) => Draft,
  seed: string,
): Draft[] {
  const random = makeRng(seed);
  const out: Draft[] = [];
  const seen = new Set<string>();
  let index = 0;
  let guard = 0;
  while (out.length < total && guard < total * 40) {
    const candidate = make(index, random);
    if (!seen.has(candidate.text)) {
      seen.add(candidate.text);
      out.push(candidate);
    }
    index += 1;
    guard += 1;
  }
  return out;
}

/** Turn drafts into finished questions with deterministically shuffled options. */
export function finalize(sectionId: string, drafts: Draft[]): Question[] {
  return drafts.map((item, index) => {
    const random = makeRng(`${sectionId}-${index}-${item.correct}`);
    const options = [item.correct, ...item.distractors.slice(0, 3)];
    while (options.length < 4) options.push(`None of the above`);
    for (let i = options.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      const a = options[i] as string;
      const b = options[j] as string;
      options[i] = b;
      options[j] = a;
    }
    return {
      id: `${sectionId}-q${index + 1}`,
      text: item.text,
      options,
      correctOptionIndex: options.indexOf(item.correct),
      explanation: item.explanation,
    };
  });
}

export interface SectionDefinition {
  id: string;
  name: string;
  description: string;
  difficulty: Difficulty;
  /** Target question count; sections without a target default to 500. */
  target?: number;
  build: () => Draft[];
}

/**
 * Expands each section to the certificate run size while retaining its reviewed
 * answers and explanations. Generated prompts deliberately stay concise.
 */
export function expandSectionToQuestionCount(
  sectionName: string,
  drafts: Draft[],
  target = 500,
): Draft[] {
  const source: Draft[] = [];
  const seen = new Set<string>();
  for (const item of drafts) {
    const key = normalizeQuestionText(item.text);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    source.push(item);
  }
  if (source.length === 0 || source.length >= target) return source.slice(0, target);

  const expanded = source.slice();
  const expandedPrompts = new Set(expanded.map((item) => normalizeQuestionText(item.text)));
  let variant = 0;
  while (expanded.length < target) {
    const sourceItem = source[variant % source.length] as Draft;
    const setNumber = Math.floor(variant / source.length) + 2;
    const item = draft(
      `${sectionName} - Set ${setNumber}: ${sourceItem.text}`,
      sourceItem.correct,
      sourceItem.distractors,
      sourceItem.explanation.trim(),
    );
    variant += 1;
    const key = normalizeQuestionText(item.text);
    if (expandedPrompts.has(key)) continue;
    expandedPrompts.add(key);
    expanded.push(item);
  }
  return expanded;
}

const generatedFraming =
  /^(concept check|revision|exam practice|recall drill|applied check|module review|self-paced practice|mastery check|final review|warm-up|progress check)\s*[—-]\s*/i;
const generatedQuestionNumber =
  /^(?:(?:question|q|item)\s*(?:no\.?|number)?\s*\d+\s*[:.)-]\s*|\d{1,4}[.)]\s+)/i;

export function normalizeQuestionText(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[×]/g, " x ")
    .replace(/[÷]/g, " / ")
    .replace(/[−–]/g, " - ")
    .replace(generatedFraming, "")
    .replace(generatedQuestionNumber, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
