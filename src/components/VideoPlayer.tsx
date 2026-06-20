import { useRef, useState } from "react";
import { Play, Pause, RotateCcw, Maximize, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  src: string;
  poster?: string | null;
  className?: string;
}

export function VideoPlayer({ src, poster, className }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      setStarted(true);
      v.play();
    } else {
      v.pause();
    }
  };

  const replay = () => {
    const v = ref.current;
    if (!v) return;
    v.currentTime = 0;
    v.play();
  };

  const fullscreen = () => ref.current?.requestFullscreen?.();

  return (
    <div className={cn("group relative overflow-hidden rounded-2xl bg-foreground/90", className)}>
      <video
        ref={ref}
        src={src}
        poster={poster ?? undefined}
        className="h-full w-full object-cover"
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onWaiting={() => setLoading(true)}
        onPlaying={() => setLoading(false)}
        onEnded={() => setPlaying(false)}
      />

      {loading && (
        <div className="absolute inset-0 grid place-items-center bg-foreground/30">
          <Loader2 className="h-8 w-8 animate-spin text-background" />
        </div>
      )}

      {!started && (
        <button
          onClick={toggle}
          aria-label="Lire la vidéo"
          className="absolute inset-0 grid place-items-center bg-foreground/30 transition hover:bg-foreground/40"
        >
          <span className="grid h-14 w-14 place-items-center rounded-full bg-background/90 text-foreground shadow-card">
            <Play className="h-6 w-6 translate-x-0.5" />
          </span>
        </button>
      )}

      {started && (
        <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-foreground/70 to-transparent p-3 opacity-0 transition group-hover:opacity-100">
          <button onClick={toggle} className="text-background" aria-label={playing ? "Pause" : "Lire"}>
            {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
          </button>
          <button onClick={replay} className="text-background" aria-label="Recommencer">
            <RotateCcw className="h-4 w-4" />
          </button>
          <div className="flex-1" />
          <button onClick={fullscreen} className="text-background" aria-label="Plein écran">
            <Maximize className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
