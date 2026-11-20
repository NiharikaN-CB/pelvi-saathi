import { cn } from "@/lib/utils";

/**
 * Soft organic blob shapes (SPEC §2.3). Decorative only. Five variants; place
 * them absolutely behind content and let them bleed off the page edge.
 */
const PATHS = {
  1: "M152 18c40 6 74 34 84 74s-6 86-40 112-86 34-126 18S2 160 4 116 30 32 70 18s42-6 82 0z",
  2: "M128 6c48 0 98 22 110 66s-10 76-24 112-52 66-98 60S20 206 8 162 2 72 34 38 80 6 128 6z",
  3: "M60 22c32-22 86-24 124-6s58 52 54 94-24 74-58 96-86 30-118 6S6 152 4 110 28 44 60 22z",
  4: "M118 12c34-10 78 4 100 34s26 70 12 108-46 70-90 80-90-6-112-44S2 108 18 72 84 22 118 12z",
  5: "M138 8c42 8 86 40 96 84s-18 80-48 108-78 46-120 32S2 176 4 132s16-80 46-102S96 0 138 8z",
} as const;

export type BlobVariant = keyof typeof PATHS;

export function Blob({
  variant = 1,
  tone = "blush",
  className,
}: {
  variant?: BlobVariant;
  tone?: "blush" | "leaf";
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 240 240"
      aria-hidden="true"
      focusable="false"
      className={cn(
        "pointer-events-none select-none",
        tone === "blush" ? "text-blush" : "text-leaf",
        className,
      )}
    >
      <path d={PATHS[variant]} fill="currentColor" />
    </svg>
  );
}
