import { cn } from "@/lib/utils";

const PETALS = 8;
const petals = Array.from({ length: PETALS }, (_, i) => {
  const angle = (i / PETALS) * Math.PI * 2;
  return { cx: 50 + Math.cos(angle) * 27, cy: 50 + Math.sin(angle) * 27 };
});

/** Small green rounded-petal "splat" flower (SPEC §2.3). Use sparingly as an accent. */
export function Starburst({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
      className={cn("pointer-events-none size-6 text-leaf", className)}
    >
      <g fill="currentColor">
        <circle cx="50" cy="50" r="30" />
        {petals.map((p, i) => (
          <circle key={i} cx={p.cx.toFixed(2)} cy={p.cy.toFixed(2)} r="16" />
        ))}
      </g>
      <circle cx="50" cy="50" r="9" fill="var(--forest)" opacity="0.35" />
    </svg>
  );
}
