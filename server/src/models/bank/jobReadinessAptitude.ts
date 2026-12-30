import { draft, type SectionDefinition } from "./helpers.js";

const jobReadinessAptitudeQuestions = [
  draft(
    "A role pays 18% more than a base salary of 250 units. What is the increase?",
    "45 units",
    ["18 units", "40 units", "50 units"],
    "Eighteen percent of 250 is 0.18 × 250 = 45, so the increase is 45 units.",
  ),
  draft(
    "A team divides 64 tasks in the ratio 3:5. How many tasks are in the smaller share?",
    "24 tasks",
    ["20 tasks", "32 tasks", "40 tasks"],
    "The ratio has 8 equal parts, so each part is 64 ÷ 8 = 8 tasks; 3 parts are 24.",
  ),
  draft(
    "What number comes next: 5, 9, 15, 23, 33, ...?",
    "45",
    ["41", "43", "47"],
    "The differences increase by two: +4, +6, +8, and +10. The next difference is +12.",
  ),
  draft(
    "A team processes 480 applications in 6 hours at a steady rate. How many can it process in 9 hours?",
    "720 applications",
    ["600 applications", "680 applications", "800 applications"],
    "The rate is 480 ÷ 6 = 80 applications per hour; at that rate, 9 hours gives 720.",
  ),
  draft(
    "A monthly cost falls from 80 units to 68 units. What is the percentage decrease?",
    "15%",
    ["12%", "18%", "20%"],
    "The decrease is 12 units. Dividing 12 by the original 80 gives 0.15, or 15%.",
  ),
  draft(
    "What simple interest is earned on 1,000 units at 5% per year for 2 years?",
    "100 units",
    ["50 units", "75 units", "150 units"],
    "Simple interest is principal × rate × time: 1,000 × 0.05 × 2 = 100 units.",
  ),
  draft(
    "What is the median of 3, 5, 9, 12, and 21?",
    "9",
    ["5", "10", "12"],
    "The values are already in order, and the middle of five values is the third value, 9.",
  ),
  draft(
    "Which word is closest in meaning to “concise”?",
    "Brief",
    ["Detailed", "Unclear", "Repetitive"],
    "Concise writing expresses the needed meaning in few, well-chosen words, so “brief” is closest.",
  ),
  draft(
    "Thermometer is to temperature as a scale is to what?",
    "Weight",
    ["Distance", "Volume", "Time"],
    "A thermometer measures temperature; similarly, a scale is an instrument used to measure weight.",
  ),
  draft(
    "All analysts in a team use data. Mira is an analyst on the team. What follows?",
    "Mira uses data",
    [
      "Mira manages the team",
      "Everyone who uses data is an analyst",
      "Mira works alone",
    ],
    "The first statement applies to every analyst on the team, so it applies to Mira as one of them.",
  ),
  draft(
    "A project update says review starts after the client approves the outline. What must happen before review starts?",
    "The client approves the outline",
    [
      "The final report is published",
      "The review team changes",
      "The project is closed",
    ],
    "The update makes outline approval a condition that comes before review, so it must happen first.",
  ),
  draft(
    "Which sentence is the clearest professional status update?",
    "The draft is complete; I am checking the figures and will send it by 3 p.m.",
    [
      "It is basically done, probably soon",
      "The thing is almost there, as discussed",
      "I did a lot and will update you sometime",
    ],
    "The clearest update states the current status, the remaining action, and a specific delivery time.",
  ),
  draft(
    "What letter comes next: M, O, Q, S, ...?",
    "U",
    ["T", "V", "W"],
    "Each letter advances two places in the alphabet: M, O, Q, S, then U.",
  ),
  draft(
    "Which item does not belong with the others: triangle, square, pentagon, circle?",
    "Circle",
    ["Triangle", "Square", "Pentagon"],
    "A circle has no straight sides or vertices, while the other shapes are polygons with both.",
  ),
  draft(
    "All approved requests are logged. No logged request is anonymous. Can an approved request be anonymous?",
    "No",
    [
      "Yes, if it is urgent",
      "Only if it is reviewed",
      "The statements do not say",
    ],
    "Every approved request is logged, and logged requests are not anonymous; therefore an approved request cannot be anonymous.",
  ),
  draft(
    "Ana presents before Ben, and Ben presents before Cora. Who must present before Cora?",
    "Ana and Ben",
    ["Ben only", "Cora only", "The order cannot be determined"],
    "The two ordering statements place Ana before Ben and Ben before Cora, so both precede Cora.",
  ),
  draft(
    "If a report is submitted, it receives a confirmation number. A report has no confirmation number. What is the sound conclusion?",
    "The report was not submitted",
    [
      "The report was approved",
      "The report was submitted twice",
      "The confirmation system is unavailable",
    ],
    "Submission always leads to a confirmation number. Without one, the stated condition for submission was not met.",
  ),
  draft(
    "A support team resolved 12 requests Monday, 18 Tuesday, 15 Wednesday, and 25 Thursday. How many did it resolve in total?",
    "70 requests",
    ["60 requests", "68 requests", "75 requests"],
    "Adding the four daily counts gives 12 + 18 + 15 + 25 = 70 requests.",
  ),
  draft(
    "Using the same daily counts, how many more requests were resolved Thursday than Monday?",
    "13 requests",
    ["7 requests", "10 requests", "15 requests"],
    "Thursday had 25 resolved requests and Monday had 12, so the difference is 25 − 12 = 13.",
  ),
  draft(
    "Using the same daily counts, what was the average number of requests resolved per day?",
    "17.5 requests",
    ["15 requests", "17 requests", "20 requests"],
    "The four-day total is 70. Dividing 70 by 4 days gives an average of 17.5 requests per day.",
  ),
  draft(
    "A team resolved 20 requests one week and 25 the next. By what percentage did its count increase?",
    "25%",
    ["5%", "20%", "30%"],
    "The increase is 5 requests. Relative to the original 20, 5 ÷ 20 = 0.25, or 25%.",
  ),
  draft(
    "You realize a deadline may be missed because a required input is late. What is the best first response?",
    "Tell the relevant people early, explain the impact, and propose a realistic next step",
    [
      "Wait until the deadline passes before mentioning it",
      "Hide the delay and submit incomplete work",
      "Blame a teammate in a group message",
    ],
    "Early, factual communication gives others time to adjust priorities and agree on a workable recovery plan.",
  ),
  draft(
    "A work document containing private information was sent to the wrong colleague. What should you do?",
    "Follow the organization's incident process and promptly notify the appropriate contact",
    [
      "Forward it to more colleagues to ask what to do",
      "Delete your copy and assume the issue is resolved",
      "Post the document in a team chat",
    ],
    "Promptly using the approved incident process helps limit exposure and lets authorized people manage the response.",
  ),
  draft(
    "A task request is ambiguous and could lead to different deliverables. What is the best next step?",
    "Ask a focused clarifying question and confirm the expected outcome",
    [
      "Choose an interpretation without telling anyone",
      "Do every possible version",
      "Wait until the requester follows up",
    ],
    "Clarifying the expected outcome before investing time prevents avoidable rework and aligns expectations.",
  ),
] as const;

export const jobReadinessAptitudeSection: SectionDefinition = {
  id: "job-readiness-aptitude",
  name: "Job Readiness & Aptitude Tests",
  description:
    "Practice numerical, verbal, logical, and data reasoning alongside practical workplace judgment scenarios.",
  difficulty: "Medium",
  target: 24,
  build: () => [...jobReadinessAptitudeQuestions],
};
