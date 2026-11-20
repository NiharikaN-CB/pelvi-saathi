import { useCallback, useEffect, useState } from "react";
import type { Language } from "@/i18n";

const PREFERRED: Record<Language, string[]> = {
  en: ["en-in", "en-gb", "en-us", "en"],
  kn: ["kn-in", "kn"],
  hi: ["hi-in", "hi"],
};

/** Picks a voice for the language, or null if the device has none (SPEC §3). */
export function pickVoice(
  voices: readonly SpeechSynthesisVoice[],
  lng: Language,
): SpeechSynthesisVoice | null {
  for (const prefix of PREFERRED[lng]) {
    const match = voices.find((v) => v.lang.toLowerCase().replace("_", "-").startsWith(prefix));
    if (match) return match;
  }
  return null;
}

/**
 * Web Speech "Read aloud". `available` is false when speechSynthesis is missing
 * or no voice exists for the active language, so the button can be hidden
 * rather than shown broken. Client-only.
 */
export function useSpeech(lng: Language) {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    const update = () => setVoice(pickVoice(synth.getVoices(), lng));
    update();
    synth.addEventListener?.("voiceschanged", update);
    return () => {
      synth.removeEventListener?.("voiceschanged", update);
      synth.cancel();
      setSpeaking(false);
    };
  }, [lng]);

  const stop = useCallback(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (!voice) return;
      const synth = window.speechSynthesis;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = 0.9;
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      setSpeaking(true);
      synth.speak(utterance);
    },
    [voice],
  );

  return { available: voice !== null, speaking, speak, stop };
}
