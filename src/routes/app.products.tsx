import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Search, Video, Pencil, Trash2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { products as seed, fmt, stockStatus, type Product } from "@/lib/data";

export const Route = createFileRoute("/app/products")({
  head: () => ({ meta: [{ title: "Produits — FÈRÈ_SÔ" }] }),
  component: ProductsPage,
});

const statusStyles = {
  low: { label: "Stock faible", cls: "bg-destructive/15 text-destructive" },
  over: { label: "Surstock", cls: "bg-gold/20 text-gold-foreground" },
  ok: { label: "En stock", cls: "bg-primary/15 text-primary" },
};

function ProductsPage() {
  const [items, setItems] = useState<Product[]>(seed);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("Tous");
  const [open, setOpen] = useState(false);

  const categories = ["Tous", ...Array.from(new Set(seed.map((p) => p.category)))];

  const filtered = useMemo(
    () =>
      items.filter(
        (p) =>
          (cat === "Tous" || p.category === cat) &&
          (p.name.toLowerCase().includes(query.toLowerCase()) || p.sku.toLowerCase().includes(query.toLowerCase())),
      ),
    [items, query, cat],
  );

  const remove = (id: string) => {
    setItems((p) => p.filter((x) => x.id !== id));
    toast.success("Produit supprimé");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold">Produits</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-full">
              <Plus className="h-4 w-4" /> Ajouter
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[85dvh] overflow-y-auto rounded-3xl">
            <DialogHeader>
              <DialogTitle className="font-display">Nouveau produit</DialogTitle>
            </DialogHeader>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                setOpen(false);
                toast.success("Produit ajouté", { description: "L'IA génère une vidéo promo automatiquement…" });
              }}
            >
              <Field label="Nom du produit" placeholder="Riz parfumé 25kg" />
              <div>
                <Label className="text-xs">Description</Label>
                <Textarea placeholder="Décrivez votre produit" className="mt-1 rounded-xl" rows={2} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Catégorie" placeholder="Céréales" />
                <Field label="SKU" placeholder="RIZ-25" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Prix de vente" placeholder="18500" type="number" />
                <Field label="Prix de revient" placeholder="14000" type="number" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Quantité" placeholder="30" type="number" />
                <Field label="Code-barres" placeholder="6001240010012" />
              </div>
              <div className="flex items-center gap-2 rounded-xl bg-secondary p-3 text-xs text-secondary-foreground">
                <Sparkles className="h-4 w-4 text-gold" />
                Une vidéo promo IA (15-30s) sera générée automatiquement.
              </div>
              <DialogFooter>
                <Button type="submit" className="w-full rounded-full">
                  Enregistrer le produit
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un produit…"
          className="rounded-full pl-9"
        />
      </div>

      {/* Filters */}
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

      {/* Grid */}
      <div className="grid grid-cols-2 gap-3">
        {filtered.map((p) => {
          const status = statusStyles[stockStatus(p)];
          return (
            <Card key={p.id} className="overflow-hidden rounded-2xl border-none p-0 shadow-card">
              <div className="relative">
                <img src={p.image} alt={p.name} className="h-28 w-full object-cover" />
                {p.hasVideo && (
                  <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-foreground/70 px-2 py-0.5 text-[10px] font-semibold text-background">
                    <Video className="h-3 w-3" /> IA
                  </span>
                )}
                <Badge className={cn("absolute right-2 top-2 rounded-full border-none text-[10px]", status.cls)}>
                  {status.label}
                </Badge>
              </div>
              <div className="p-3">
                <p className="line-clamp-1 text-sm font-bold">{p.name}</p>
                <p className="text-xs text-muted-foreground">{p.category}</p>
                <p className="mt-1 font-display text-sm font-extrabold text-primary">{fmt(p.sellingPrice)}</p>
                <p className="text-[11px] text-muted-foreground">{p.quantity} en stock</p>
                <div className="mt-2 flex gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="h-7 flex-1 rounded-lg text-xs"
                    onClick={() => toast("Édition du produit", { description: p.name })}
                  >
                    <Pencil className="h-3 w-3" /> Modifier
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 rounded-lg text-destructive hover:bg-destructive/10"
                    onClick={() => remove(p.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
      {filtered.length === 0 && (
        <p className="py-10 text-center text-sm text-muted-foreground">Aucun produit trouvé.</p>
      )}
    </div>
  );
}

function Field({ label, ...props }: { label: string } & React.ComponentProps<typeof Input>) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <Input {...props} className="mt-1 rounded-xl" />
    </div>
  );
}
