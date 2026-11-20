import type { WarningState } from "./routing";

/**
 * Mutually exclusive warning-sign choices (SPEC §6.4): ticking a sign clears
 * "None"; ticking "None" clears every sign. Unticking the last sign returns
 * the step to "not answered" (none: null) — never to "none".
 */
export function toggleSign(state: WarningState, id: string, checked: boolean): WarningState {
  const signs = checked
    ? Array.from(new Set([...state.signs, id]))
    : state.signs.filter((s) => s !== id);
  return { signs, none: signs.length > 0 ? false : null };
}

export function toggleNone(state: WarningState, checked: boolean): WarningState {
  return checked ? { signs: [], none: true } : { signs: [...state.signs], none: null };
}
