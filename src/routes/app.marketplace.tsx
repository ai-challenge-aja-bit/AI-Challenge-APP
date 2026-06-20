import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search, Mic, Play, ShoppingCart, Flame, Sparkles, Star } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { products, services, fmt, type Product } from "@/lib/data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/marketplace")({
  head: () => ({ meta: [{ title: "Marché — FÈRÈ_SÔ" }] }),
  component: Marketplace,
});

function Marketplace() {
  const [query, setQuery] = useState("");
  const [listening, setListening] = useState(false);
  const [cart, setCart] = useState(0);

  const featured = products.filter((p) => p.hasVideo);
  const promos = products.filter((p) => p.promo);
  const best = products.filter((p) => p.bestSeller);
  const fresh = products.filter((p) => p.newArrival);

  const filtered = query
    ? products.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
    : null;

  const addToCart = (p: Product) => {
    setCart((c) => c + 1);
    toast.success("Ajouté au panier", { description: p.name });
  };

  const voiceOrder = () => {
    setListening(true);
    setTimeout(() => {
      setListening(false);
      setCart((c) => c + 2);
      toast.success("Commande vocale comprise 🎙️", {
        description: "« Je veux deux bidons d'huile » — ajouté au panier (stock vérifié).",
      });
    }, 1800);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Le Marché</h1>
          <p className="text-xs text-muted-foreground">Boutique Soumaré · Bamako</p>
        </div>
        <button className="relative grid h-10 w-10 place-items-center rounded-full bg-gradient-brand text-primary-foreground shadow-soft">
          <ShoppingCart className="h-5 w-5" />
          {cart > 0 && (
            <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-gold text-[10px] font-bold text-gold-foreground">
              {cart}
            </span>
          )}
        </button>
      </div>

      {/* Search + voice */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={listening ? "🎙️ À l'écoute…" : query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un produit…"
            className="rounded-full pl-9"
            disabled={listening}
          />
        </div>
        <button
          onClick={voiceOrder}
          className={cn(
            "grid h-10 w-10 shrink-0 place-items-center rounded-full transition",
            listening ? "animate-mic-pulse bg-gradient-brand text-primary-foreground" : "bg-gradient-gold text-gold-foreground shadow-gold",
          )}
        >
          <Mic className="h-5 w-5" />
        </button>
      </div>

      {filtered ? (
        <ProductRow title="Résultats" products={filtered} onAdd={addToCart} grid />
      ) : (
        <>
          {/* Promo videos / featured */}
          <section className="space-y-2">
            <SectionTitle icon={Sparkles} title="Vidéos promo IA" tone="gold" />
            <div className="flex gap-3 overflow-x-auto pb-1">
              {featured.map((p) => (
                <div key={p.id} className="relative w-40 shrink-0 overflow-hidden rounded-2xl shadow-card">
                  <img src={p.image} alt={p.name} className="h-52 w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 to-transparent" />
                  <button
                    onClick={() => toast("Lecture de la vidéo promo", { description: `${p.name} · 18s` })}
                    className="absolute inset-0 grid place-items-center"
                  >
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-white/90 text-primary">
                      <Play className="h-5 w-5 fill-primary" />
                    </span>
                  </button>
                  <div className="absolute bottom-0 p-2.5 text-background">
                    <p className="line-clamp-1 text-xs font-bold">{p.name}</p>
                    <p className="text-[11px] opacity-90">{fmt(p.sellingPrice)}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <ProductRow title="Promotions" icon={Flame} tone="destructive" products={promos} onAdd={addToCart} />
          <ProductRow title="Meilleures ventes" icon={Star} tone="gold" products={best} onAdd={addToCart} />
          <ProductRow title="Nouveautés" icon={Sparkles} products={fresh} onAdd={addToCart} />

          {/* Services */}
          <section className="space-y-2">
            <SectionTitle title="Services" />
            <div className="space-y-2">
              {services.map((s) => (
                <Card key={s.id} className="flex items-center gap-3 rounded-2xl border-none p-3 shadow-soft">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-brand text-primary-foreground font-display font-bold">
                    {s.name[0]}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.description} · {s.duration}</p>
                  </div>
                  <p className="font-display text-sm font-extrabold text-primary">{fmt(s.price)}</p>
                </Card>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function SectionTitle({ icon: Icon, title, tone }: { icon?: typeof Flame; title: string; tone?: string }) {
  return (
    <h2 className="flex items-center gap-2 font-display text-base font-bold">
      {Icon && (
        <Icon
          className={cn("h-4 w-4", tone === "destructive" ? "text-destructive" : tone === "gold" ? "text-gold" : "text-primary")}
        />
      )}
      {title}
    </h2>
  );
}

function ProductRow({
  title,
  icon,
  tone,
  products: list,
  onAdd,
  grid,
}: {
  title: string;
  icon?: typeof Flame;
  tone?: string;
  products: Product[];
  onAdd: (p: Product) => void;
  grid?: boolean;
}) {
  return (
    <section className="space-y-2">
      <SectionTitle icon={icon} title={title} tone={tone} />
      <div className={cn(grid ? "grid grid-cols-2 gap-3" : "flex gap-3 overflow-x-auto pb-1")}>
        {list.map((p) => (
          <Card key={p.id} className={cn("overflow-hidden rounded-2xl border-none p-0 shadow-card", !grid && "w-36 shrink-0")}>
            <div className="relative">
              <img src={p.image} alt={p.name} className="h-24 w-full object-cover" />
              {p.promo && (
                <Badge className="absolute left-2 top-2 rounded-full border-none bg-destructive text-destructive-foreground text-[10px]">
                  -{p.promo}%
                </Badge>
              )}
            </div>
            <div className="p-2.5">
              <p className="line-clamp-1 text-xs font-bold">{p.name}</p>
              <p className="font-display text-sm font-extrabold text-primary">{fmt(p.sellingPrice)}</p>
              <Button size="sm" className="mt-1.5 h-7 w-full rounded-lg text-xs" onClick={() => onAdd(p)}>
                <ShoppingCart className="h-3 w-3" /> Ajouter
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
