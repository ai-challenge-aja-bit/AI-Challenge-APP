import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Send, Sparkles, X, Volume2, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { speak, useSpeechToText } from "@/hooks/use-voice";

interface Msg {
  role: "user" | "assistant";
  text: string;
}

const suggestions = [
  "J'ai vendu 5 bouteilles d'huile",
  "Ajoute 50 sacs de riz",
  "Mes clients VIP",
  "Combien de riz me reste-t-il ?",
  "Que dois-je réapprovisionner ?",
];


export function AICopilot() {
  const { t, lang } = useI18n();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [interim, setInterim] = useState("");
  const [sending, setSending] = useState(false);
  const [voiceOut, setVoiceOut] = useState(true);
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", text: t("ai.greeting") },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  const send = useCallback(
    async (text: string) => {
      const value = text.trim();
      if (!value || sending) return;
      setMessages((m) => [...m, { role: "user", text: value }]);
      setInput("");
      setSending(true);
      try {
        const history = messages.slice(-10).map((m) => ({ role: m.role, content: m.text }));
        const { data, error } = await supabase.functions.invoke("ai-copilot", {
          body: { message: value, history, lang },
        });
        if (error) throw error;
        if (data?.error) throw new Error(data.error);
        const reply: string = data.reply ?? "C'est fait.";
        setMessages((m) => [...m, { role: "assistant", text: reply }]);
        if (voiceOut) speak(reply, lang);
        // Actions may have changed data — refresh everything.
        if (data.actions?.length) {
          qc.invalidateQueries();
        }
      } catch (e) {
        const msg = (e as Error).message;
        setMessages((m) => [...m, { role: "assistant", text: `⚠️ ${msg}` }]);
      } finally {
        setSending(false);
        setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
      }
    },
    [messages, sending, voiceOut, qc, lang],
  );

  const { listening, supported, start } = useSpeechToText(
    (transcript) => {
      setInterim("");
      setInput(transcript);
      send(transcript);
    },
    lang,
    { onInterim: setInterim },
  );


  useEffect(() => {
    if (open) setTimeout(() => endRef.current?.scrollIntoView(), 50);
  }, [open, messages]);

  return (
    <>
      <button
        aria-label={t("ai.copilot")}
        onClick={() => setOpen(true)}
        className="animate-mic-pulse fixed bottom-24 right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-gradient-brand text-primary-foreground shadow-glow transition active:scale-95"
      >
        <Sparkles className="h-6 w-6" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <div className="absolute inset-0 bg-foreground/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="relative flex h-[80dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border bg-card shadow-card animate-fade-up sm:rounded-3xl">
            <header className="flex items-center justify-between border-b bg-gradient-brand px-4 py-3 text-primary-foreground">
              <div className="flex items-center gap-2">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-white/20">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-display text-sm font-bold leading-tight">{t("ai.copilot")}</p>
                  <p className="text-xs text-primary-foreground/80">FÈRÈ_SÔ Intelligence</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setVoiceOut((v) => !v)}
                  className={cn("rounded-full p-1.5 hover:bg-white/20", !voiceOut && "opacity-40")}
                  aria-label="Réponse vocale"
                >
                  <Volume2 className="h-5 w-5" />
                </button>
                <button onClick={() => setOpen(false)} className="rounded-full p-1.5 hover:bg-white/20">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m, i) => (
                <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[80%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm",
                      m.role === "user"
                        ? "rounded-br-md bg-primary text-primary-foreground"
                        : "rounded-bl-md bg-muted text-foreground",
                    )}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-2 rounded-2xl rounded-bl-md bg-muted px-3.5 py-2.5 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> Réflexion…
                  </div>
                </div>
              )}
              <div ref={endRef} />
            </div>

            <div className="flex flex-wrap gap-2 px-4 pb-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rounded-full border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground transition hover:bg-accent"
                >
                  {s}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex items-center gap-2 border-t p-3"
            >
              <button
                type="button"
                onClick={start}
                disabled={!supported}
                className={cn(
                  "grid h-10 w-10 shrink-0 place-items-center rounded-full transition disabled:opacity-40",
                  listening ? "animate-mic-pulse bg-gradient-brand text-primary-foreground" : "bg-secondary text-primary",
                )}
                aria-label="Commande vocale"
              >
                <Mic className="h-5 w-5" />
              </button>
              <Input
                value={listening ? (interim || "🎙️ À l'écoute…") : input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t("ai.placeholder")}
                className="rounded-full"
                disabled={listening || sending}
              />
              <Button type="submit" size="icon" disabled={sending} className="shrink-0 rounded-full">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
