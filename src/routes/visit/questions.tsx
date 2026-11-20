import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Page, PageHeader } from "@/components/layout/Page";
import { Button } from "@/components/ui/button";
import { YesNoPills } from "@/components/visit/Choices";
import { ReadAloudButton } from "@/components/visit/ReadAloudButton";
import { FieldError, InfoNote } from "@/components/visit/SafetyNotes";
import { VisitStep, guardVisitStep } from "@/components/visit/VisitStep";
import { screening } from "@/content";
import { updateDraft, type DraftRecord, type YesNo } from "@/db";
import { useT } from "@/i18n";
import { T } from "@/i18n/T";
import { answersComplete, unansweredQuestions } from "@/logic/routing";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/visit/questions")({
  beforeLoad: () => guardVisitStep("questions"),
  component: () => <VisitStep step="questions">{(draft) => <Questions draft={draft} />}</VisitStep>,
});

type QId = "q1" | "q2" | "q3";

/**
 * Visit step 2: three screening questions (SPEC §6.3, FR-VIS-02/-06/-07).
 * One card at a time on mobile, all stacked from 768px. Continue stays
 * inactive until all three are answered; unanswered is never "No".
 */
function Questions({ draft }: { draft: DraftRecord }) {
  const { t } = useT();
  const navigate = useNavigate();
  const answers = draft.data.answers;
  const items = screening.items as { id: QId; textKey: string }[];
  const [index, setIndex] = useState(() => {
    const first = unansweredQuestions(answers)[0];
    return first ? items.findIndex((q) => q.id === first) : 0;
  });
  const [tried, setTried] = useState(false);
  const complete = answersComplete(answers);
  const missing = unansweredQuestions(answers);

  const answer = (id: QId, value: YesNo) =>
    void updateDraft(draft.id, { data: { answers: { ...answers, [id]: value } } });

  const onContinue = () => {
    if (!complete) {
      setTried(true);
      const first = missing[0];
      if (first) setIndex(items.findIndex((q) => q.id === first));
      return;
    }
    void navigate({ to: "/visit/warning-signs" });
  };

  return (
    <Page width="flow">
      <PageHeader eyebrow={t("visit.questions.eyebrow")} title={t("pages.visitQuestions")} />
      <InfoNote className="mb-5">
        <T k={screening.noteKey} />
      </InfoNote>

      <p className="mb-3 text-body font-bold text-teal md:hidden" aria-live="polite">
        {t("visit.questions.progress", { current: index + 1, total: items.length })}
      </p>

      <ol className="grid gap-4">
        {items.map((q, i) => {
          const value = answers[q.id];
          const flagged = tried && value === null;
          const headingId = `${q.id}-text`;
          return (
            <li
              key={q.id}
              className={cn(
                "rounded-card border-2 bg-card p-4 shadow-soft md:block md:p-5",
                i === index ? "block" : "hidden",
                flagged ? "border-rust" : "border-hairline",
              )}
              data-testid={`question-${q.id}`}
              data-flagged={flagged || undefined}
            >
              <div className="flex items-start justify-between gap-3">
                <h2
                  id={headingId}
                  className="flex items-start gap-3 font-sans text-lead font-bold text-ink"
                >
                  <span
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-rose-button text-body text-white"
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <span>
                    <T k={q.textKey} />
                  </span>
                </h2>
              </div>
              <div className="mt-2 ms-12">
                <ReadAloudButton text={t(q.textKey)} />
              </div>
              <div className="mt-4">
                <YesNoPills
                  value={value}
                  labelledBy={headingId}
                  invalid={flagged}
                  onChange={(v) => answer(q.id, v)}
                />
              </div>
              {flagged && <FieldError>{t("visit.questions.pleaseAnswer")}</FieldError>}
            </li>
          );
        })}
      </ol>

      {/* One-at-a-time navigation on mobile */}
      <div className="mt-4 flex justify-between gap-2 md:hidden">
        <Button
          variant="outline"
          disabled={index === 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
        >
          <ArrowLeft aria-hidden="true" />
          {t("visit.questions.previousQuestion")}
        </Button>
        {index < items.length - 1 && (
          <Button
            variant="outline"
            onClick={() => setIndex((i) => Math.min(items.length - 1, i + 1))}
          >
            {t("visit.questions.nextQuestion")}
            <ArrowRight aria-hidden="true" />
          </Button>
        )}
      </div>

      <div aria-live="assertive">
        {tried && !complete && <FieldError>{t("visit.questions.incomplete")}</FieldError>}
      </div>
      <Button
        size="lg"
        className={cn("mt-6 w-full md:w-auto", !complete && "opacity-60")}
        aria-disabled={!complete}
        onClick={onContinue}
      >
        {t("visit.questions.continue")}
        <ArrowRight aria-hidden="true" />
      </Button>
    </Page>
  );
}
