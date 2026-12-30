import { draft, generate, numericOptions, type SectionDefinition } from "./helpers.js";

const SECTION_SIZE = 500;
const professionalContext =
  " Use this result to verify the estimate before applying it to a workplace plan.";

const explained = (text: string) => `${text}${professionalContext}`;

const numericalReasoningSection: SectionDefinition = {
  id: "job-readiness-numerical",
  name: "Numerical Reasoning",
  description:
    "Workplace percentage, ratio, profit, interest, time, and operational calculation practice.",
  difficulty: "Medium",
  target: SECTION_SIZE,
  build: () =>
    generate(
      SECTION_SIZE,
      (index, random) => {
        const cycle = index + 1;
        const kind = index % 6;
        const base = 20 + Math.floor(random() * 480);
        const rate = 5 + (index % 20);
        const count = 2 + (index % 12);

        if (kind === 0) {
          const answer = Math.round(base * (1 + rate / 100));
          return draft(
            `Scenario ${cycle}: An operating cost is ${base} units and increases by ${rate}%. What is the new cost?`,
            String(answer),
            numericOptions(answer, Math.max(2, Math.round(base * 0.05))),
            explained(
              `The increase is ${base} × ${rate / 100} = ${Math.round(base * (rate / 100))} units, so the new cost is ${answer} units.`,
            ),
          );
        }
        if (kind === 1) {
          const total = base * count;
          return draft(
            `Scenario ${cycle}: One approved item costs ${base} units. What is the total cost of ${count} items?`,
            String(total),
            numericOptions(total, Math.max(10, base)),
            explained(`${base} × ${count} = ${total} units.`),
          );
        }
        if (kind === 2) {
          const total = 20 + (index % 19) * 5;
          const first = 8 + (index % 11);
          const answer = total - first;
          return draft(
            `Scenario ${cycle}: A budget of ${total} units is allocated. After spending ${first} units, how much remains?`,
            String(answer),
            numericOptions(answer, 5),
            explained(`${total} - ${first} = ${answer} units remain.`),
          );
        }
        if (kind === 3) {
          const principal = 1000 + (index % 20) * 500;
          const years = 2 + (index % 5);
          const interestRate = 3 + (index % 8);
          const answer = Math.round(principal * (interestRate / 100) * years);
          return draft(
            `Scenario ${cycle}: What simple interest is earned on ${principal} units at ${interestRate}% per year for ${years} years?`,
            String(answer),
            numericOptions(answer, Math.max(25, Math.round(principal * 0.02))),
            explained(
              `Simple interest is ${principal} × ${interestRate / 100} × ${years} = ${answer} units.`,
            ),
          );
        }
        if (kind === 4) {
          const first = 10 + (index % 15);
          const second = 2 + (index % 8);
          const answer = first * second;
          return draft(
 `Scenario ${cycle}: ${first} teams each complete ${second} tasks per hour. How many tasks are completed per hour?`,
            String(answer),
            numericOptions(answer, Math.max(3, first)),
            explained(`${first} teams × ${second} tasks = ${answer} tasks per hour.`),
          );
        }
        const oldValue = 100 + (index % 20) * 10;
        const newValue = oldValue - (5 + (index % 10));
        const answer = Math.round(((oldValue - newValue) / oldValue) * 100);
        return draft(
          `Scenario ${cycle}: A weekly target falls from ${oldValue} units to ${newValue} units. What is the percentage decrease?`,
          `${answer}%`,
          [`${answer - 5}%`, `${answer + 5}%`, `${answer + 10}%`],
          explained(
            `The decrease is ${oldValue - newValue} units. ${oldValue - newValue} ÷ ${oldValue} × 100 = ${answer}%.`,
          ),
        );
      },
      "job-readiness-numerical-v1",
    ),
};

const verbalReasoningSection: SectionDefinition = {
  id: "job-readiness-verbal",
  name: "Verbal & Communication Reasoning",
  description:
    "Professional vocabulary, workplace reading, concise writing, and argument evaluation practice.",
  difficulty: "Medium",
  target: SECTION_SIZE,
  build: () =>
    generate(
      SECTION_SIZE,
      (index) => {
        const cycle = index + 1;
        const pairs: [string, string, string[]][] = [
          ["concise", "brief", ["detailed", "unclear", "repetitive"]],
          ["efficient", "productive", ["delayed", "confusing", "costly"]],
          ["reliable", "dependable", ["temporary", "imprecise", "optional"]],
          ["ambiguous", "unclear", ["specific", "measured", "approved"]],
          ["prioritize", "rank by importance", ["remove from scope", "repeat exactly", "delay all work"]],
          ["mitigate", "reduce risk", ["increase exposure", "ignore evidence", "cancel review"]],
          ["feasible", "practical", ["impossible", "informal", "optional"]],
          ["consistent", "steady", ["variable", "random", "contradictory"]],
          ["comprehensive", "complete", ["partial", "brief", "informal"]],
          ["objective", "fact-based", ["personal", "emotional", "unverified"]],
        ];
        const [word, answer, distractors] = pairs[index % pairs.length] as [
          string,
          string,
          string[],
        ];
        if (index < 100) {
          return draft(
            `Scenario ${cycle}: Which word is closest in meaning to "${word}" in a workplace document?`,
            answer,
            distractors,
            `"${answer}" is the closest professional meaning of "${word}" in this context.`,
          );
        }
        if (index < 200) {
          const statements = [
            "The report is complete, but figures are still being checked.",
            "The final decision depends on the verified budget.",
            "The project will continue only after approval is recorded.",
            "A manager will review the draft before release.",
            "The team can begin once the required information is available.",
          ];
          const statement = statements[index % statements.length] as string;
          return draft(
            `Scenario ${cycle}: Which professional rewrite best preserves the meaning of "${statement}"?`,
            statement.replace("but", "and"),
            [
              "The figures are wrong and the report is cancelled.",
              "No one has checked any information.",
              "The work has already been released.",
            ],
            "The rewrite retains the completed work and the outstanding verification step without changing the meaning.",
          );
        }
        const conclusions = [
          ["A project can proceed only after approval.", "Approval has not occurred.", "The project should not proceed yet."],
          ["Every signed agreement has a review date.", "The agreement is signed.", "It has a review date."],
          ["Only verified requests enter the queue.", "A request is in the queue.", "It has been verified."],
          ["All safety incidents are documented.", "An event is a safety incident.", "It is documented."],
        ] as const;
        const [premise, fact, answerText] = conclusions[index % conclusions.length] as [
          string,
          string,
          string,
        ];
        return draft(
          `Scenario ${cycle}: ${premise} ${fact} What follows?`,
          answerText,
          [
            "The opposite must be true.",
            "No conclusion can be drawn.",
            "The statement is irrelevant.",
          ],
          `The stated premise applies to the fact, so ${answerText.charAt(0).toLowerCase()}${answerText.slice(1)}.`,
        );
      },
      "job-readiness-verbal-v1",
    ),
};

const logicalReasoningSection: SectionDefinition = {
  id: "job-readiness-logical",
  name: "Logical & Critical Reasoning",
  description:
    "Sequence analysis, conditional reasoning, deduction, and critical evaluation for professional aptitude tests.",
  difficulty: "Medium",
  target: SECTION_SIZE,
  build: () =>
    generate(
      SECTION_SIZE,
      (index) => {
        const cycle = index + 1;
        const kind = index % 6;
        const start = 2 + (index % 15);
        const step = 2 + (index % 6);
        const sequence = [start, start + step, start + 2 * step, start + 3 * step];
        const answer = start + 4 * step;

        if (kind === 0) {
          return draft(
            `Scenario ${cycle}: What number comes next: ${sequence.join(", ")}, ...?`,
            String(answer),
            numericOptions(answer, step + 1),
            `The sequence increases by ${step} each time, so the next value is ${answer}.`,
          );
        }
        if (kind === 1) {
          const items = ["A", "B", "C", "D", "E"];
          const first = items[index % items.length] as string;
          const second = items[(index + 1) % items.length] as string;
          const third = items[(index + 2) % items.length] as string;
          return draft(
            `Scenario ${cycle}: ${first} is before ${second}, and ${second} is before ${third}. Who must be before ${third}?`,
            `${first} and ${second}`,
            [`${second} only`, `${third} only`, "The order cannot be determined"],
            `${first} precedes ${second}, and ${second} precedes ${third}, so both must precede ${third}.`,
          );
        }
        if (kind === 2) {
          const approved = 40 + (index % 40);
          const rejected = 15 + (index % 20);
          const answerText = `${approved - rejected}`;
          return draft(
            `Scenario ${cycle}: ${approved} requests were reviewed and ${rejected} were rejected. How many were approved?`,
            answerText,
            numericOptions(Number(answerText), 5),
            `${approved} reviewed requests minus ${rejected} rejected requests equals ${answerText} approved requests.`,
          );
        }
        if (kind === 3) {
          const category = ["reports", "requests", "tasks", "tickets"][index % 4] as string;
          return draft(
            `Scenario ${cycle}: All urgent ${category} are flagged. This item is not flagged. What follows?`,
            `It is not urgent`,
            ["It is urgent", "It is overdue", "The status is unknown"],
            "The item is not in the set of urgent items because urgent items are always flagged.",
          );
        }
        if (kind === 4) {
          const shapes = ["triangle", "square", "pentagon", "hexagon"];
          const shape = shapes[index % shapes.length] as string;
          return draft(
            `Scenario ${cycle}: Which item does not belong: ${shape}, circle, line, and dot?`,
            shape,
            ["Circle", "Line", "Dot"],
            "The selected item is a polygon, while the other items do not have the same polygon structure.",
          );
        }
        const letters = ["M", "O", "Q", "S"];
        const first = letters[index % letters.length] as string;
        const next = String.fromCharCode(first.charCodeAt(0) + 6);
        return draft(
          `Scenario ${cycle}: What letter comes next in the sequence ${first}, ${String.fromCharCode(first.charCodeAt(0) + 2)}, ${String.fromCharCode(first.charCodeAt(0) + 4)}?`,
          next,
          [
            String.fromCharCode(first.charCodeAt(0) + 3),
            String.fromCharCode(first.charCodeAt(0) + 5),
            String.fromCharCode(first.charCodeAt(0) + 7),
          ],
          "The sequence advances two letter positions at a time, so the next letter follows that pattern.",
        );
      },
      "job-readiness-logical-v1",
    ),
};

const dataReasoningSection: SectionDefinition = {
  id: "job-readiness-data",
  name: "Data Interpretation",
  description:
    "Charts, tables, averages, percentages, trends, and operational data analysis for job aptitude assessments.",
  difficulty: "Medium",
  target: SECTION_SIZE,
  build: () =>
    generate(
      SECTION_SIZE,
      (index) => {
        const cycle = index + 1;
        const kind = index % 4;
        const monday = 20 + (index % 30);
        const tuesday = 18 + (index % 35);
        const wednesday = 25 + (index % 40);
        const thursday = 30 + (index % 45);
        const total = monday + tuesday + wednesday + thursday;
        const average = total / 4;

        if (kind === 0) {
          return draft(
            `Scenario ${cycle}: Daily completions are ${monday}, ${tuesday}, ${wednesday}, and ${thursday}. What is the total?`,
            String(total),
            numericOptions(total, 10),
            explained(
              `Adding the four values gives ${monday} + ${tuesday} + ${wednesday} + ${thursday} = ${total}.`,
            ),
          );
        }
        if (kind === 1) {
          const answer = Number.isInteger(average) ? String(average) : average.toFixed(1);
          return draft(
            `Scenario ${cycle}: The daily completions are ${monday}, ${tuesday}, ${wednesday}, and ${thursday}. What is the average?`,
            answer,
            numericOptions(Number(answer), 3),
            explained(`The total is ${total}, so ${total} ÷ 4 = ${answer}.`),
          );
        }
        if (kind === 2) {
          const answer = thursday - monday;
          return draft(
            `Scenario ${cycle}: Completions rise from ${monday} on Monday to ${thursday} on Thursday. What is the change?`,
            String(answer),
            numericOptions(answer, 5),
            explained(`${thursday} - ${monday} = ${answer}.`),
          );
        }
        const percentage = Math.round((thursday / total) * 100);
        return draft(
          `Scenario ${cycle}: Thursday accounts for ${thursday} of ${total} completions. Approximately what percentage is that?`,
          `${percentage}%`,
          [`${Math.max(0, percentage - 5)}%`, `${percentage + 5}%`, `${percentage + 10}%`],
          explained(`${thursday} ÷ ${total} × 100 is approximately ${percentage}%.`),
        );
      },
      "job-readiness-data-v1",
    ),
};

const workplaceJudgmentSection: SectionDefinition = {
  id: "job-readiness-workplace",
  name: "Workplace Judgment",
  description:
    "Professional conduct, communication, prioritization, confidentiality, teamwork, and ethical decision-making.",
  difficulty: "Medium",
  target: SECTION_SIZE,
  build: () =>
    generate(
      SECTION_SIZE,
      (index) => {
        const cycle = index + 1;
        const scenarios = [
          [
            "A deadline may be missed because an essential input is late.",
            "Tell the relevant people early, explain the impact, and propose a realistic recovery plan.",
            "Wait until the deadline has passed.",
            "Hide the delay and submit incomplete work.",
            "Blame a colleague publicly.",
          ],
          [
            "A confidential document is sent to the wrong colleague.",
            "Follow the organization's incident process and notify the appropriate contact promptly.",
            "Forward it to more colleagues.",
            "Delete your copy and assume the issue is resolved.",
            "Share it in a team chat.",
          ],
          [
            "A task request is ambiguous and could lead to different deliverables.",
            "Ask a focused clarifying question and confirm the expected outcome.",
            "Choose an interpretation without telling anyone.",
            "Create every possible version.",
            "Wait until the requester follows up.",
          ],
          [
            "Two urgent tasks compete for attention.",
            "Confirm priorities with the accountable manager and communicate the chosen order.",
            "Work on whichever task is easiest.",
            "Ignore both tasks until the deadline.",
            "Start both and leave neither complete.",
          ],
          [
            "A teammate makes a factual mistake in a shared report.",
            "Raise the issue respectfully, share evidence, and help correct it.",
            "Publicly mock the teammate.",
            "Change the report secretly.",
            "Ignore the mistake.",
          ],
          [
            "You receive a request outside your authority.",
            "Explain the limitation and direct the request to the accountable owner.",
            "Approve it without checking.",
            "Pretend you can decide.",
            "Ignore the request permanently.",
          ],
        ];
        const [scenario, answer, ...distractors] = scenarios[index % scenarios.length] as [
          string,
          string,
          string,
          string,
          string,
        ];
        return draft(
          `Scenario ${cycle}: ${scenario} What is the most professional response?`,
          answer,
          distractors,
          "The best response is timely, factual, respectful, and aligned with the organization's responsibilities and procedures.",
        );
      },
      "job-readiness-workplace-v1",
    ),
};

export const jobReadinessAptitudeSections: SectionDefinition[] = [
  numericalReasoningSection,
  verbalReasoningSection,
  logicalReasoningSection,
  dataReasoningSection,
  workplaceJudgmentSection,
];

export const jobReadinessAptitudeSection = jobReadinessAptitudeSections[0] as SectionDefinition;
