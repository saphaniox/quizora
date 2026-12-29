import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, RefreshCw, Trash2 } from "lucide-react";
import { getLearningLessons, getLevels, getQuiz } from "@/lib/api";
import {
  isStudyPackSectionCached,
  OFFLINE_PACK_QUESTION_LIMIT,
  clearStudyPackSectionCache,
} from "@/lib/offline-study-packs";
import { loadApiCache } from "@/lib/attempt-store";
import { offlineCatalogue } from "@/lib/offline-catalogue";
import { useTranslation } from "react-i18next";

export function OfflineStudyPacks() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const levelsQuery = useQuery({
    queryKey: ["levels"],
    queryFn: getLevels,
    initialData: offlineCatalogue,
  });
  const levels = levelsQuery.data.levels;
  const [selectedLevelId, setSelectedLevelId] = useState(levels[0]?.id ?? "");
  const [online, setOnline] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const [cachedSectionIds, setCachedSectionIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const firstLevel = levels[0];
    if (firstLevel && !levels.some((level) => level.id === selectedLevelId)) {
      setSelectedLevelId(firstLevel.id);
    }
  }, [levels, selectedLevelId]);

  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine);
    updateOnline();
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  const selectedLevel = levels.find((level) => level.id === selectedLevelId);
  const sectionIds = useMemo(
    () => selectedLevel?.sections.map((section) => section.id) ?? [],
    [selectedLevel],
  );
  useEffect(() => {
    setCachedSectionIds(sectionIds.filter(isStudyPackSectionCached));
  }, [sectionIds]);
  const cachedCount = cachedSectionIds.length;
  const lessonCacheReady = loadApiCache("/learning") !== null;
  const packReady = Boolean(
    sectionIds.length && cachedCount === sectionIds.length && lessonCacheReady,
  );

  const downloadPack = async () => {
    if (!selectedLevel || !online || downloading) return;
    setDownloading(true);
    setCompletedCount(0);
    setError(null);
    try {
      await queryClient.ensureQueryData({
        queryKey: ["learning", "lessons"],
        queryFn: getLearningLessons,
      });
      if (loadApiCache("/learning") === null) {
        throw new Error(t("offlineStudyPackCacheError"));
      }
      for (const [index, sectionId] of sectionIds.entries()) {
        await getQuiz(sectionId, OFFLINE_PACK_QUESTION_LIMIT, "start");
        if (!isStudyPackSectionCached(sectionId)) {
          throw new Error(t("offlineStudyPackCacheError"));
        }
        setCompletedCount(index + 1);
        setCachedSectionIds(sectionIds.filter(isStudyPackSectionCached));
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t("offlineStudyPackError"));
    } finally {
      setDownloading(false);
    }
  };

  const removePack = () => {
    try {
      clearStudyPackSectionCache(sectionIds);
      setError(null);
      setCompletedCount(0);
      setCachedSectionIds([]);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t("offlineStudyPackError"));
    }
  };

  return (
    <section className="mt-7 rounded-xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <Download className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-foreground">{t("offlineStudyPackTitle")}</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {t("offlineStudyPackDescription")}
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="min-w-0 flex-1 text-sm font-medium text-foreground">
          {t("offlineStudyPackSelectLevel")}
          <select
            value={selectedLevelId}
            onChange={(event) => {
              setSelectedLevelId(event.target.value);
              setError(null);
            }}
            className="mt-1.5 min-h-11 w-full rounded-md border border-input bg-background px-3 text-sm"
          >
            {levels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={!selectedLevel || !sectionIds.length || !online || downloading}
          onClick={() => void downloadPack()}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {downloading ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : packReady ? (
            <RefreshCw className="h-4 w-4" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {packReady ? t("offlineStudyPackUpdate") : t("offlineStudyPackDownload")}
        </button>
        {cachedCount > 0 && (
          <button
            type="button"
            onClick={removePack}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border px-4 text-sm font-medium text-foreground hover:bg-accent"
          >
            <Trash2 className="h-4 w-4" />
            {t("offlineStudyPackRemove")}
          </button>
        )}
      </div>
      <p className="mt-3 text-sm text-muted-foreground" aria-live="polite">
        {downloading
          ? t("offlineStudyPackProgress", {
              completed: completedCount,
              total: sectionIds.length,
            })
          : !online && !packReady
            ? t("offlineStudyPackNeedsConnection")
            : packReady
              ? t("offlineStudyPackReady")
              : t("offlineStudyPackCached", {
                  completed: cachedCount,
                  total: sectionIds.length,
                })}
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {t("offlineStudyPackError")}: {error}
        </p>
      )}
      <p className="mt-1 text-xs text-muted-foreground">
        {t("offlineStudyPackSyncStatus", {
          status: online ? t("offlineStudyPackOnline") : t("offlineStudyPackOffline"),
        })}
      </p>
    </section>
  );
}
