import { useEffect, useRef, useState } from "react";
import { Play, Pause, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GeneratedVideoRow } from "@/lib/db";
import { speak, stopSpeaking } from "@/hooks/use-voice";
import type { LangCode } from "@/lib/i18n";

interface Props {
  video: GeneratedVideoRow;
  lang?: LangCode;
  className?: string;
}

/**
 * Scene-based promotional player. Renders THIS product's own unique scenes as a
 * Ken-Burns slideshow with caption overlays and an optional voice-over. Every
 * product has its own scenes/captions/voice-over, so nothing is ever shared.
 */
export function PromoVideo({ video, lang = "fr", className }: Props) {
  const scenes = (video.scenes ?? []).filter((s) => s.image_url || s.caption);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  useEffect(() => () => { clear(); stopSpeaking(); }, []);

  useEffect(() => {
    if (!playing) return;
    const dur = (scenes[idx]?.duration ?? 4) * 1000;
    clear();
    timer.current = setTimeout(() => {
      if (idx < scenes.length - 1) {
        setIdx((i) => i + 1);
      } else {
        setPlaying(false);
        setIdx(0);
      }
    }, dur);
    return clear;
  }, [playing, idx, scenes.length]);

  const start = () => {
    setIdx(0);
    setPlaying(true);
    if (!muted && video.voiceover_text) speak(video.voiceover_text, lang);
  };
  const toggle = () => {
    if (playing) {
      setPlaying(false);
      clear();
      stopSpeaking();
    } else {
      setPlaying(true);
      if (!muted && video.voiceover_text && idx === 0) speak(video.voiceover_text, lang);
    }
  };
  const replay = () => { stopSpeaking(); setIdx(0); setPlaying(true); if (!muted && video.voiceover_text) speak(video.voiceover_text, lang); };

  if (scenes.length === 0) {
    return (
      <div className={cn("grid place-items-center rounded-2xl bg-secondary text-sm text-muted-foreground", className)}>
        Aucune scène générée.
      </div>
    );
  }

  const scene = scenes[idx];

  return (
    <div className={cn("group relative overflow-hidden rounded-2xl bg-foreground/90", className)}>
      {scene.image_url ? (
        <img
          key={idx}
          src={scene.image_url}
          alt={scene.caption}
          className={cn("h-full w-full object-cover", playing && "animate-kenburns")}
        />
      ) : (
        <div className="grid h-full w-full place-items-center bg-gradient-brand" />
      )}

      {/* Caption overlay */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-foreground/80 to-transparent p-4 pt-10">
        <p className="font-display text-lg font-extrabold leading-tight text-background drop-shadow">
          {scene.caption}
        </p>
      </div>

      {/* Scene progress */}
      <div className="absolute inset-x-3 top-3 flex gap-1.5">
        {scenes.map((_, i) => (
          <span key={i} className={cn("h-1 flex-1 rounded-full", i <= idx ? "bg-background" : "bg-background/30")} />
        ))}
      </div>

      {/* Big play overlay */}
      {!playing && (
        <button
          onClick={start}
          aria-label="Lire la vidéo promo"
          className="absolute inset-0 grid place-items-center bg-foreground/25 transition hover:bg-foreground/35"
        >
          <span className="grid h-14 w-14 place-items-center rounded-full bg-background/90 text-foreground shadow-card">
            <Play className="h-6 w-6 translate-x-0.5" />
          </span>
        </button>
      )}

      {/* Controls */}
      <div className="absolute right-3 top-6 flex flex-col gap-2 opacity-0 transition group-hover:opacity-100">
        <button onClick={toggle} className="grid h-8 w-8 place-items-center rounded-full bg-background/85 text-foreground" aria-label={playing ? "Pause" : "Lire"}>
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <button onClick={replay} className="grid h-8 w-8 place-items-center rounded-full bg-background/85 text-foreground" aria-label="Recommencer">
          <RotateCcw className="h-4 w-4" />
        </button>
        <button
          onClick={() => { setMuted((m) => { if (!m) stopSpeaking(); return !m; }); }}
          className="grid h-8 w-8 place-items-center rounded-full bg-background/85 text-foreground"
          aria-label={muted ? "Activer la voix" : "Couper la voix"}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
