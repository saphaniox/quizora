import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BadgeCheck, Eye } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import i18n from "@/lib/i18n";

export const Route = createFileRoute("/certificate/")({
  head: () => ({
    meta: [
      { title: `${i18n.t("certificateVerifyTitle")} - Quitech` },
      {
        name: "description",
        content: i18n.t("certificateVerifyDescription"),
      },
      { property: "og:title", content: `${i18n.t("certificateVerifyTitle")} - Quitech` },
      { property: "og:description", content: i18n.t("certificateVerifyDescription") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VerifyPage,
});

function VerifyPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [code, setCode] = useState("");

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-border bg-card p-5 shadow-sm sm:p-8">
        <BadgeCheck className="h-7 w-7 text-primary" />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-card-foreground">
          {t("certificateVerifyTitle")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("certificateVerifyDescription")}
        </p>
        <form
          className="mt-6 flex flex-col gap-3 sm:flex-row sm:gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const trimmed = code.trim().toUpperCase();
            if (trimmed) void navigate({ to: "/certificate/$code", params: { code: trimmed } });
          }}
        >
          <input
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder={t("certificateCodePlaceholder")}
            aria-label={t("certificateCodeAria")}
            className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2.5 font-mono text-sm uppercase text-foreground placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button
            type="submit"
            className="w-full shrink-0 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 sm:w-auto"
          >
            {t("verify")}
          </button>
        </form>
        <Link
          to="/certificate-samples"
          className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          <Eye className="h-4 w-4" />
          {t("certificateSamplesLink")}
        </Link>
      </div>
    </div>
  );
}
