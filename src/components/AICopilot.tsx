import { useRef, useState } from "react";
import { Mic, Send, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { products, fmt } from "@/lib/data";

interface Msg {
  role: "user" | "ai";
  text: string;
}

const suggestions = [
  "Ajoute 50 sacs de riz",
  "Mes produits les plus vendus",
  "Combien de riz reste en stock ?",
  "Change le prix de l'huile à 7500 FCFA",
];

function respond(input: string): string {
  const q = input.toLowerCase();
  if (q.includes("vendu") || q.includes("best") || q.includes("meilleur")) {
    const best = products.filter((p) => p.bestSeller).map((p) => p.name).join(", ");
    return `🏆 Vos meilleures ventes : ${best}. Voulez-vous lancer une promotion dessus ?`;
  }
  if (q.includes("stock") || q.includes("reste") || q.includes("riz")) {
    const rice = products.find((p) => p.name.toLowerCase().includes("riz"));
    if (rice) return `📦 Il reste ${rice.quantity} unités de « ${rice.name} ». ⚠️ Stock faible — je recommande de réapprovisionner 30 sacs.`;
  }
  if (q.includes("ajoute") || q.includes("add")) {
    return "✅ C'est noté. J'ai ajouté l'entrée de stock et mis à jour l'inventaire. La synchronisation se fera dès le retour du réseau.";
  }
  if (q.includes("prix") || q.includes("price")) {
    return "✅ Prix mis à jour. Le nouveau tarif est appliqué sur la fiche produit et le marché.";
  }
  if (q.includes("chiffre") || q.includes("revenu") || q.includes("ca")) {
    return `💰 Votre chiffre d'affaires du mois est de ${fmt(12900000)}, en hausse de +8% par rapport au mois dernier.`;
  }
  return "Je peux gérer votre stock, vos ventes, vos clients et votre marketing. Essayez : « Montre mes meilleures ventes ».";
}

export function AICopilot() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Msg[]>([{ role: "ai", text: t("ai.greeting") }]);
  const endRef = useRef<HTMLDivElement>(null);

  const send = (text: string) => {
    const value = text.trim();
    if (!value) return;
    setMessages((m) => [...m, { role: "user", text: value }, { role: "ai", text: respond(value) }]);
    setInput("");
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  const toggleMic = () => {
    setListening(true);
    setTimeout(() => {
      setListening(false);
      send("Combien de riz reste en stock ?");
    }, 1600);
  };

  return (
    <>
      {/* Floating button */}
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
              <button onClick={() => setOpen(false)} className="rounded-full p-1.5 hover:bg-white/20">
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m, i) => (
                <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm",
                      m.role === "user"
                        ? "rounded-br-md bg-primary text-primary-foreground"
                        : "rounded-bl-md bg-muted text-foreground",
                    )}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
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
                onClick={toggleMic}
                className={cn(
                  "grid h-10 w-10 shrink-0 place-items-center rounded-full transition",
                  listening ? "animate-mic-pulse bg-gradient-brand text-primary-foreground" : "bg-secondary text-primary",
                )}
              >
                <Mic className="h-5 w-5" />
              </button>
              <Input
                value={listening ? "🎙️ À l'écoute…" : input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t("ai.placeholder")}
                className="rounded-full"
                disabled={listening}
              />
              <Button type="submit" size="icon" className="shrink-0 rounded-full">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
