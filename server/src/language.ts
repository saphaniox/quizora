export const supportedLanguages = ["en", "sw", "fr", "es", "pt"] as const;

export type Language = (typeof supportedLanguages)[number];

export function isLanguage(value: unknown): value is Language {
  return (
    typeof value === "string" &&
    supportedLanguages.includes(value as Language)
  );
}
