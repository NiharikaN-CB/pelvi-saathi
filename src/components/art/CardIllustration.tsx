import { cn } from "@/lib/utils";

/**
 * Original flat illustrations for the picture cards (SPEC §6.8): a simple,
 * modest, culturally neutral seated figure with one visual cue per step.
 * Drawn for PelviSaathi; no photographs, no stock art.
 */
export type IllustrationId =
  "position" | "breathe" | "lift" | "relax" | "avoid" | "repeat" | "lift-cue";

const SKIN = "#B97D57";
const HAIR = "#3A2A24";

/** Seated woman, front view, on a low stool. */
function SeatedFigure() {
  return (
    <g>
      {/* stool */}
      <rect x="58" y="128" width="84" height="9" rx="4" fill="var(--teal)" />
      <path
        d="M66 137 L62 158 M134 137 L138 158"
        stroke="var(--teal)"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* feet */}
      <ellipse cx="80" cy="160" rx="10" ry="4" fill={SKIN} />
      <ellipse cx="120" cy="160" rx="10" ry="4" fill={SKIN} />
      {/* lower legs */}
      <path
        d="M80 130 L80 158 M120 130 L120 158"
        stroke="var(--rose-deep)"
        strokeWidth="13"
        strokeLinecap="round"
      />
      {/* lap / long tunic */}
      <path d="M70 102 Q100 96 130 102 L136 132 Q100 138 64 132 Z" fill="var(--rose)" />
      {/* torso */}
      <path d="M80 62 Q100 54 120 62 L128 106 Q100 112 72 106 Z" fill="var(--rose)" />
      {/* scarf over shoulder */}
      <path
        d="M82 62 Q96 82 124 100"
        stroke="var(--blush)"
        strokeWidth="7"
        fill="none"
        strokeLinecap="round"
      />
      {/* arms resting on lap */}
      <path
        d="M80 66 Q66 88 82 104"
        stroke={SKIN}
        strokeWidth="8"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M120 66 Q134 88 118 104"
        stroke={SKIN}
        strokeWidth="8"
        fill="none"
        strokeLinecap="round"
      />
      {/* neck and head */}
      <rect x="95" y="48" width="10" height="12" rx="4" fill={SKIN} />
      <circle cx="100" cy="38" r="15" fill={SKIN} />
      {/* hair with bun */}
      <path d="M85 36 Q86 20 100 21 Q114 20 115 36 Q108 28 100 28 Q92 28 85 36 Z" fill={HAIR} />
      <circle cx="100" cy="17" r="7" fill={HAIR} />
      {/* calm closed eyes and small smile */}
      <path
        d="M93 39 q3 2 6 0 M101 39 q3 2 6 0"
        stroke={HAIR}
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M96 46 q4 3 8 0" stroke={HAIR} strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </g>
  );
}

function UpArrow({
  x,
  y,
  color = "var(--forest)",
  size = 1,
}: {
  x: number;
  y: number;
  color?: string;
  size?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`} fill={color}>
      <path d="M0 -22 L14 -4 L5 -4 L5 14 L-5 14 L-5 -4 L-14 -4 Z" />
    </g>
  );
}

function DownArrowCrossed({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M0 22 L14 4 L5 4 L5 -14 L-5 -14 L-5 4 L-14 4 Z" fill="var(--rust)" />
      <circle r="24" fill="none" stroke="var(--rust)" strokeWidth="4" />
      <path d="M-17 -17 L17 17" stroke="var(--rust)" strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

function Overlay({ id }: { id: IllustrationId }) {
  switch (id) {
    case "position":
      return (
        <g fill="var(--leaf)">
          <path d="M160 150 C150 130 160 112 176 104 C180 122 174 140 160 150 Z" />
          <path
            d="M160 150 C166 136 172 124 176 104"
            stroke="var(--leaf-deep)"
            strokeWidth="1.5"
            fill="none"
          />
        </g>
      );
    case "breathe":
      return (
        <g stroke="var(--teal)" strokeWidth="3" fill="none" strokeLinecap="round">
          <path d="M122 44 q8 -4 16 0 t16 0" />
          <path d="M126 54 q8 -4 16 0 t16 0" />
          <path d="M122 64 q8 -4 16 0 t16 0" />
        </g>
      );
    case "lift":
      return (
        <g>
          <UpArrow x={100} y={112} size={0.9} />
          <path
            d="M44 118 L62 118 M56 112 L62 118 L56 124"
            stroke="var(--forest)"
            strokeWidth="3.5"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M156 118 L138 118 M144 112 L138 118 L144 124"
            stroke="var(--forest)"
            strokeWidth="3.5"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    case "relax":
      return (
        <g stroke="var(--teal)" strokeWidth="3" fill="none" strokeLinecap="round">
          <path d="M150 70 q6 8 0 16 t0 16 t0 16" />
          <path d="M50 70 q-6 8 0 16 t0 16 t0 16" />
          <circle cx="100" cy="116" r="6" fill="var(--blush)" stroke="var(--teal)" />
        </g>
      );
    case "avoid":
      return <DownArrowCrossed x={162} y={64} size={0.75} />;
    case "repeat":
      return (
        <g>
          <g transform="translate(150 40)">
            <circle r="9" fill="var(--rose)" />
            <path d="M-16 6 L16 6" stroke="var(--teal)" strokeWidth="3" strokeLinecap="round" />
          </g>
          <g transform="translate(170 76)">
            <circle r="10" fill="var(--rose)" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <path
                key={a}
                d="M0 -14 L0 -18"
                stroke="var(--rose)"
                strokeWidth="3"
                strokeLinecap="round"
                transform={`rotate(${a})`}
              />
            ))}
          </g>
          <g transform="translate(150 112)">
            <path d="M6 -10 A11 11 0 1 0 6 10 A8 8 0 1 1 6 -10 Z" fill="var(--teal)" />
          </g>
        </g>
      );
    case "lift-cue":
      return null;
  }
}

export function CardIllustration({
  id,
  title,
  className,
}: {
  id: IllustrationId | string;
  /** Accessible description; omit for decorative use. */
  title?: string;
  className?: string;
}) {
  const known = id as IllustrationId;
  if (known === "lift-cue") {
    return (
      <svg
        viewBox="0 0 200 120"
        role={title ? "img" : undefined}
        aria-label={title}
        aria-hidden={title ? undefined : true}
        className={cn("w-full", className)}
      >
        <rect x="0" y="0" width="200" height="120" rx="12" fill="var(--cream)" />
        <UpArrow x={64} y={62} size={1.7} />
        <DownArrowCrossed x={146} y={60} size={1.1} />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 200 170"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn("w-full", className)}
    >
      <ellipse cx="100" cy="162" rx="80" ry="6" fill="var(--leaf)" opacity="0.45" />
      <SeatedFigure />
      <Overlay id={known} />
    </svg>
  );
}
