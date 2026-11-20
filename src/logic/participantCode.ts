/**
 * Non-identifying participant codes (SPEC §6.9), e.g. "PS-7KXQ".
 * Prefix, length and alphabet come from plan.json; the alphabet excludes the
 * ambiguous characters 0/O and 1/I.
 */

export type CodeFormat = { prefix: string; length: number; alphabet: string };

export const AMBIGUOUS_CHARACTERS = ["0", "O", "1", "I"] as const;

/** Uniform random integer in [0, max) from a crypto-strength source by default. */
export type RandomInt = (max: number) => number;

export const cryptoRandomInt: RandomInt = (max) => {
  // Rejection sampling avoids modulo bias.
  const limit = Math.floor(256 / max) * max;
  const byte = new Uint8Array(1);
  for (;;) {
    globalThis.crypto.getRandomValues(byte);
    if (byte[0]! < limit) return byte[0]! % max;
  }
};

export function generateCode(format: CodeFormat, randomInt: RandomInt = cryptoRandomInt): string {
  let body = "";
  for (let i = 0; i < format.length; i++) {
    body += format.alphabet[randomInt(format.alphabet.length)];
  }
  return format.prefix + body;
}

export function isValidCode(value: string, format: CodeFormat): boolean {
  if (!value.startsWith(format.prefix)) return false;
  const body = value.slice(format.prefix.length);
  return body.length === format.length && [...body].every((ch) => format.alphabet.includes(ch));
}

/**
 * Normalises typed input ("ps 7kxq", "7KXQ") to the canonical form, or null if
 * it can't be a valid code.
 */
export function normaliseCode(input: string, format: CodeFormat): string | null {
  const compact = input.toUpperCase().replace(/[\s-]/g, "");
  const prefix = format.prefix.replace(/-/g, "").toUpperCase();
  const body = compact.startsWith(prefix) ? compact.slice(prefix.length) : compact;
  const code = format.prefix + body;
  return isValidCode(code, format) ? code : null;
}

/**
 * Generates a code that is not in use. `isTaken` checks existing codes (in
 * Dexie). Throws after `maxAttempts` collisions, which with a 32-character
 * alphabet and 4 characters (1,048,576 codes) only happens if the space is
 * nearly full.
 */
export async function generateUniqueCode(
  format: CodeFormat,
  isTaken: (code: string) => Promise<boolean>,
  randomInt: RandomInt = cryptoRandomInt,
  maxAttempts = 50,
): Promise<string> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const code = generateCode(format, randomInt);
    if (!(await isTaken(code))) return code;
  }
  throw new Error("Could not generate an unused participant code");
}
