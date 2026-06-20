import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Facebook, MessageCircle, Smartphone, FileText, Sparkles, Copy, Wand2, Video } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { products, fmt } from "@/lib/data";

export const Route = createFileRoute("/app/marketing")({
  head: () => ({ meta: [{ title: "Marketing IA — FÈRÈ_SÔ" }] }),
  component: MarketingPage,
});

const channels = [
  { id: "facebook", label: "Post Facebook", icon: Facebook },
  { id: "whatsapp", label: "Campagne WhatsApp", icon: MessageCircle },
  { id: "sms", label: "Campagne SMS", icon: Smartphone },
  { id: "desc", label: "Description produit", icon: FileText },
] as const;

const templates: Record<string, (name: string, price: string) => string> = {
  facebook: (n, p) =>
    `🔥 PROMO du jour chez Boutique Soumaré ! 🔥\n\n${n} disponible à seulement ${p} ! Qualité garantie, quantités limitées. 📍 Bamako\n\n👉 Commandez maintenant par message ou appel.\n#FèrèSô #Bamako #BonPlan`,
  whatsapp: (n, p) =>
    `Bonjour 👋 Chez Boutique Soumaré, ${n} est en stock à ${p}. Souhaitez-vous réserver ? Répondez OUI et nous préparons votre commande. 🚚 Livraison disponible.`,
  sms: (n, p) => `FERE_SO: ${n} dispo a ${p}. Commandez par SMS ou appel. Stock limite!`,
  desc: (n, p) =>
    `${n} — produit de qualité premium au meilleur prix (${p}). Idéal pour la famille et les revendeurs. Disponible immédiatement chez Boutique Soumaré.`,
};

function MarketingPage() {
  const [channel, setChannel] = useState<(typeof channels)[number]["id"]>("facebook");
  const [product, setProduct] = useState(products[0]);
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);

  const generate = () => {
    setLoading(true);
    setOutput("");
    setTimeout(() => {
      setOutput(templates[channel](product.name, fmt(product.sellingPrice)));
      setLoading(false);
    }, 900);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h1 className="font-display text-2xl font-extrabold">Marketing IA</h1>
        <Sparkles className="h-5 w-5 text-gold" />
      </div>
      <p className="text-sm text-muted-foreground">Générez du contenu marketing en un clic.</p>

      {/* Channel */}
      <div className="grid grid-cols-2 gap-2">
        {channels.map((c) => {
          const Icon = c.icon;
          const active = channel === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setChannel(c.id)}
              className={cn(
                "flex items-center gap-2 rounded-2xl border p-3 text-left text-sm font-semibold transition",
                active ? "border-transparent bg-gradient-brand text-primary-foreground shadow-soft" : "bg-card text-foreground",
              )}
            >
              <Icon className="h-4 w-4" /> {c.label}
            </button>
          );
        })}
      </div>

      {/* Product picker */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {products.slice(0, 6).map((p) => (
          <button
            key={p.id}
            onClick={() => setProduct(p)}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-xs font-semibold transition",
              product.id === p.id ? "border-primary bg-secondary" : "bg-card text-muted-foreground",
            )}
          >
            <img src={p.image} alt={p.name} className="h-6 w-6 rounded-full object-cover" />
            {p.name.split(" ").slice(0, 2).join(" ")}
          </button>
        ))}
      </div>

      <Button onClick={generate} disabled={loading} className="w-full rounded-full">
        <Wand2 className="h-4 w-4" /> {loading ? "Génération…" : "Générer le contenu"}
      </Button>

      {output && (
        <Card className="rounded-2xl border-none p-4 shadow-card">
          <p className="whitespace-pre-wrap text-sm">{output}</p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-3 rounded-full"
            onClick={() => {
              navigator.clipboard?.writeText(output);
              toast.success("Copié dans le presse-papier");
            }}
          >
            <Copy className="h-3.5 w-3.5" /> Copier
          </Button>
        </Card>
      )}

      {/* AI Video generation */}
      <Card className="rounded-2xl border-none bg-gradient-to-br from-primary/10 to-gold/10 p-4 shadow-soft">
        <div className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-gold text-gold-foreground">
            <Video className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold">Vidéo promo IA</h3>
            <p className="text-xs text-muted-foreground">Script + voix-off + vidéo 15-30s</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {["TikTok", "Facebook", "Reels", "WhatsApp Status"].map((f) => (
            <span key={f} className="rounded-full bg-card px-2.5 py-1 text-[11px] font-semibold text-foreground">
              {f}
            </span>
          ))}
        </div>
        <Button
          className="mt-3 w-full rounded-full bg-gradient-gold text-gold-foreground hover:opacity-90"
          onClick={() => toast.success("Vidéo en cours de génération…", { description: `${product.name} · format vertical` })}
        >
          <Sparkles className="h-4 w-4" /> Générer une vidéo
        </Button>
      </Card>
    </div>
  );
}
