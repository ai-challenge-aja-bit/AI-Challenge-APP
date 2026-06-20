import { useEffect, useState } from "react";
import { Cloud, CloudOff, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

// Offline-first sync indicator. Reflects real navigator.onLine and simulates a sync.
export function SyncStatus() {
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    setOnline(navigator.onLine);
    const goOnline = () => {
      setOnline(true);
      setSyncing(true);
      setTimeout(() => setSyncing(false), 1800);
    };
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  return (
    <span
      className={cn(
        "flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold",
        !online
          ? "bg-muted text-muted-foreground"
          : syncing
            ? "bg-gold/20 text-gold-foreground"
            : "bg-primary/10 text-primary",
      )}
    >
      {!online ? (
        <>
          <CloudOff className="h-3.5 w-3.5" /> Hors ligne
        </>
      ) : syncing ? (
        <>
          <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Sync…
        </>
      ) : (
        <>
          <Cloud className="h-3.5 w-3.5" /> Synchronisé
        </>
      )}
    </span>
  );
}
