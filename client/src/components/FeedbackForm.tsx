import { Mail } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { createFeedback, type FeedbackType } from "@/lib/api";
import { notifications } from "@/lib/notifications";
import { useTranslation } from "react-i18next";

export function FeedbackForm() {
  const { t } = useTranslation();
  const [feedbackType, setFeedbackType] = useState<FeedbackType>("feature");
  const [feedback, setFeedback] = useState("");
  const [contact, setContact] = useState("");
  const [feedbackState, setFeedbackState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  useEffect(() => {
    if (feedbackState === "sent") {
      notifications.success(t("thanksForSharing"), {
        description: t("feedbackSent"),
      });
    } else if (feedbackState === "error") {
      notifications.error(t("feedbackFailed"), {
        description: t("tryAgainSoon"),
      });
    }
  }, [feedbackState, t]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedbackState("sending");
    try {
      await createFeedback({
        type: feedbackType,
        message: feedback,
        contact,
      });
      setFeedback("");
      setContact("");
      setFeedbackState("sent");
    } catch {
      setFeedbackState("error");
    }
  };

  return (
    <section className="rounded-lg border border-primary/30 bg-primary/5 p-6 sm:p-8">
      <div className="max-w-2xl">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">
          {t("helpShapeQuitech")}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{t("feedbackIntro")}</p>
      </div>
      <form onSubmit={handleSubmit} className="mt-6 max-w-2xl space-y-4">
        <div>
          <label htmlFor="feedback-type" className="block text-sm font-medium text-foreground">
            {t("feedbackTypeLabel")}
          </label>
          <select
            id="feedback-type"
            value={feedbackType}
            onChange={(event) => setFeedbackType(event.target.value as FeedbackType)}
            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="feature">{t("featureIdea")}</option>
            <option value="topic">{t("missingQuizTopic")}</option>
            <option value="bug">{t("bugReport")}</option>
            <option value="general">{t("generalFeedback")}</option>
          </select>
        </div>
        <div>
          <label htmlFor="feedback-message" className="block text-sm font-medium text-foreground">
            {t("feedbackMessageLabel")}
          </label>
          <textarea
            id="feedback-message"
            required
            minLength={10}
            value={feedback}
            onChange={(event) => setFeedback(event.target.value)}
            placeholder={t("feedbackMessagePlaceholder")}
            rows={5}
            className="mt-2 w-full resize-y rounded-md border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <div>
          <label htmlFor="feedback-contact" className="block text-sm font-medium text-foreground">
            {t("feedbackContactLabel")}{" "}
            <span className="font-normal text-muted-foreground">{t("optional")}</span>
          </label>
          <input
            id="feedback-contact"
            value={contact}
            onChange={(event) => setContact(event.target.value)}
            placeholder={t("feedbackContactPlaceholder")}
            className="mt-2 w-full rounded-md border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <button
          type="submit"
          disabled={feedbackState === "sending"}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
        >
          <Mail className="h-4 w-4" />
          {feedbackState === "sending" ? t("sending") : t("sendFeedback")}
        </button>
      </form>
    </section>
  );
}
