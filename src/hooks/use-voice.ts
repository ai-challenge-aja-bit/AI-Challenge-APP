import { useCallback, useEffect, useRef, useState } from "react";
import type { LangCode } from "@/lib/i18n";

// Minimal typings for the Web Speech API (not in TS DOM lib by default).
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult:
    | ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void)
    | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  onspeechend: (() => void) | null;
}

/**
 * Map app languages to the closest browser speech-recognition locale.
 * Many West-African languages aren't supported by browser STT, so we fall
 * back to French (the lingua franca for most SMEs) for best accuracy.
 */
export function speechLocale(lang: LangCode): string {
  switch (lang) {
    case "en": return "en-US";
    case "sw": return "sw-KE";
    case "ha": return "ha-NG";
    case "fr":
    case "bm": // Bambara
    case "ff": // Pulaar
    case "wo": // Wolof
    case "mnk": // Malinké
    case "sus": // Soussou
    default:
      return "fr-FR";
  }
}

function getRecognition(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

/** Text-to-speech: speaks a response aloud in the requested language. */
export function speak(text: string, lang: LangCode = "fr") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[*#_`>•]/g, ""));
  u.lang = speechLocale(lang);
  u.rate = 1.02;
  u.pitch = 1;
  // Prefer a voice that matches the locale when available.
  const voices = window.speechSynthesis.getVoices();
  const match = voices.find((v) => v.lang === u.lang) ?? voices.find((v) => v.lang.startsWith(u.lang.split("-")[0]));
  if (match) u.voice = match;
  window.speechSynthesis.speak(u);
}

/** Stops any ongoing text-to-speech playback. */
export function stopSpeaking() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
}

interface STTOptions {
  /** Called as the user speaks, for live feedback. */
  onInterim?: (text: string) => void;
}

/**
 * Speech-to-text via the Web Speech API, optimised for quick capture:
 * interim results for instant feedback, multiple alternatives for accuracy,
 * and automatic stop when the speaker pauses.
 */
export function useSpeechToText(
  onResult: (text: string) => void,
  lang: LangCode = "fr",
  options: STTOptions = {},
) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const finalRef = useRef("");
  const lastInterimRef = useRef("");
  const cbRef = useRef(onResult);
  const interimRef = useRef(options.onInterim);
  cbRef.current = onResult;
  interimRef.current = options.onInterim;

  useEffect(() => {
    const rec = getRecognition();
    if (!rec) {
      setSupported(false);
      return;
    }
    rec.lang = speechLocale(lang);
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 3;

    rec.onresult = (e) => {
      let interim = "";
      let final = "";
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i];
        // Pick the highest-confidence alternative when available for accuracy.
        const transcript = res[0]?.transcript ?? "";
        if (res.isFinal) final += transcript;
        else interim += transcript;
      }
      if (interim) {
        lastInterimRef.current = interim;
        interimRef.current?.(interim);
      }
      if (final) finalRef.current = final;
    };
    rec.onspeechend = () => {
      try { rec.stop(); } catch { /* noop */ }
    };
    rec.onend = () => {
      setListening(false);
      // Fall back to the last interim transcript if the browser never flagged
      // a final result — this avoids the "had to repeat myself" experience.
      const text = (finalRef.current || lastInterimRef.current).trim();
      if (text) {
        cbRef.current(text);
      }
      finalRef.current = "";
      lastInterimRef.current = "";
    };
    rec.onerror = (ev) => {
      // "aborted" / "no-speech" are recoverable — just stop listening quietly.
      if (ev?.error && ev.error !== "no-speech" && ev.error !== "aborted") {
        console.warn("STT error:", ev.error);
      }
      setListening(false);
    };
    recRef.current = rec;
    return () => {
      try { rec.abort(); } catch { /* noop */ }
    };
  }, [lang]);

  const start = useCallback(() => {
    if (!recRef.current) return;
    finalRef.current = "";
    lastInterimRef.current = "";
    try {
      setListening(true);
      recRef.current.start();
    } catch {
      // Calling start() twice throws; reset state so the next tap works.
      setListening(false);
    }
  }, []);

  const stop = useCallback(() => {
    try { recRef.current?.stop(); } catch { /* noop */ }
    setListening(false);
  }, []);

  return { listening, supported, start, stop };
}
