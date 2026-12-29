import { readFile, writeFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { format, resolveConfig } from "prettier";
import { dirname, join, resolve, sep } from "node:path";

const clientRoot = process.cwd();
const outputPath = join(clientRoot, "src", "lib", "offline-catalogue.ts");
const sitemapPath = join(clientRoot, "public", "sitemap.xml");
const apiUrl = "https://api.quitech.online/levels";
const siteUrl = "https://quitech.online";
const require = createRequire(import.meta.url);
const ts = require("typescript");
const Module = require("node:module");
const resolveFilename = Module._resolveFilename;

Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.endsWith(".js") && parent?.filename.includes(`${sep}server${sep}src${sep}`)) {
    const typescriptPath = resolve(dirname(parent.filename), `${request.slice(0, -3)}.ts`);
    if (existsSync(typescriptPath)) request = typescriptPath;
  }
  return resolveFilename.call(this, request, parent, isMain, options);
};

require.extensions[".ts"] = (module, filename) => {
  const source = readFileSync(filename, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  module._compile(output, filename);
};

function escapeXml(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

const localLevels = require("../src/quiz-engine/models/quizModel.server.ts").listLevels();
const localCounts = new Map(
  localLevels.flatMap((level) =>
    level.sections.map(({ id, questionCount }) => [id, questionCount]),
  ),
);
const localSections = new Map(
  localLevels.flatMap((level) => level.sections.map((section) => [section.id, section])),
);

async function writeCatalogue(levels, sourceLabel) {
  const totalQuestions = levels.reduce((count, level) => count + level.questionCount, 0);
  const totalSections = levels.reduce(
    (count, level) => count + (Array.isArray(level.sections) ? level.sections.length : 0),
    0,
  );
  const source = `import type { Level } from "@/types/quiz";\n\n// Generated from ${sourceLabel}; keep this snapshot bundled for offline startup.\nexport const offlineCatalogue: { levels: Level[]; totalQuestions: number } = ${JSON.stringify({ levels, totalQuestions }, null, 2)};\n\nexport const offlineSectionCount = ${totalSections};\n`;
  const prettierConfig = (await resolveConfig(outputPath)) ?? {};
  const formattedSource = await format(source, {
    ...prettierConfig,
    parser: "typescript",
  });
  await writeFile(outputPath, formattedSource, "utf8");

  const sitemapUrls = [
    "",
    "/learn",
    "/leaderboard",
    "/certificate",
    "/support",
    "/privacy",
    "/terms",
    ...levels.flatMap((level) =>
      (Array.isArray(level.sections) ? level.sections : []).map(
        (section) => `/quizzes/${encodeURIComponent(section.id)}`,
      ),
    ),
  ];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls.map((path) => `  <url><loc>${escapeXml(`${siteUrl}${path}`)}</loc></url>`).join("\n")}\n</urlset>\n`;
  await writeFile(sitemapPath, sitemap, "utf8");
  console.log(`Bundled ${totalSections} offline quiz sections with ${totalQuestions} questions`);
}

try {
  const response = await fetch(apiUrl);
  if (!response.ok) throw new Error(`Catalogue request returned ${response.status}`);
  const payload = await response.json();
  const levels = (payload.levels ?? []).map((level) => {
    const localLevel = localLevels.find((candidate) => candidate.id === level.id);
    const remoteSections = Array.isArray(level.sections) ? level.sections : [];
    const remoteSectionIds = new Set(remoteSections.map((section) => section.id));
    const sections = remoteSections.map((section) => {
      const localSection = localSections.get(section.id);
      return {
        ...section,
        ...(localSection
          ? {
              timeLimitSeconds: localSection.timeLimitSeconds,
              ...(level.id === "foundations"
                ? {
                    title: localSection.title,
                    description: localSection.description,
                  }
                : level.id === "popular-topics"
                  ? { levelName: localSection.levelName }
                  : {}),
            }
          : {}),
        questionCount: localCounts.get(section.id) ?? section.questionCount,
      };
    });
    sections.push(
      ...(localLevel?.sections.filter((section) => !remoteSectionIds.has(section.id)) ?? []),
    );
    const localPresentation = level.id === "popular-topics" ? localLevel : undefined;
    return {
      ...level,
      ...(localPresentation
        ? { name: localPresentation.name, tagline: localPresentation.tagline }
        : {}),
      questionCount: sections.reduce((count, section) => count + section.questionCount, 0),
      sections,
    };
  });
  const remoteLevelIds = new Set(levels.map((level) => level.id));
  levels.push(...localLevels.filter((level) => !remoteLevelIds.has(level.id)));
  levels.sort((left, right) => left.order - right.order);
  await writeCatalogue(levels, apiUrl);
} catch (error) {
  console.warn(`Could not refresh offline catalogue metadata: ${error.message}`);
  await writeCatalogue(localLevels, "local question banks");
}
