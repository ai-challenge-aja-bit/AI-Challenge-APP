import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Search, Video, Pencil, Trash2, Loader2, Film } from "lucide-react";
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
import { fmtFCFA, type ProductRow } from "@/lib/db";
import { useProducts, useDeleteProduct } from "@/hooks/use-data";
import { ProductForm } from "@/components/ProductForm";
import { VideoPlayer } from "@/components/VideoPlayer";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/app/products")({
  head: () => ({ meta: [{ title: "Produits — FÈRÈ_SÔ" }] }),
  component: ProductsPage,
});

function stockStatus(p: ProductRow) {
  if (p.quantity <= p.low_stock_threshold) return "low" as const;
  if (p.quantity > p.low_stock_threshold * 8) return "over" as const;
  return "ok" as const;
}
const statusStyles = {
  low: { label: "Stock faible", cls: "bg-destructive/15 text-destructive" },
  over: { label: "Surstock", cls: "bg-gold/20 text-gold-foreground" },
  ok: { label: "En stock", cls: "bg-primary/15 text-primary" },
};

function ProductsPage() {
  const { data: items = [], isLoading } = useProducts();
  const del = useDeleteProduct();
  const qc = useQueryClient();

  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("Tous");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [toDelete, setToDelete] = useState<ProductRow | null>(null);
  const [videoOf, setVideoOf] = useState<ProductRow | null>(null);
  const [generating, setGenerating] = useState<string | null>(null);

  const categories = ["Tous", ...Array.from(new Set(items.map((p) => p.category).filter(Boolean) as string[]))];

  const filtered = useMemo(
    () =>
      items.filter(
        (p) =>
          (cat === "Tous" || p.category === cat) &&
          (p.name.toLowerCase().includes(query.toLowerCase()) ||
            (p.sku ?? "").toLowerCase().includes(query.toLowerCase())),
      ),
    [items, query, cat],
  );

  const generateVideo = async (p: ProductRow) => {
    setGenerating(p.id);
    try {
      const { data, error } = await supabase.functions.invoke("generate-video", {
        body: { product_id: p.id, name: p.name, description: p.description, category: p.category },
      });
      if (error) throw error;
      toast.success("Vidéo promo générée", { description: "Disponible sur le produit et le marché." });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["videos"] });
      if (data?.video_url) setVideoOf({ ...p, video_url: data.video_url, thumbnail_url: data.thumbnail_url });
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
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={cn(
              "whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition",
              cat === c ? "border-transparent bg-gradient-brand text-primary-foreground" : "bg-card text-muted-foreground",
            )}
          >
            {c}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((p) => {
            const status = statusStyles[stockStatus(p)];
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
                  {p.video_url && (
                    <button
                      onClick={() => setVideoOf(p)}
                      className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-foreground/70 px-2 py-0.5 text-[10px] font-semibold text-background"
                    >
                      <Video className="h-3 w-3" /> Vidéo IA
                    </button>
                  )}
                  <Badge className={cn("absolute right-2 top-2 rounded-full border-none text-[10px]", status.cls)}>
                    {status.label}
                  </Badge>
                </div>
                <div className="p-3">
                  <p className="line-clamp-1 text-sm font-bold">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.category}</p>
                  <p className="mt-1 font-display text-sm font-extrabold text-primary">{fmtFCFA(p.selling_price)}</p>
                  <p className="text-[11px] text-muted-foreground">{p.quantity} en stock</p>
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

      {/* Video dialog */}
      <Dialog open={!!videoOf} onOpenChange={(o) => !o && setVideoOf(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle className="font-display">{videoOf?.name}</DialogTitle>
          </DialogHeader>
          {videoOf?.video_url && (
            <VideoPlayer src={videoOf.video_url} poster={videoOf.thumbnail_url} className="aspect-video" />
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
