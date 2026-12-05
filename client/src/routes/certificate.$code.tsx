import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Award,
  BadgeCheck,
  Crown,
  Download,
  Gem,
  Loader2,
  Medal,
  Printer,
  Share2,
} from "lucide-react";
import QRCode from "qrcode";
import { getCertificate } from "@/lib/api";
import { countryFlag } from "@/lib/countries";
import { appLinksText, webAppUrl } from "@/lib/share-links";
import type { Certificate } from "@/types/quiz";
import { notifications } from "@/lib/notifications";
import { getCertificateTier } from "@/lib/certificate-awards";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";

/** Look the code up through the client-hosted API. */
async function verify(code: string): Promise<{ certificate: Certificate }> {
  return getCertificate(code);
}

export const Route = createFileRoute("/certificate/$code")({
  head: ({ params }) => ({
    meta: [
      { title: `${i18n.t("certificateOfAchievement")} - Quitech` },
      {
        name: "description",
        content: i18n.t("certificateVerifiedDescription"),
      },
      { property: "og:title", content: `${i18n.t("certificateOfAchievement")} - Quitech` },
      { property: "og:description", content: i18n.t("certificateVerifiedShortDescription") },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `https://quitech.online/certificate/${params.code}` },
      { property: "og:image", content: "https://quitech.online/logo.png" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `https://quitech.online/certificate/${params.code}` }],
  }),
  component: CertificatePage,
});

function CertificatePage() {
  const { code } = Route.useParams();
  const { t, i18n: locale } = useTranslation();
  const [downloading, setDownloading] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const [qrCode, setQrCode] = useState<string | null>(null);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["certificate", code],
    queryFn: () => verify(code),
    retry: false,
  });

  const certificateUrl = data ? webAppUrl(`/certificate/${data.certificate.code}`) : null;

  useEffect(() => {
    if (!certificateUrl) {
      setQrCode(null);
      return;
    }

    let active = true;
    void QRCode.toDataURL(certificateUrl, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 180,
    }).then((dataUrl) => {
      if (active) setQrCode(dataUrl);
    });
    return () => {
      active = false;
    };
  }, [certificateUrl]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center text-muted-foreground">
        {t("certificateCheckingCode")}
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-xl font-semibold text-foreground">{t("certificateVerifyFailed")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("certificateNoMatch", { code })}
        </p>
        <Link
          to="/certificate"
          className="mt-6 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          {t("certificateTryAnotherCode")}
        </Link>
      </div>
    );
  }

  const certificate = data.certificate;
  const certificateTier = getCertificateTier(certificate);
  const certificateTheme =
    certificateTier === "diamond"
      ? {
          paper: "bg-sky-50",
          frame: "border-sky-700/80",
          frameSoft: "border-sky-500/70",
          accent: "bg-sky-100",
          accentLine: "bg-sky-400/70",
          ornament: "border-sky-700",
          badge: "border-sky-200 bg-sky-50 text-sky-700",
          title: "text-sky-800",
          icon: "text-sky-700",
          rule: "bg-sky-500/70",
          dot: "bg-sky-700",
        }
      : certificateTier === "platinum"
        ? {
            paper: "bg-slate-50",
            frame: "border-slate-600/80",
            frameSoft: "border-slate-400/70",
            accent: "bg-slate-200",
            accentLine: "bg-slate-400/70",
            ornament: "border-slate-600",
            badge: "border-slate-300 bg-slate-100 text-slate-700",
            title: "text-slate-700",
            icon: "text-slate-600",
            rule: "bg-slate-400",
            dot: "bg-slate-600",
          }
        : certificateTier === "gold"
          ? {
              paper: "bg-amber-50",
              frame: "border-amber-700/80",
              frameSoft: "border-amber-500/70",
              accent: "bg-amber-100",
              accentLine: "bg-amber-500/70",
              ornament: "border-amber-700",
              badge: "border-amber-200 bg-amber-50 text-amber-800",
              title: "text-amber-800",
              icon: "text-amber-700",
              rule: "bg-amber-500/70",
              dot: "bg-amber-700",
            }
          : {
              paper: "bg-[#fbfcf8]",
              frame: "border-blue-700/80",
              frameSoft: "border-amber-500/70",
              accent: "bg-blue-100",
              accentLine: "bg-amber-500/70",
              ornament: "border-amber-600",
              badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
              title: "text-blue-800",
              icon: "text-blue-700",
              rule: "bg-amber-500/70",
              dot: "bg-blue-700",
            };
  const TierWatermark =
    certificateTier === "diamond"
      ? Gem
      : certificateTier === "platinum"
        ? Medal
        : certificateTier === "gold"
          ? Crown
          : Award;
  const watermarkColor =
    certificateTier === "diamond"
      ? "text-sky-300/20"
      : certificateTier === "platinum"
        ? "text-slate-300/25"
        : certificateTier === "gold"
          ? "text-amber-400/20"
          : "text-blue-300/20";
  const issuedDate = new Intl.DateTimeFormat(locale.resolvedLanguage, {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(certificate.issuedAt));
  const verificationUrl = webAppUrl(`/certificate/${certificate.code}`);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const { downloadCertificatePdf } = await import("@/lib/certificate-pdf");
      await downloadCertificatePdf(certificate, verificationUrl);
      notifications.success(t("certificateReady"), {
        description: t("certificateSavedToDevice"),
      });
    } catch (error) {
      notifications.error(t("certificateDownloadFailed"), {
        description: error instanceof Error ? error.message : t("pleaseTryAgain"),
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    const title = t("certificateShareTitle", { name: certificate.playerName });
    const text = `${t("certificateShareDescription", { name: certificate.playerName, percentage: certificate.percentage, quiz: certificate.quizTitle })}\n\n${t("certificateViewLink")}: ${verificationUrl}\n\n${appLinksText()}`;

    try {
      if (navigator.share) {
        await navigator.share({ title, text, url: verificationUrl });
        return;
      }

      await navigator.clipboard.writeText(text);
      setShareStatus(t("certificateLinkCopied"));
      notifications.success(t("linkCopied"), {
        description: t("certificateReadyToShare"),
      });
      window.setTimeout(() => setShareStatus(""), 2500);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShareStatus(t("certificateSharingFailed"));
      notifications.error(t("certificateShareFailed"), {
        description: t("certificateShareTryAgain"),
      });
      window.setTimeout(() => setShareStatus(""), 2500);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-3 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div
        className={`relative overflow-hidden rounded-lg border border-slate-300 ${certificateTheme.paper} px-5 py-10 text-center text-slate-900 shadow-xl shadow-slate-200/70 sm:p-16 print:border-slate-300 print:shadow-none`}
      >
        <div className="pointer-events-none absolute inset-2 rounded-lg border border-slate-950/70 sm:inset-4.5" />
        <div
          className={`pointer-events-none absolute inset-4 rounded-md border-2 ${certificateTheme.frame} sm:inset-7 sm:border-[3px]`}
        />
        <div
          className={`pointer-events-none absolute inset-6 border ${certificateTheme.frameSoft} sm:inset-10.5`}
        />
        <div className="pointer-events-none absolute inset-8.5 hidden border border-slate-200 sm:block sm:inset-13.5" />
        <div
          className={`pointer-events-none absolute left-1/2 top-4 h-1 w-28 -translate-x-1/2 ${certificateTheme.accent} sm:top-7 sm:w-48`}
        />
        <div
          className={`pointer-events-none absolute bottom-4 left-1/2 h-1 w-28 -translate-x-1/2 ${certificateTheme.accent} sm:bottom-7 sm:w-48`}
        />
        <div
          className={`pointer-events-none absolute left-1/2 top-6 h-px w-24 -translate-x-1/2 ${certificateTheme.accentLine} sm:top-10.5 sm:w-36`}
        />
        <div
          className={`pointer-events-none absolute bottom-6 left-1/2 h-px w-24 -translate-x-1/2 ${certificateTheme.accentLine} sm:bottom-10.5 sm:w-36`}
        />
        <div
          className={`pointer-events-none absolute left-12 top-12 hidden h-24 w-24 border-l-[3px] border-t-[3px] ${certificateTheme.ornament} sm:block`}
        />
        <div
          className={`pointer-events-none absolute right-12 top-12 hidden h-24 w-24 border-r-[3px] border-t-[3px] ${certificateTheme.ornament} sm:block`}
        />
        <div
          className={`pointer-events-none absolute bottom-12 left-12 hidden h-24 w-24 border-b-[3px] border-l-[3px] ${certificateTheme.ornament} sm:block`}
        />
        <div
          className={`pointer-events-none absolute bottom-12 right-12 hidden h-24 w-24 border-b-[3px] border-r-[3px] ${certificateTheme.ornament} sm:block`}
        />
        <div
          className={`pointer-events-none absolute right-16 top-16 hidden h-16 w-16 border-r border-t ${certificateTheme.frame} sm:block`}
        />
        <div
          className={`pointer-events-none absolute bottom-16 left-16 hidden h-16 w-16 border-b border-l ${certificateTheme.frame} sm:block`}
        />
        <div
          className={`pointer-events-none absolute bottom-16 right-16 hidden h-16 w-16 border-b border-r ${certificateTheme.frame} sm:block`}
        />
        <TierWatermark
          aria-hidden="true"
          strokeWidth={0.65}
          className={`pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 ${watermarkColor} sm:h-[32rem] sm:w-[32rem]`}
        />
        <TierWatermark
          aria-hidden="true"
          strokeWidth={0.55}
          className={`pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 ${watermarkColor} opacity-60 sm:h-[25rem] sm:w-[25rem]`}
        />
        <img
          src="/logo.png"
          alt=""
          className="pointer-events-none absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 object-contain opacity-[0.035] sm:h-64 sm:w-64"
        />

        <div className="relative z-10">
          <div className="flex flex-col gap-4 text-left sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt=""
                className="h-12 w-12 rounded-lg object-cover ring-1 ring-slate-300"
              />
              <div>
                <p className="text-base font-semibold text-slate-950">Quitech</p>
                <p className="text-xs text-slate-500">{t("certificateTagline")}</p>
              </div>
            </div>
            <div
              className={`inline-flex w-fit items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold ${certificateTheme.badge}`}
            >
              <BadgeCheck className="h-4 w-4" />
              {t("certificateQuestionCountVerified", { count: certificate.maxScore })}
            </div>
          </div>

          <div className="mx-auto mt-12 max-w-3xl">
            <Award className={`mx-auto h-12 w-12 ${certificateTheme.icon}`} />
            <p
              className={`mt-5 text-xs font-semibold uppercase tracking-[0.2em] ${certificateTheme.title}`}
            >
              {t("certificateOfAchievement")}
            </p>
            <div
              className="mx-auto mt-4 flex max-w-xs items-center justify-center gap-3"
              aria-hidden="true"
            >
              <span className={`h-px flex-1 ${certificateTheme.rule}`} />
              <span className={`h-1.5 w-1.5 rounded-full ${certificateTheme.dot}`} />
              <span className={`h-2.5 w-2.5 rounded-full ${certificateTheme.icon}`} />
              <span className={`h-1.5 w-1.5 rounded-full ${certificateTheme.dot}`} />
              <span className={`h-px flex-1 ${certificateTheme.rule}`} />
            </div>
            <p className="mt-5 text-sm text-slate-600">{t("certificatePresentedTo")}</p>
            <h1 className="mt-3 wrap-break-word text-3xl font-bold text-slate-950 sm:text-4xl">
              {certificate.playerName}
            </h1>
            <p className="mt-5 text-sm text-slate-600">
              {certificate.maxScore === 500
                ? t("certificateCompletionFull", { count: certificate.maxScore })
                : t("certificateCompletionQuiz", { count: certificate.maxScore })}
            </p>
            <p className="mt-3 wrap-break-word text-xl font-semibold text-slate-950 sm:text-2xl">
              {certificate.quizTitle}
            </p>
            {certificate.countryName && (
              <p className="mt-2 text-sm text-slate-600">
                {countryFlag(certificate.countryCode ?? "")} {certificate.countryName}
              </p>
            )}
          </div>

          <p className={`mx-auto mt-6 max-w-2xl text-sm italic ${certificateTheme.title}`}>
            {t("certificateAwardedRecognition")}
          </p>

          <div className="mx-auto mt-8 grid max-w-4xl gap-4 border-y border-slate-200 py-5 text-left sm:grid-cols-3">
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">{t("certificateFinalScore")}</p>
              <p className="mt-1 text-xl font-bold text-emerald-700">{certificate.percentage}%</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">{t("certificateIssued")}</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">{issuedDate}</p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">{t("country")}</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {certificate.countryName
                  ? `${countryFlag(certificate.countryCode ?? "")} ${certificate.countryName}`
                  : t("certificateNotProvided")}
              </p>
            </div>
          </div>

          <div className="mx-auto mt-8 grid max-w-4xl overflow-hidden rounded-md border border-slate-200 bg-slate-50 text-left sm:grid-cols-[1fr_1.2fr_9rem] sm:divide-x sm:divide-slate-200">
            <div className="p-4 sm:p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase text-emerald-700">
                <BadgeCheck className="h-4 w-4" /> {t("certificateVerifiedOnline")}
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">{t("certificateVerification")}</p>
              <p className="mt-1 text-xs text-slate-500">
                {t("certificateDigitallyVerifiable")}
              </p>
            </div>
            <div className="border-t border-slate-200 p-4 sm:border-t-0 sm:p-5 sm:text-center">
              <p className="text-xs font-medium uppercase text-slate-500">{t("certificateCredentialId")}</p>
              <p className="mt-2 break-all font-mono text-sm font-semibold text-slate-900">
                {certificate.code}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {t("certificateUseIdOrScan")}
              </p>
            </div>
            <div className="flex min-h-40 items-center justify-center border-t border-slate-200 p-3 sm:min-h-0 sm:border-t-0">
              {qrCode ? (
                <div className="flex flex-col items-center gap-1.5">
                  <img
                    src={qrCode}
                    alt={t("certificateScanToVerify")}
                    className="h-24 w-24 bg-white p-1"
                  />
                  <p className="text-[10px] font-semibold uppercase text-slate-500">
                    {t("certificateScanToVerify")}
                  </p>
                </div>
              ) : (
                <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
              )}
            </div>
          </div>

          <div className="mt-6 border-t border-amber-600/30 pt-4 text-center">
            <p className="text-xs font-semibold text-slate-800">{t("poweredBy")} SAPTech Uganda</p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-2 print:hidden sm:flex sm:flex-wrap sm:justify-center">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 sm:py-2"
        >
          <Printer className="h-4 w-4" /> {t("print")}
        </button>
        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={downloading}
          className="inline-flex items-center justify-center gap-1.5 rounded-md border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-accent sm:py-2"
        >
          {downloading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {t("downloadPdf")}
        </button>
        <button
          type="button"
          onClick={() => void handleShare()}
          className="inline-flex items-center justify-center gap-1.5 rounded-md border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-accent sm:py-2"
        >
          <Share2 className="h-4 w-4" /> {t("share")}
        </button>
        <Link
          to="/"
          className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2.5 text-sm font-medium text-foreground hover:bg-accent sm:py-2"
        >
          {t("backToQuizzes")}
        </Link>
      </div>
      {shareStatus && (
        <p
          className="mt-3 text-center text-sm text-muted-foreground print:hidden"
          aria-live="polite"
        >
          {shareStatus}
        </p>
      )}
    </div>
  );
}
