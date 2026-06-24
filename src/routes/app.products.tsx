import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Search, Video, Pencil, Trash2, Loader2, Film, Sparkles, TrendingUp, TrendingDown } from "lucide-react";
import { toast } from "sonner";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { fmtFCFA, type ProductRow, type GeneratedVideoRow } from "@/lib/db";
import { useProducts, useDeleteProduct, useSalesHistory, useVideos } from "@/hooks/use-data";
import { ProductForm } from "@/components/ProductForm";
import { PromoVideo } from "@/components/PromoVideo";
import { analyzeProducts, PRODUCT_CLASS_META, type ProductClass, type ProductInsight, type SaleLite } from "@/lib/analytics";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/app/products")({
  head: () => ({ meta: [{ title: "Produits — FÈRÈ_SÔ" }] }),
  component: ProductsPage,
});

const CLASS_FILTERS: { key: ProductClass | "all"; label: string }[] = [
  { key: "all", label: "Tous" },
  { key: "best_seller", label: "🏆 Top" },
  { key: "new_arrival", label: "✨ Nouveauté" },
  { key: "trending", label: "📈 Tendance" },
  { key: "slow_moving", label: "⚠️ Lent" },
  { key: "dead_stock", label: "❌ Dormant" },
];

function ProductsPage() {
  const { data: items = [], isLoading } = useProducts();
  const { data: sales = [] } = useSalesHistory(180);
  const { data: videos = [] } = useVideos();
  const del = useDeleteProduct();
  const qc = useQueryClient();
  const { lang } = useI18n();

  const [query, setQuery] = useState("");
  const [classFilter, setClassFilter] = useState<ProductClass | "all">("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [toDelete, setToDelete] = useState<ProductRow | null>(null);
  const [videoOf, setVideoOf] = useState<{ product: ProductRow; video: GeneratedVideoRow } | null>(null);
  const [generating, setGenerating] = useState<string | null>(null);

  // Latest generated video per product (one product → many videos, newest wins).
  const videoMap = useMemo(() => {
    const m = new Map<string, GeneratedVideoRow>();
    for (const v of videos) {
      if (!v.product_id) continue;
      const prev = m.get(v.product_id);
      if (!prev || new Date(v.created_at) > new Date(prev.created_at)) m.set(v.product_id, v);
    }
    return m;
  }, [videos]);


  const insights = useMemo(() => analyzeProducts(items, sales as SaleLite[]), [items, sales]);
  const insightMap = useMemo(() => {
    const m = new Map<string, ProductInsight>();
    for (const i of insights) m.set(i.product.id, i);
    return m;
  }, [insights]);

  // Top recommendations across the whole catalog.
  const recs = useMemo(() => {
    const out: { id: string; name: string; text: string }[] = [];
    for (const i of insights) for (const r of i.recommendations) out.push({ id: i.product.id, name: i.product.name, text: r });
    const priority = (t: string) => (t.includes("rupture") || t.includes("épuisé") || t.includes("réapprovision") ? 0 : t.includes("n°1") || t.includes("hausse") ? 1 : 2);
    return out.sort((a, b) => priority(a.text) - priority(b.text)).slice(0, 5);
  }, [insights]);

  const filtered = useMemo(
    () =>
      insights.filter(
        (i) =>
          (classFilter === "all" || i.classification === classFilter) &&
          (i.product.name.toLowerCase().includes(query.toLowerCase()) ||
            (i.product.sku ?? "").toLowerCase().includes(query.toLowerCase())),
      ),
    [insights, query, classFilter],
  );

  const generateVideo = async (p: ProductRow) => {
    setGenerating(p.id);
    try {
      const { data, error } = await supabase.functions.invoke("generate-video", {
        body: {
          product_id: p.id,
          name: p.name,
          description: p.description,
          category: p.category,
          price: p.selling_price,
          image_url: p.image_url,
        },
      });
      if (error) throw error;
      toast.success("Campagne vidéo générée", { description: "Scènes, script et voix-off uniques créés." });
      qc.invalidateQueries({ queryKey: ["products"] });
      const fresh = await qc.fetchQuery({ queryKey: ["videos", "all"], queryFn: () => import("@/lib/db").then((m) => m.videosApi.list()) });
      const latest = (fresh as GeneratedVideoRow[]).find((v) => v.product_id === p.id) ?? null;
      if (latest) setVideoOf({ product: p, video: latest });
      else if (data?.video) setVideoOf({ product: p, video: data.video as GeneratedVideoRow });
    } catch (e) {
      toast.error("Échec de génération", { description: (e as Error).message });
    } finally {
      setGenerating(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold">Produits</h1>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-full">
              <Plus className="h-4 w-4" /> Ajouter
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[85dvh] overflow-y-auto rounded-3xl">
            <DialogHeader>
              <DialogTitle className="font-display">Nouveau produit</DialogTitle>
            </DialogHeader>
            <ProductForm onDone={() => setCreateOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {/* AI recommendation panel */}
      {recs.length > 0 && (
        <Card className="rounded-2xl border-none bg-gradient-to-br from-card to-secondary/40 p-4 shadow-card">
          <div className="mb-2 flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-brand text-primary-foreground"><Sparkles className="h-4 w-4" /></div>
            <p className="font-display text-base font-bold">Recommandations IA</p>
          </div>
          <ul className="space-y-1.5">
            {recs.map((r, i) => (
              <li key={i} className="text-sm"><span className="font-semibold">{r.name} :</span> <span className="text-muted-foreground">{r.text}</span></li>
            ))}
          </ul>
        </Card>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un produit…"
          className="rounded-full pl-9"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {CLASS_FILTERS.map((c) => (
          <button
            key={c.key}
            onClick={() => setClassFilter(c.key)}
            className={cn(
              "whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition",
              classFilter === c.key ? "border-transparent bg-gradient-brand text-primary-foreground" : "bg-card text-muted-foreground",
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((i) => {
            const p = i.product;
            const meta = PRODUCT_CLASS_META[i.classification];
            return (
              <Card key={p.id} className="overflow-hidden rounded-2xl border-none p-0 shadow-card">
                <div className="relative">
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.name} className="h-28 w-full object-cover" />
                  ) : (
                    <div className="grid h-28 w-full place-items-center bg-secondary text-muted-foreground">
                      <Film className="h-6 w-6" />
                    </div>
                  )}
                  {videoMap.has(p.id) && (
                    <button
                      onClick={() => setVideoOf({ product: p, video: videoMap.get(p.id)! })}
                      className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-foreground/70 px-2 py-0.5 text-[10px] font-semibold text-background"
                    >
                      <Video className="h-3 w-3" /> Vidéo IA
                    </button>
                  )}
                  <Badge className={cn("absolute right-2 top-2 rounded-full border-none text-[10px]", meta.cls)}>
                    {meta.emoji} {meta.label}
                  </Badge>
                </div>
                <div className="p-3">
                  <p className="line-clamp-1 text-sm font-bold">{p.name}</p>
                  <p className="mt-0.5 font-display text-sm font-extrabold text-primary">{fmtFCFA(p.selling_price)}</p>

                  {/* AI metrics */}
                  <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 rounded-lg bg-secondary/50 p-2 text-[10px] text-muted-foreground">
                    <span>Vendus: <b className="text-foreground">{i.unitsSold}</b></span>
                    <span>Stock: <b className="text-foreground">{p.quantity}</b></span>
                    <span>CA: <b className="text-foreground">{fmtFCFA(i.revenue)}</b></span>
                    <span>Moy/mois: <b className="text-foreground">{Math.round(i.avgMonthly)}</b></span>
                    <span className="col-span-2 flex items-center gap-1">
                      Tendance:{" "}
                      {i.trendPct == null ? (
                        <b className="text-foreground">—</b>
                      ) : i.trendPct >= 0 ? (
                        <b className="flex items-center gap-0.5 text-primary"><TrendingUp className="h-3 w-3" />+{Math.round(i.trendPct * 100)}%</b>
                      ) : (
                        <b className="flex items-center gap-0.5 text-destructive"><TrendingDown className="h-3 w-3" />{Math.round(i.trendPct * 100)}%</b>
                      )}
                    </span>
                  </div>

                  {i.recommendations[0] && (
                    <p className="mt-2 flex items-start gap-1 text-[10px] text-primary">
                      <Sparkles className="mt-0.5 h-3 w-3 shrink-0" /> {i.recommendations[0]}
                    </p>
                  )}

                  <div className="mt-2 flex gap-1.5">
                    <Button variant="secondary" size="sm" className="h-7 flex-1 rounded-lg text-xs" onClick={() => setEditing(p)}>
                      <Pencil className="h-3 w-3" /> Modifier
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-lg text-gold-foreground hover:bg-gold/15"
                      onClick={() => generateVideo(p)}
                      disabled={generating === p.id}
                      aria-label="Générer vidéo IA"
                    >
                      {generating === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Video className="h-3.5 w-3.5" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-lg text-destructive hover:bg-destructive/10"
                      onClick={() => setToDelete(p)}
                      aria-label="Supprimer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {!isLoading && filtered.length === 0 && (
        <div className="py-10 text-center text-sm text-muted-foreground">
          {items.length === 0 ? "Aucun produit. Ajoutez votre premier produit pour commencer." : "Aucun produit trouvé."}
        </div>
      )}

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle className="font-display">Modifier le produit</DialogTitle>
          </DialogHeader>
          {editing && <ProductForm product={editing} onDone={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>

      {/* Video dialog — plays this product's own unique campaign */}
      <Dialog open={!!videoOf} onOpenChange={(o) => !o && setVideoOf(null)}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle className="font-display">{videoOf?.product.name}</DialogTitle>
          </DialogHeader>
          {videoOf && (
            <div className="space-y-3">
              <PromoVideo video={videoOf.video} lang={lang} className="aspect-[4/5] w-full" />
              {videoOf.video.strategy && (
                <div className="rounded-2xl bg-secondary p-3 text-xs">
                  <p className="mb-1 font-semibold text-foreground">🎯 Stratégie</p>
                  <p className="text-muted-foreground">{videoOf.video.strategy}</p>
                </div>
              )}
              {videoOf.video.script && (
                <div className="rounded-2xl bg-secondary p-3 text-xs">
                  <p className="mb-1 font-semibold text-foreground">🎬 Script</p>
                  <p className="whitespace-pre-line text-muted-foreground">{videoOf.video.script}</p>
                </div>
              )}
              {videoOf.video.voiceover_text && (
                <div className="rounded-2xl bg-secondary p-3 text-xs">
                  <p className="mb-1 font-semibold text-foreground">🎙️ Voix-off</p>
                  <p className="text-muted-foreground">{videoOf.video.voiceover_text}</p>
                </div>
              )}
              {!!videoOf.video.promo_messages?.length && (
                <div className="rounded-2xl bg-secondary p-3 text-xs">
                  <p className="mb-2 font-semibold text-foreground">📣 Messages promo</p>
                  <div className="space-y-2">
                    {videoOf.video.promo_messages.map((m, i) => (
                      <div key={i} className="rounded-xl bg-card p-2">
                        <span className="text-[10px] font-bold uppercase text-primary">{m.channel}</span>
                        <p className="text-muted-foreground">{m.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>


      {/* Delete confirm */}
      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce produit ?</AlertDialogTitle>
            <AlertDialogDescription>
              « {toDelete?.name} » sera définitivement supprimé. Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (toDelete) del.mutate(toDelete.id);
                setToDelete(null);
              }}
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
