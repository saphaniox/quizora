import assert from "node:assert/strict";
import test from "node:test";

import { buildEmailTemplate } from "../dist/email/templates.js";
import { emailTemplateNames } from "../dist/email/types.js";

const sampleData = {
  displayName: "Kamanzi Delvin",
  quizTitle: "Everyday Science",
  score: 23,
  maxScore: 25,
  percentage: 92,
  previousPercentage: 84,
  rank: 4,
  quizCount: 3,
  averagePercentage: 86,
  certificateCount: 1,
  certificateCode: "QT-SAMPLE-2026",
  certificateUrl: "https://quitech.online/certificate/QT-SAMPLE-2026",
  resetUrl: "https://quitech.online/forgot-password?token=safe-token",
  actionUrl: "https://quitech.online/",
  actionLabel: "Open Quitech",
  subject: "A useful update from Quitech",
  title: "Something worth knowing",
  message: "We have made a thoughtful improvement to your learning experience.",
  feedbackId: "feedback-123",
  feedbackType: "feature",
  feedbackMessage: "Please add more practice questions.",
  submitterName: "Kamanzi Delvin",
  submitterEmail: "learner@example.com",
  status: "resolved",
  role: "user",
  time: "2026-12-05T12:00:00.000Z",
  temporaryPassword: "sample-only-password",
  version: "2.0.0",
  topic: "Digital skills",
  downloadUrl: "https://quitech.online/account-export/sample",
};

test("the template catalogue contains 31 distinct messages", () => {
  assert.equal(emailTemplateNames.length, 31);
  assert.equal(new Set(emailTemplateNames).size, 31);
});

test("every email renders branded HTML and a plain-text fallback", () => {
  for (const name of emailTemplateNames) {
    const email = buildEmailTemplate(
      name,
      { ...sampleData, language: "en" },
      "https://quitech.online/email-preferences?token=sample",
    );
    assert.ok(email.subject.trim().length > 4, `${name} needs a subject`);
    assert.match(email.html, /Quitech/);
    assert.match(email.html, /Learn, challenge &amp; progress/);
    assert.match(email.html, /Powered by <strong>SAPTech Uganda<\/strong>/);
    assert.match(email.text, /Quitech/);
    assert.ok(email.text.trim().length > 30, `${name} needs a text fallback`);
    assert.doesNotMatch(email.html, /\bundefined\b/);
    assert.doesNotMatch(email.text, /\bundefined\b/);
  }
});

test("all built-in templates render in every supported locale without English defaults", () => {
  const locales = {
    sw: {
      tagline: "Jifunze, shindana na uendelee",
      help: "Unahitaji msaada?",
      privacy: "Sera ya Faragha",
      terms: "Masharti ya Huduma",
      preferences: "Dhibiti mapendeleo ya barua pepe",
      footer: "Imewezeshwa na",
    },
    fr: {
      tagline: "Apprendre, relever des défis et progresser",
      help: "Besoin d’aide ?",
      privacy: "Politique de confidentialité",
      terms: "Conditions d’utilisation",
      preferences: "Gérer les préférences e-mail",
      footer: "Propulsé par",
    },
    es: {
      tagline: "Aprende, supérate y progresa",
      help: "¿Necesitas ayuda?",
      privacy: "Política de privacidad",
      terms: "Términos del servicio",
      preferences: "Gestionar preferencias de correo",
      footer: "Con tecnología de",
    },
    pt: {
      tagline: "Aprenda, desafie-se e progrida",
      help: "Precisa de ajuda?",
      privacy: "Política de privacidade",
      terms: "Termos de serviço",
      preferences: "Gerir preferências de e-mail",
      footer: "Desenvolvido por",
    },
  };
  const defaultData = { ...sampleData, feedbackMessage: "Learner-supplied feedback." };
  delete defaultData.subject;
  delete defaultData.title;
  delete defaultData.message;
  delete defaultData.actionLabel;
  const englishCopy = new Map(
    emailTemplateNames.map((name) => [
      name,
      buildEmailTemplate(name, { ...defaultData, language: "en" }).text,
    ]),
  );

  for (const [language, shared] of Object.entries(locales)) {
    for (const name of emailTemplateNames) {
      const email = buildEmailTemplate(
        name,
        { ...defaultData, language },
        "https://quitech.online/email-preferences?token=sample",
      );
      assert.ok(email.html.includes(`<html lang="${language}">`), name);
      assert.ok(email.html.includes(shared.tagline), `${name} tagline`);
      assert.ok(email.html.includes(shared.help), `${name} support`);
      assert.ok(email.html.includes(shared.privacy), `${name} privacy`);
      assert.ok(email.html.includes(shared.terms), `${name} terms`);
      assert.ok(email.html.includes(shared.footer), `${name} footer`);
      assert.ok(email.text.includes(shared.help), `${name} text support`);
      assert.ok(email.text.includes(shared.privacy), `${name} text privacy`);
      assert.ok(email.text.includes(shared.terms), `${name} text terms`);
      assert.ok(email.text.includes(shared.footer), `${name} text footer`);
      if (email.headers?.["List-Unsubscribe"]) {
        assert.ok(email.html.includes(shared.preferences));
        assert.ok(email.text.includes(shared.preferences));
      }
      assert.doesNotMatch(
        email.html,
        /<html lang="en">|Learn, challenge &amp; progress|Privacy Policy|Terms of Service|Need a hand\?/,
        `${name} leaked shared English copy`,
      );
      assert.doesNotMatch(email.text, /Privacy Policy|Terms of Service|Need a hand\?/);
      assert.ok(email.subject.trim().length > 4, `${name}/${language} needs a subject`);
      assert.ok(email.text.trim().length > 30, `${name}/${language} needs text`);
      assert.equal(email.category, buildEmailTemplate(name, sampleData).category);

      const englishLines = englishCopy.get(name).split("\n").filter(Boolean);
      for (const line of englishLines) {
        if (
          line.includes(defaultData.feedbackMessage) ||
          /^https?:\/\//.test(line) ||
          line === `Quitech: https://quitech.online/`
        ) {
          continue;
        }
        assert.ok(!email.text.includes(line), `${name}/${language} retained "${line}"`);
      }

      const englishHtml = buildEmailTemplate(
        name,
        { ...defaultData, language: "en" },
      ).html;
      const localeHtml = email.html;
      const htmlTextNodes = (html) =>
        [...html.matchAll(/>([^<>]+)</g)]
          .map((match) =>
            match[1]
              .replace(/&amp;/g, "&")
              .replace(/&lt;/g, "<")
              .replace(/&gt;/g, ">")
              .replace(/&quot;/g, '"')
              .replace(/&#39;/g, "'")
              .trim(),
          )
          .filter((node) => Boolean(node) && !/^[.,:;!?·]+$/.test(node));
      const dynamicValues = new Set(
        Object.values(defaultData).map(String),
      );
      for (const node of htmlTextNodes(englishHtml)) {
        if (
          dynamicValues.has(node) ||
          node.startsWith("&") ||
          node.includes("@") ||
          /^\d+(?:\/\d+)?%?$/.test(node) ||
          /^\d+\/\d+ \(\d+%\)$/.test(node) ||
          /^#\d+$/.test(node) ||
          node === "Quitech" ||
          node === "quitech.online" ||
          node === "SAPTech Uganda"
        ) {
          continue;
        }
        assert.ok(
          !htmlTextNodes(localeHtml).includes(node),
          `${name}/${language} HTML retained "${node}"`,
        );
      }
    }
  }
});

test("absent or invalid language defaults to English", () => {
  const english = buildEmailTemplate("welcome", sampleData);
  const absent = buildEmailTemplate("welcome", {
    ...sampleData,
    language: undefined,
  });
  const invalid = buildEmailTemplate("welcome", {
    ...sampleData,
    language: "de",
  });
  assert.equal(absent.subject, english.subject);
  assert.equal(invalid.subject, english.subject);
  assert.match(invalid.html, /<html lang="en">/);
  assert.match(invalid.html, /Learn, challenge &amp; progress/);
});

test("certificate emails identify Gold, Platinum, and Diamond awards", () => {
  const localizedAwards = {
    sw: ["Dhahabu", "Platinamu", "Almasi"],
    fr: ["Or", "Platine", "Diamant"],
    es: ["Oro", "Platino", "Diamante"],
    pt: ["Ouro", "Platina", "Diamante"],
  };
  for (const [language, awards] of Object.entries(localizedAwards)) {
    for (const [tier, award] of [
      ["gold", awards[0]],
      ["platinum", awards[1]],
      ["diamond", awards[2]],
    ]) {
      const localized = buildEmailTemplate("certificateEarned", {
        ...sampleData,
        language,
        certificateTier: tier,
        maxScore: 100,
        score: 88,
        percentage: 88,
      });
      assert.ok(localized.subject.includes(award), `${language}/${tier}`);
      assert.doesNotMatch(localized.subject, /Gold|Platinum|Diamond/);
    }
  }

  const gold = buildEmailTemplate("certificateEarned", {
    ...sampleData,
    certificateTier: "gold",
    maxScore: 100,
    score: 88,
    percentage: 88,
  });
  assert.match(gold.subject, /Gold certificate/);
  assert.match(gold.html, /100 questions/);

  const platinum = buildEmailTemplate("certificateEarned", {
    ...sampleData,
    certificateTier: "platinum",
    maxScore: 200,
    score: 170,
    percentage: 85,
  });
  assert.match(platinum.subject, /Platinum certificate/);
  assert.match(platinum.html, /200 questions/);

  const diamond = buildEmailTemplate("certificateEarned", {
    ...sampleData,
    certificateTier: "diamond",
    maxScore: 500,
    score: 450,
    percentage: 90,
  });
  assert.match(diamond.subject, /Diamond certificate/);
  assert.match(diamond.html, /500 questions/);
});

test("learner-provided values are escaped before entering email HTML", () => {
  const email = buildEmailTemplate("adminMessage", {
    displayName: "<img src=x onerror=alert(1)>",
    subject: "Security test",
    title: "<script>alert('title')</script>",
    message: "<script>alert('message')</script>",
  });
  assert.doesNotMatch(email.html, /<script>/i);
  assert.doesNotMatch(email.html, /<img src=x onerror=/i);
  assert.match(email.html, /&lt;script&gt;/);
  assert.match(email.html, /Hi &lt;img,/);

  const feedbackEmail = buildEmailTemplate("feedbackAdminAlert", {
    feedbackMessage: "<script>alert('feedback')</script>",
    feedbackType: "bug",
    submitterName: "Guest learner",
  });
  assert.doesNotMatch(feedbackEmail.html, /<script>/i);
  assert.match(
    feedbackEmail.html,
    /&lt;script&gt;alert\(&#39;feedback&#39;\)&lt;\/script&gt;/,
  );
});

test("optional messages include standards-based unsubscribe metadata", () => {
  const email = buildEmailTemplate(
    "weeklyProgress",
    sampleData,
    "https://quitech.online/email-preferences?token=sample",
  );
  assert.equal(
    email.headers?.["List-Unsubscribe"],
    "<mailto:quitechug@gmail.com?subject=Unsubscribe%20from%20Quitech%20emails>, <https://quitech.online/email-preferences?token=sample>",
  );
});
