import { cn } from "@/lib/utils";

/**
 * Original single-line coral drawing of a calm woman's profile (SPEC §2.3).
 * Drawn for PelviSaathi; not derived from stock art. Decorative.
 */
export function LineArtFace({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 250"
      aria-hidden="true"
      focusable="false"
      className={cn("pointer-events-none text-rose", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* One continuous stroke: nape → bun → crown → forehead → nose → lips → chin → throat */}
      <path
        d="M66 244 C68 222 72 202 78 186
           C62 182 50 172 44 158
           C30 160 18 150 18 136 C18 120 32 112 44 118
           C40 82 64 44 108 42
           C138 41 154 60 154 84
           C154 93 153 99 156 105
           C160 113 166 120 167 126
           C168 130 163 132 157 133
           C159 136 161 140 158 143
           C155 145 153 145 155 148
           C159 152 157 158 152 162
           C148 167 142 171 133 173
           C127 174 123 178 123 186
           C123 204 127 222 134 244"
      />
      {/* Closed, calm eye and a soft line of hair */}
      <path d="M131 99 C135 104 142 104 146 99" />
      <path d="M108 42 C86 52 70 78 74 112 C76 132 70 150 58 160" />
    </svg>
  );
}
