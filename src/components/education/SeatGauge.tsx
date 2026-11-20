import { useEffect, useRef, useState } from "react";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";

export type CueState = "idle" | "lift" | "bearDown";

/** Needle angles in degrees (0 = straight up). Purely illustrative; no values are shown. */
export const REST_ANGLE = -60;
export const BEAR_DOWN_ANGLE = 45;
const SETTLE_AFTER_MS = 1400;

const TICKS = Array.from({ length: 13 }, (_, i) => -120 + i * 20);

/**
 * Simulated pressure dial (SPEC §6.7, FR-SEAT-01/-02): cream face, teal ticks,
 * coral needle, next to a stylised cushion. "Correct lift" keeps the needle
 * steady with a tiny wobble; "Bearing down" swings it clockwise, then it
 * settles back. The dial has no numbers: it is a cue, not a measurement.
 */
export function SeatGauge({ cue, pulse = 0 }: { cue: CueState; pulse?: number }) {
  const { t } = useT();
  const [angle, setAngle] = useState(REST_ANGLE);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    window.clearTimeout(timer.current);
    if (cue === "bearDown") {
      setAngle(BEAR_DOWN_ANGLE);
      timer.current = window.setTimeout(() => setAngle(REST_ANGLE), SETTLE_AFTER_MS);
    } else {
      setAngle(REST_ANGLE);
    }
    return () => window.clearTimeout(timer.current);
  }, [cue, pulse]);

  const pressed = angle !== REST_ANGLE;

  return (
    <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[1fr_auto]">
      <svg
        viewBox="0 0 200 200"
        role="img"
        aria-label={t("content.seat.dialLabel")}
        className="mx-auto w-full max-w-[240px]"
        data-testid="seat-dial"
        data-angle={angle}
      >
        <circle cx="100" cy="100" r="92" fill="var(--cream)" stroke="var(--teal)" strokeWidth="4" />
        <path
          d="M 100 100 m -64.95 37.5 A 75 75 0 1 1 164.95 137.5"
          fill="none"
          stroke="var(--blush)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        {TICKS.map((a, i) => (
          <line
            key={a}
            x1="100"
            y1={i % 3 === 0 ? 20 : 26}
            x2="100"
            y2="34"
            stroke="var(--teal)"
            strokeWidth={i % 3 === 0 ? 3 : 2}
            strokeLinecap="round"
            transform={`rotate(${a} 100 100)`}
          />
        ))}
        <g
          className={cn(
            "transition-transform duration-500 [transition-timing-function:cubic-bezier(0.3,1.5,0.5,1)]",
          )}
          style={{ transform: `rotate(${angle}deg)`, transformOrigin: "100px 100px" }}
        >
          <g
            className={cue === "lift" ? "animate-[needle-wobble_1.6s_ease-in-out_infinite]" : ""}
            style={{ transformOrigin: "100px 100px" }}
          >
            <path d="M100 30 L106 100 L94 100 Z" fill="var(--rose)" />
            <circle cx="100" cy="100" r="9" fill="var(--rose)" />
            <circle cx="100" cy="100" r="3.5" fill="var(--cream)" />
          </g>
        </g>
      </svg>
      {/* Stylised cushion connected to the dial */}
      <svg
        viewBox="0 0 160 90"
        aria-label={t("content.seat.cushionLabel")}
        role="img"
        className="mx-auto w-40"
      >
        <path d="M150 20 C150 4 120 4 120 20" fill="none" stroke="var(--teal)" strokeWidth="4" />
        <rect
          x="10"
          y="30"
          width="140"
          height="46"
          rx="23"
          fill="var(--leaf)"
          stroke="var(--forest)"
          strokeWidth="3"
          className="transition-transform duration-300"
          style={{
            transform: pressed ? "scaleY(0.88)" : "scaleY(1)",
            transformOrigin: "80px 76px",
          }}
        />
        <path
          d="M30 53 Q80 43 130 53"
          fill="none"
          stroke="var(--leaf-deep)"
          strokeWidth="2"
          opacity="0.5"
        />
      </svg>
    </div>
  );
}
