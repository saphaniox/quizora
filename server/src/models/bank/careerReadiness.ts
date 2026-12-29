import { fromMap, type SectionDefinition } from "./helpers.js";

const careerReadinessFacts: [string, string, string][] = [
  [
    "What should you emphasize when tailoring a resume to a role?",
    "Relevant evidence that matches the role's stated requirements",
    "Matching evidence to the role's requirements helps a reviewer see why your experience is relevant.",
  ],
  [
    "What makes an accomplishment statement informative?",
    "A clear action, its scope, and a result where available",
    "The action explains what you did, while scope and results show its reach and impact.",
  ],
  [
    "What does the STAR method help organize?",
    "Situation, Task, Action, and Result",
    "STAR keeps an example focused on its context, your responsibility, what you did, and the outcome.",
  ],
  [
    "What is a useful response when an interview question is unclear?",
    "Ask a brief clarifying question before answering",
    "A quick clarification helps you answer the question the interviewer actually asked.",
  ],
  [
    "How should you describe a skill you are still developing?",
    "State your current level and how you are improving it",
    "Being specific about your current ability and next steps is more credible than overstating it.",
  ],
  [
    "What should you learn before an interview?",
    "The role's responsibilities and the organization's work",
    "Knowing the role and organization helps you connect your examples to the work involved.",
  ],
  [
    "What is useful in a professional follow-up message?",
    "A thank-you and a specific reference to the conversation",
    "A brief, specific note shows appreciation and makes the follow-up personal.",
  ],
  [
    "What makes a portfolio example convincing?",
    "Context, your contribution, and the result",
    "These details make it clear what the work involved and what you contributed.",
  ],
  [
    "How should you handle competing deadlines?",
    "Compare urgency and impact, then communicate risks early",
    "Prioritizing by urgency and impact helps you act first on the work that matters most.",
  ],
  [
    "What should a concise work update include?",
    "Status, blockers, next action, and expected timing",
    "These points let teammates understand progress and what may affect delivery.",
  ],
  [
    "How can you make feedback actionable?",
    "Clarify the expected change and agree on a next step",
    "A clear change and next step turn feedback into something you can apply.",
  ],
  [
    "What is active listening?",
    "Paying attention, asking relevant questions, and checking understanding",
    "Checking what you heard helps prevent misunderstandings and keeps the conversation useful.",
  ],
  [
    "How should confidential work information be shared?",
    "Only with authorized people through approved channels",
    "Limiting access and using approved channels helps protect private information.",
  ],
  [
    "What is a healthy professional network built on?",
    "Ongoing, respectful exchange of knowledge and support",
    "Useful networks grow through continuing, mutual support rather than one-sided requests.",
  ],
  [
    "What makes a learning goal useful?",
    "A specific action, a way to measure progress, and a review point",
    "A concrete action and check-in make it easier to see progress and adjust your plan.",
  ],
  [
    "What should you do if a deadline is at risk?",
    "Raise it early, explain the impact, and suggest a realistic plan",
    "Early notice gives others time to respond and helps everyone agree on a workable plan.",
  ],
  [
    "How can you address a gap in experience?",
    "Connect related experience and describe a practical learning plan",
    "Related examples show what you can already do, and a plan shows how you will build the missing skill.",
  ],
  [
    "What helps a team work effectively?",
    "Shared goals, clear responsibilities, and timely communication",
    "Clear goals and ownership reduce confusion, while timely updates help the team coordinate.",
  ],
  [
    "What is a mentor's role?",
    "Share guidance that supports another person's development",
    "A mentor offers perspective and support while leaving decisions and ownership with the learner.",
  ],
  [
    "What should a work portfolio show?",
    "Relevant examples and what you contributed to each",
    "Explaining your contribution helps readers distinguish your work from the wider team's effort.",
  ],
  [
    "How can you make a written application clearer?",
    "Use concise, relevant evidence and proofread it",
    "Focused evidence is easier to assess, and proofreading catches avoidable mistakes.",
  ],
  [
    "What is a transferable skill?",
    "A capability that is useful across different roles",
    "Transferable skills remain useful when the tasks, teams, or industries change.",
  ],
  [
    "What is a thoughtful interview question?",
    "Ask how success in the role is evaluated",
    "This question helps you understand expectations and what strong performance looks like.",
  ],
  [
    "Why record learning and work outcomes?",
    "To reflect on progress and identify a useful next step",
    "Looking back at outcomes helps you recognize progress and choose what to work on next.",
  ],
];
const explanationsByAnswer = new Map(
  careerReadinessFacts.map(([, answer, explanation]) => [answer, explanation]),
);

export const careerReadinessSection: SectionDefinition = {
  id: "professional-career-readiness",
  name: "Career Readiness & Workplace Skills",
  description:
    "Build practical skills for applications, interviews, communication, teamwork, and professional growth.",
  difficulty: "Medium",
  target: 24,
  build: () =>
    fromMap(
      careerReadinessFacts.map(
        ([question, answer]): [string, string] => [question, answer],
      ),
      (question) => question,
      (_question, answer) => {
        const explanation = explanationsByAnswer.get(answer);
        if (!explanation) {
          throw new Error(`Missing career-readiness explanation for: ${answer}`);
        }
        return explanation;
      },
    ),
};
