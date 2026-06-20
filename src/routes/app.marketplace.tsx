import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, Mic, Play, ShoppingCart, Flame, Sparkles, Star, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fmtFCFA, type ProductRow } from "@/lib/db";
import { useProducts, useServices, useCreateOrder } from "@/hooks/use-data";
import { VideoPlayer } from "@/components/VideoPlayer";
import { supabase } from "@/integrations/supabase/client";
import { useSpeechToText, speak } from "@/hooks/use-voice";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/marketplace")({
  head: () => ({ meta: [{ title: "Marché — FÈRÈ_SÔ" }] }),
  component: Marketplace,
});

interface CartLine {
  product: ProductRow;
  qty: number;
}

function Marketplace() {
  const { data: products = [], isLoading } = useProducts();
  const { data: services = [] } = useServices();
  const createOrder = useCreateOrder();
  const qc = useQueryClient();

  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [video, setVideo] = useState<ProductRow | null>(null);
  const [voiceBusy, setVoiceBusy] = useState(false);

  const featured = products.filter((p) => p.video_url);
  const promos = products.filter((p) => p.promo);
  const best = products.filter((p) => p.best_seller);
  const fresh = products.filter((p) => p.new_arrival);
  const filtered = query ? products.filter((p) => p.name.toLowerCase().includes(query.toLowerCase())) : null;
  const cartCount = cart.reduce((a, l) => a + l.qty, 0);
  const cartTotal = cart.reduce((a, l) => a + l.qty * l.product.selling_price, 0);

  const addToCart = (p: ProductRow) => {
    if (p.quantity <= 0) {
      toast.error("Rupture de stock", { description: p.name });
      return;
    }
    setCart((c) => {
      const found = c.find((l) => l.product.id === p.id);
      if (found) return c.map((l) => (l.product.id === p.id ? { ...l, qty: l.qty + 1 } : l));
      return [...c, { product: p, qty: 1 }];
    });
    toast.success("Ajouté au panier", { description: p.name });
  };

  const checkout = async () => {
    if (!cart.length) return;
    await createOrder.mutateAsync({
      channel: "marketplace",
      items: cart.map((l) => ({
        product_id: l.product.id,
        name: l.product.name,
        quantity: l.qty,
        unit_price: l.product.selling_price,
      })),
    });
    setCart([]);
    setCartOpen(false);
  };

  // Voice ordering routed through the AI Copilot (finds product, checks stock, creates order).
  const handleVoiceOrder = async (transcript: string) => {
    setVoiceBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-copilot", {
        body: { message: transcript },
      });
      if (error) throw error;
      const reply = data?.reply ?? "Commande traitée.";
      toast.success("Commande vocale 🎙️", { description: reply });
      speak(reply);
      qc.invalidateQueries();
    } catch (e) {
      toast.error("Échec", { description: (e as Error).message });
    } finally {
      setVoiceBusy(false);
    }
  };

  const { listening, supported, start } = useSpeechToText(handleVoiceOrder);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Le Marché</h1>
          <p className="text-xs text-muted-foreground">Votre boutique en ligne</p>
        </div>
        <button onClick={() => setCartOpen(true)} className="relative grid h-10 w-10 place-items-center rounded-full bg-gradient-brand text-primary-foreground shadow-soft">
          <ShoppingCart className="h-5 w-5" />
          {cartCount > 0 && (
            <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-gold text-[10px] font-bold text-gold-foreground">{cartCount}</span>
          )}
        </button>
      </div>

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
          onClick={() => (supported ? start() : toast.error("Reconnaissance vocale non supportée sur ce navigateur"))}
          disabled={voiceBusy}
          className={cn(
            "grid h-10 w-10 shrink-0 place-items-center rounded-full transition",
            listening ? "animate-mic-pulse bg-gradient-brand text-primary-foreground" : "bg-gradient-gold text-gold-foreground shadow-gold",
          )}
          aria-label="Commande vocale"
        >
          {voiceBusy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Mic className="h-5 w-5" />}
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}</div>
      ) : products.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Aucun produit en vente pour le moment.</p>
      ) : filtered ? (
        <Row title="Résultats" products={filtered} onAdd={addToCart} grid />
      ) : (
        <>
          {featured.length > 0 && (
            <section className="space-y-2">
              <Title icon={Sparkles} title="Vidéos promo IA" tone="gold" />
              <div className="flex gap-3 overflow-x-auto pb-1">
                {featured.map((p) => (
                  <button key={p.id} onClick={() => setVideo(p)} className="relative w-40 shrink-0 overflow-hidden rounded-2xl shadow-card">
                    <img src={p.thumbnail_url ?? p.image_url ?? ""} alt={p.name} className="h-52 w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 to-transparent" />
                    <span className="absolute inset-0 grid place-items-center">
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-white/90 text-primary"><Play className="h-5 w-5 fill-primary" /></span>
                    </span>
                    <div className="absolute bottom-0 p-2.5 text-left text-background">
                      <p className="line-clamp-1 text-xs font-bold">{p.name}</p>
                      <p className="text-[11px] opacity-90">{fmtFCFA(p.selling_price)}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {promos.length > 0 && <Row title="Promotions" icon={Flame} tone="destructive" products={promos} onAdd={addToCart} />}
          {best.length > 0 && <Row title="Meilleures ventes" icon={Star} tone="gold" products={best} onAdd={addToCart} />}
          {fresh.length > 0 && <Row title="Nouveautés" icon={Sparkles} products={fresh} onAdd={addToCart} />}
          <Row title="Tous les produits" products={products} onAdd={addToCart} grid />

          {services.length > 0 && (
            <section className="space-y-2">
              <Title title="Services" />
              <div className="space-y-2">
                {services.map((s) => (
                  <Card key={s.id} className="flex items-center gap-3 rounded-2xl border-none p-3 shadow-soft">
                    <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-brand font-display font-bold text-primary-foreground">{s.name[0]}</div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.description} {s.duration && `· ${s.duration}`}</p>
                    </div>
                    <p className="font-display text-sm font-extrabold text-primary">{fmtFCFA(s.price)}</p>
                  </Card>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Video dialog */}
      <Dialog open={!!video} onOpenChange={(o) => !o && setVideo(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle className="font-display">{video?.name}</DialogTitle></DialogHeader>
          {video?.video_url && <VideoPlayer src={video.video_url} poster={video.thumbnail_url} className="aspect-video" />}
          <Button className="w-full rounded-full" onClick={() => { if (video) addToCart(video); }}>
            <ShoppingCart className="h-4 w-4" /> Ajouter au panier · {video && fmtFCFA(video.selling_price)}
          </Button>
        </DialogContent>
      </Dialog>

      {/* Cart dialog */}
      <Dialog open={cartOpen} onOpenChange={setCartOpen}>
        <DialogContent className="rounded-3xl">
          <DialogHeader><DialogTitle className="font-display">Mon panier</DialogTitle></DialogHeader>
          {cart.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Votre panier est vide.</p>
          ) : (
            <div className="space-y-2">
              {cart.map((l) => (
                <div key={l.product.id} className="flex items-center gap-3 rounded-xl bg-secondary p-2">
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{l.product.name}</p>
                    <p className="text-xs text-muted-foreground">{l.qty} × {fmtFCFA(l.product.selling_price)}</p>
                  </div>
                  <p className="font-display text-sm font-bold">{fmtFCFA(l.qty * l.product.selling_price)}</p>
                  <button onClick={() => setCart((c) => c.filter((x) => x.product.id !== l.product.id))} className="text-destructive"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
              <div className="flex items-center justify-between pt-2 font-display font-extrabold">
                <span>Total</span><span className="text-primary">{fmtFCFA(cartTotal)}</span>
              </div>
              <Button onClick={checkout} disabled={createOrder.isPending} className="w-full rounded-full">
                {createOrder.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Valider la commande
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Title({ icon: Icon, title, tone }: { icon?: typeof Flame; title: string; tone?: string }) {
  return (
    <h2 className="flex items-center gap-2 font-display text-base font-bold">
      {Icon && <Icon className={cn("h-4 w-4", tone === "destructive" ? "text-destructive" : tone === "gold" ? "text-gold" : "text-primary")} />}
      {title}
    </h2>
  );
}

function Row({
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
  products: ProductRow[];
  onAdd: (p: ProductRow) => void;
  grid?: boolean;
}) {
  return (
    <section className="space-y-2">
      <Title icon={icon} title={title} tone={tone} />
      <div className={cn(grid ? "grid grid-cols-2 gap-3" : "flex gap-3 overflow-x-auto pb-1")}>
        {list.map((p) => (
          <Card key={p.id} className={cn("overflow-hidden rounded-2xl border-none p-0 shadow-card", !grid && "w-36 shrink-0")}>
            <div className="relative">
              {p.image_url ? (
                <img src={p.image_url} alt={p.name} className="h-24 w-full object-cover" />
              ) : (
                <div className="h-24 w-full bg-secondary" />
              )}
              {p.promo && <Badge className="absolute left-2 top-2 rounded-full border-none bg-destructive text-[10px] text-destructive-foreground">-{p.promo}%</Badge>}
            </div>
            <div className="p-2.5">
              <p className="line-clamp-1 text-xs font-bold">{p.name}</p>
              <p className="font-display text-sm font-extrabold text-primary">{fmtFCFA(p.selling_price)}</p>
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
