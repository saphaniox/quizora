import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import ts from "typescript";

const clientSrc = path.resolve(import.meta.dirname, "..");
const i18nPath = path.join(clientSrc, "lib", "i18n.ts");
const languages = ["en", "sw", "fr", "es", "pt", "lg"];
const sourceFile = ts.createSourceFile(
  i18nPath,
  readFileSync(i18nPath, "utf8"),
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TS,
);
const supplementalSources = [
  ["adminTranslations", "admin-translations.ts"],
  ["certificatePolicyTranslations", "certificate-policy-translations.ts"],
  ["deletionTranslations", "deletion-translations.ts"],
  ["quizFlowTranslations", "quiz-flow-translations.ts"],
].map(([variableName, filename]) => {
    const filePath = path.join(clientSrc, "lib", filename);
    return {
      variableName,
      source: ts.createSourceFile(
        filePath,
        readFileSync(filePath, "utf8"),
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TS,
      ),
    };
  });

function findVariable(name, source = sourceFile) {
  let initializer;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === name) {
      initializer = node.initializer;
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  assert.ok(initializer, `Expected ${name} to be declared in ${source.fileName}`);
  return initializer;
}

function property(object, name, source = sourceFile) {
  object = unwrap(object);
  if (!ts.isObjectLiteralExpression(object)) return undefined;
  return object.properties.find(
    (item) =>
      ts.isPropertyAssignment(item) && item.name.getText(source).replaceAll('"', "") === name,
  )?.initializer;
}

function literalKeys(object, prefix = "", source = sourceFile) {
  object = unwrap(object);
  if (!ts.isObjectLiteralExpression(object)) return [];
  return object.properties.flatMap((item) => {
    if (!ts.isPropertyAssignment(item)) return [];
    const key = item.name.getText(source).replaceAll('"', "");
    const value = item.initializer;
    if (ts.isObjectLiteralExpression(value))
      return literalKeys(value, prefix ? `${prefix}.${key}` : key, source);
    return [prefix ? `${prefix}.${key}` : key];
  });
}

function unwrap(expression) {
  while (
    expression &&
    (ts.isAsExpression(expression) ||
      ts.isSatisfiesExpression(expression) ||
      ts.isParenthesizedExpression(expression))
  ) {
    expression = expression.expression;
  }
  return expression;
}

function keysByLocale() {
  const catalogues = [
    "translations",
    "uiTranslations",
    "interfaceLabels",
    "homePageTranslations",
    "homeExtraTranslations",
    "rootTranslations",
    "dailyChallengeTranslations",
    "revisionTranslations",
    "revisionNotesTranslations",
    "authTranslations",
    "recoveryTranslations",
    "supportTranslations",
    "accountSettingsTranslations",
    "studyLibraryTranslations",
    "studyLibraryExtraTranslations",
    "lessonHubTranslations",
    "lessonHubUiTranslations",
    "certificateTranslations",
  ];
  return Object.fromEntries(
    languages.map((language) => {
      const keys = new Set();
      for (const catalogue of catalogues) {
        const locale = property(findVariable(catalogue), language);
        assert.ok(locale, `Missing ${language} in ${catalogue}`);
        const common =
          catalogue === "translations" || catalogue === "uiTranslations"
            ? property(locale, "common")
            : locale;
        for (const key of literalKeys(common, catalogue === "translations" ? "common" : "common")) {
          keys.add(key);
        }
      }
      for (const { variableName, source } of supplementalSources) {
        const locale = property(findVariable(variableName, source), language, source);
        assert.ok(locale, `Missing ${language} in ${variableName}`);
        for (const key of literalKeys(locale, "common", source)) {
          keys.add(key);
        }
      }
      return [language, [...keys].sort()];
    }),
  );
}

function sourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(fullPath);
    return entry.isFile() && entry.name.endsWith(".tsx") ? [fullPath] : [];
  });
}

test("all supported locales provide the same populated UI translation keys", () => {
  const locales = keysByLocale();
  for (const language of languages.slice(1)) {
    assert.deepEqual(locales[language], locales.en, `UI keys differ for ${language}`);
  }
});

test("missing translations are not hidden by English runtime fallback", () => {
  const contents = readFileSync(i18nPath, "utf8");
  assert.match(contents, /fallbackLng:\s*false/);
});

test("literal i18next keys used by scoped account pages exist in every locale", () => {
  const availableKeys = new Set(keysByLocale().en.map((key) => key.replace(/^common\./, "")));
  const missing = [];
  const accountPagePaths = new Set([
    path.join("routes", "_authenticated", "wallet.tsx"),
    path.join("routes", "email-preferences.tsx"),
    path.join("routes", "delete-account.tsx"),
    path.join("routes", "delete-data.tsx"),
  ]);

  for (const directory of ["routes", "components"]) {
    for (const file of sourceFiles(path.join(clientSrc, directory))) {
      const text = readFileSync(file, "utf8");
      const source = ts.createSourceFile(
        file,
        text,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );
      const relativePath = path.relative(clientSrc, file);
      const isAccountPage = accountPagePaths.has(relativePath);
      if (!isAccountPage) continue;
      function visit(node) {
        if (ts.isCallExpression(node)) {
          const translationCall =
            ts.isIdentifier(node.expression) &&
            (node.expression.text === "t" ||
              (isAccountPage && node.expression.text === "tDeletion"));
          const metadataTranslationCall =
            isAccountPage &&
            ts.isPropertyAccessExpression(node.expression) &&
            node.expression.name.text === "t";
          if (
            node.arguments.length > 0 &&
            ts.isStringLiteral(node.arguments[0]) &&
            (translationCall || metadataTranslationCall)
          ) {
            const key = node.arguments[0].text.replace(/^common\./, "");
            if (!availableKeys.has(key)) missing.push(`${relativePath}: ${key}`);
          }
          if (
            isAccountPage &&
            ts.isIdentifier(node.expression) &&
            node.expression.text === "setError" &&
            ts.isStringLiteral(node.arguments[0]) &&
            node.arguments[0].text.length > 0 &&
            !availableKeys.has(node.arguments[0].text)
          ) {
            missing.push(`${relativePath}: ${node.arguments[0].text}`);
          }
        }
        if (
          isAccountPage &&
          ts.isVariableDeclaration(node) &&
          ts.isIdentifier(node.name) &&
          ["deletedDataKeys", "retainedDataKeys"].includes(node.name.text) &&
          node.initializer &&
          ts.isArrayLiteralExpression(node.initializer)
        ) {
          for (const element of node.initializer.elements) {
            if (ts.isStringLiteral(element) && !availableKeys.has(element.text)) {
              missing.push(`${relativePath}: ${element.text}`);
            }
          }
        }
        ts.forEachChild(node, visit);
      }
      visit(source);
    }
  }

  assert.deepEqual(missing, [], `Untranslated i18next keys:\n${missing.join("\n")}`);
});

test("localized learning routes contain no hard-coded visible JSX copy", () => {
  const auditedRoutes = [
    "routes/learn.index.tsx",
    "routes/learn.$slug.tsx",
    "routes/study-guides.tsx",
  ];
  const hardCoded = [];

  for (const relativePath of auditedRoutes) {
    const file = path.join(clientSrc, relativePath);
    const source = ts.createSourceFile(
      file,
      readFileSync(file, "utf8"),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    function visit(node) {
      const visibleText = ts.isJsxText(node) ? node.text.trim() : "";
      if (/^\p{L}[\p{L}\p{M}\p{N}\s.,!?…'’"“”()%;:-]*$/u.test(visibleText)) {
        hardCoded.push(`${relativePath}: ${visibleText}`);
      }
      if (
        ts.isJsxAttribute(node) &&
        ["alt", "aria-label", "placeholder", "title"].includes(node.name.getText(source)) &&
        node.initializer &&
        ts.isStringLiteral(node.initializer)
      ) {
        hardCoded.push(`${relativePath}: ${node.name.getText(source)}="${node.initializer.text}"`);
      }
      if (
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        ts.isPropertyAccessExpression(node.expression.expression) &&
        ts.isIdentifier(node.expression.expression.expression) &&
        node.expression.expression.expression.text === "notifications" &&
        node.arguments.some(ts.isStringLiteral)
      ) {
        hardCoded.push(`${relativePath}: hard-coded notification text`);
      }
      if (
        ts.isPropertyAssignment(node) &&
        node.name.getText(source) === "title" &&
        ts.isStringLiteral(node.initializer)
      ) {
        hardCoded.push(`${relativePath}: hard-coded page title "${node.initializer.text}"`);
      }
      if (
        ts.isPropertyAssignment(node) &&
        node.name.getText(source) === "content" &&
        ts.isStringLiteral(node.initializer) &&
        ts.isObjectLiteralExpression(node.parent)
      ) {
        const metadataType = node.parent.properties.find(
          (item) =>
            ts.isPropertyAssignment(item) &&
            ["name", "property"].includes(item.name.getText(source)) &&
            ts.isStringLiteral(item.initializer),
        );
        if (
          metadataType &&
          ts.isPropertyAssignment(metadataType) &&
          ts.isStringLiteral(metadataType.initializer) &&
          ["description", "og:title", "og:description"].includes(metadataType.initializer.text)
        ) {
          hardCoded.push(`${relativePath}: hard-coded page metadata "${node.initializer.text}"`);
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  }

  assert.deepEqual(
    hardCoded,
    [],
    `Hard-coded visible learning-route copy:\n${hardCoded.join("\n")}`,
  );
});

test("localized account pages contain no hard-coded visible JSX copy", () => {
  const auditedRoutes = [
    "routes/_authenticated/wallet.tsx",
    "routes/email-preferences.tsx",
    "routes/delete-account.tsx",
    "routes/delete-data.tsx",
  ];
  const hardCoded = [];

  for (const relativePath of auditedRoutes) {
    const file = path.join(clientSrc, relativePath);
    const source = ts.createSourceFile(
      file,
      readFileSync(file, "utf8"),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    function visit(node) {
      const visibleText = ts.isJsxText(node) ? node.text.trim() : "";
      if (/^\p{L}[\p{L}\p{M}\p{N}\s.,!?…'’"“”()%;:-]*$/u.test(visibleText)) {
        hardCoded.push(`${relativePath}: ${visibleText}`);
      }
      if (
        ts.isJsxAttribute(node) &&
        ["alt", "aria-label", "placeholder", "title"].includes(node.name.getText(source)) &&
        node.initializer &&
        ts.isStringLiteral(node.initializer)
      ) {
        hardCoded.push(`${relativePath}: ${node.name.getText(source)}="${node.initializer.text}"`);
      }
      if (
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        ts.isPropertyAccessExpression(node.expression.expression) &&
        ts.isIdentifier(node.expression.expression.expression) &&
        node.expression.expression.expression.text === "notifications" &&
        node.arguments.some(ts.isStringLiteral)
      ) {
        hardCoded.push(`${relativePath}: hard-coded notification text`);
      }
      if (
        ts.isPropertyAssignment(node) &&
        node.name.getText(source) === "title" &&
        ts.isStringLiteral(node.initializer)
      ) {
        hardCoded.push(`${relativePath}: hard-coded page title "${node.initializer.text}"`);
      }
      if (
        ts.isPropertyAssignment(node) &&
        node.name.getText(source) === "content" &&
        ts.isStringLiteral(node.initializer) &&
        ts.isObjectLiteralExpression(node.parent)
      ) {
        const metadataType = node.parent.properties.find(
          (item) =>
            ts.isPropertyAssignment(item) &&
            ["name", "property"].includes(item.name.getText(source)) &&
            ts.isStringLiteral(item.initializer),
        );
        if (
          metadataType &&
          ts.isPropertyAssignment(metadataType) &&
          ts.isStringLiteral(metadataType.initializer) &&
          ["description", "og:title", "og:description"].includes(metadataType.initializer.text)
        ) {
          hardCoded.push(`${relativePath}: hard-coded page metadata "${node.initializer.text}"`);
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  }

  assert.deepEqual(hardCoded, [], `Hard-coded visible account-page copy:\n${hardCoded.join("\n")}`);
});
