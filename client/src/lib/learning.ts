import i18n from "@/lib/i18n";

export function formatStudyDuration(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const parts = [
    hours > 0
      ? i18n.t(hours === 1 ? "durationOneHour" : "durationManyHours", { count: hours })
      : "",
    minutes > 0 ? i18n.t("durationMinutes", { count: minutes }) : "",
  ].filter(Boolean);

  return parts.join(" ") || i18n.t("lessThanMinute");
}
