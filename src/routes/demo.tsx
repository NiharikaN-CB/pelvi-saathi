import { useEffect, useRef, useState } from "react";
import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, LogOut, Pause, Play, RotateCcw, Timer } from "lucide-react";
import { Page, PageHeader } from "@/components/layout/Page";
import { NotFoundPage } from "@/components/layout/StatusPages";
import { DemoScene } from "@/components/demo/DemoScenes";
import { Button } from "@/components/ui/button";
import { DEMO_SCRIPT, DEMO_TOTAL_SECONDS, demoPosition, demoStepStart } from "@/content/demoScript";
import { useT } from "@/i18n";
import { DEMO_MODE_ENABLED } from "@/lib/version";

export const Route = createFileRoute("/demo")({
  // VITE_ENABLE_DEMO_MODE=false removes Demo mode entirely (SPEC §3).
  beforeLoad: () => {
    if (!DEMO_MODE_ENABLED) throw notFound();
  },
  notFoundComponent: NotFoundPage,
  component: DemoPage,
});

const TICK_MS = 250;

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Demo mode, 3 minutes (SPEC §6.16): a timed, auto-advancing walkthrough
 * with Next / Previous / Pause, a countdown and progress bar, and a
 * persistent DEMO MODE ribbon. An isolated in-memory sandbox: it never imports
 * the data layer, so nothing is written to Dexie and real counts are never
 * touched.
 */
function DemoPage() {
  const { t } = useT();
  const navigate = useNavigate();
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const last = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) {
      last.current = null;
      return;
    }
    const id = window.setInterval(() => {
      const now = performance.now();
      const delta = last.current === null ? 0 : (now - last.current) / 1000;
      last.current = now;
      setElapsed((e) => Math.min(DEMO_TOTAL_SECONDS, e + delta));
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [playing]);

  const { index, within, finished } = demoPosition(elapsed);
  useEffect(() => {
    if (finished) setPlaying(false);
  }, [finished]);

  const step = DEMO_SCRIPT[index]!;
  const goTo = (i: number) =>
    setElapsed(demoStepStart(Math.max(0, Math.min(DEMO_SCRIPT.length, i))));
  const exit = () => void navigate({ to: "/" });
  const progress = (elapsed / DEMO_TOTAL_SECONDS) * 100;

  const ribbon = (
    <div
      className="sticky top-0 z-40 -mx-4 mb-4 flex flex-wrap items-center justify-between gap-2 bg-rose-button px-4 py-2 text-white md:fixed md:inset-x-0 md:bottom-0 md:top-auto md:mx-0 md:mb-0 md:justify-center md:gap-6"
      role="status"
      data-testid="demo-ribbon"
    >
      <span className="text-body font-bold tracking-wider">{t("content.demo.ribbon")}</span>
      <span className="text-small">{t("demoMode.sandbox")}</span>
      <Button
        size="sm"
        variant="outline"
        className="border-white bg-transparent text-white hover:bg-white/15"
        onClick={exit}
      >
        <LogOut aria-hidden="true" />
        {t("demoMode.exit")}
      </Button>
    </div>
  );

  if (!started) {
    return (
      <Page width="flow" className="md:pb-24">
        {ribbon}
        <PageHeader
          eyebrow={t("demoMode.eyebrow")}
          title={t("pages.demo")}
          lead={t("demoMode.lead")}
          accent
        />
        <Button
          size="lg"
          className="w-full md:w-auto"
          onClick={() => {
            setElapsed(0);
            setStarted(true);
            setPlaying(true);
          }}
        >
          <Play aria-hidden="true" />
          {t("demoMode.start")}
        </Button>
      </Page>
    );
  }

  return (
    <Page width="flow" className="md:pb-24">
      {ribbon}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-body font-bold text-teal" data-testid="demo-step">
          {t("demoMode.stepOf", { n: index + 1, total: DEMO_SCRIPT.length })}
        </p>
        <p className="flex items-center gap-1 text-body font-bold" data-testid="demo-remaining">
          <Timer className="size-5 text-teal" aria-hidden="true" />
          {t("demoMode.remaining", { time: formatTime(DEMO_TOTAL_SECONDS - elapsed) })}
        </p>
      </div>
      <div
        className="h-3 overflow-hidden rounded-full bg-blush"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={DEMO_TOTAL_SECONDS}
        aria-valuenow={Math.round(elapsed)}
        aria-label={t("demoMode.remaining", { time: formatTime(DEMO_TOTAL_SECONDS - elapsed) })}
      >
        <span
          className="block h-full bg-rose-button transition-[width] duration-200"
          style={{ width: `${progress}%` }}
        />
      </div>

      {finished ? (
        <section className="mt-6 rounded-card bg-leaf p-5 text-leaf-ink" aria-live="polite">
          <h2 className="text-h3 text-leaf-ink">{t("demoMode.finished")}</h2>
          <p className="mt-2 text-lead">{t("demoMode.finishedBody")}</p>
          <div className="mt-4 flex flex-col gap-3 md:flex-row">
            <Button
              size="lg"
              onClick={() => {
                setElapsed(0);
                setPlaying(true);
              }}
            >
              <RotateCcw aria-hidden="true" />
              {t("demoMode.restart")}
            </Button>
            <Button size="lg" variant="outline" onClick={exit}>
              <LogOut aria-hidden="true" />
              {t("demoMode.exit")}
            </Button>
          </div>
        </section>
      ) : (
        <>
          <p className="mt-5 text-lead font-bold" aria-live="polite" data-testid="demo-caption">
            {t(step.captionKey)}
          </p>
          <div className="mt-4" data-testid={`demo-scene-${step.id}`}>
            <DemoScene id={step.id} within={within} />
          </div>
        </>
      )}

      <div className="mt-6 grid grid-cols-3 gap-2">
        <Button
          variant="outline"
          size="lg"
          disabled={index === 0 && !finished}
          onClick={() => goTo(finished ? DEMO_SCRIPT.length - 1 : index - 1)}
        >
          <ChevronLeft aria-hidden="true" />
          <span className="max-[400px]:sr-only">{t("demoMode.previous")}</span>
        </Button>
        <Button
          variant="secondary"
          size="lg"
          disabled={finished}
          onClick={() => setPlaying((p) => !p)}
          aria-pressed={!playing}
        >
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          <span className="max-[400px]:sr-only">
            {playing ? t("demoMode.pause") : t("demoMode.play")}
          </span>
        </Button>
        <Button variant="outline" size="lg" disabled={finished} onClick={() => goTo(index + 1)}>
          <span className="max-[400px]:sr-only">{t("demoMode.next")}</span>
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </Page>
  );
}
