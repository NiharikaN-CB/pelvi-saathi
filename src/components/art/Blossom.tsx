import { cn } from "@/lib/utils";

const PETAL = "M0 0 C-11 -8 -12 -26 0 -34 C12 -26 11 -8 0 0 Z";

/** Original pink five-petal blossom with green leaves (SPEC §2.3). Decorative. */
export function Blossom({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      focusable="false"
      className={cn("pointer-events-none size-16", className)}
    >
      {/* Leaves */}
      <path d="M58 64 C40 66 22 80 16 102 C38 100 54 88 58 64 Z" fill="var(--leaf)" />
      <path
        d="M58 64 C44 78 32 88 16 102"
        stroke="var(--leaf-deep)"
        strokeWidth="1.5"
        fill="none"
      />
      <path d="M64 62 C82 58 102 64 112 82 C92 88 72 82 64 62 Z" fill="var(--leaf)" />
      <path
        d="M64 62 C80 68 96 74 112 82"
        stroke="var(--leaf-deep)"
        strokeWidth="1.5"
        fill="none"
      />
      {/* Petals with subtle shading */}
      <g transform="translate(60 52)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <g key={deg} transform={`rotate(${deg})`}>
            <path d={PETAL} fill="var(--blush)" stroke="var(--rose)" strokeWidth="1.5" />
            <path
              d="M0 -6 C-3 -14 -3 -22 0 -28"
              stroke="var(--rose)"
              strokeWidth="1"
              opacity="0.5"
              fill="none"
            />
          </g>
        ))}
        <circle r="6" fill="var(--rose)" />
        <circle r="2.5" fill="var(--cream)" />
      </g>
    </svg>
  );
}
