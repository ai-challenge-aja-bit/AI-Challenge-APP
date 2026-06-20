import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  TriangleAlert,
  Snowflake,
  Layers,
  Package,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fmtFCFA, type ProductRow } from "@/lib/db";
import { useProducts, useInventoryTx, useStockMove } from "@/hooks/use-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/inventory")({
  head: () => ({ meta: [{ title: "Gestion de stock — FÈRÈ_SÔ" }] }),
  component: InventoryPage,
});

function statusOf(p: ProductRow) {
  if (p.quantity <= p.low_stock_threshold) return "low" as const;
  if (p.quantity > p.low_stock_threshold * 8) return "over" as const;
  return "ok" as const;
}

function InventoryPage() {
  const { data: products = [], isLoading } = useProducts();
  const { data: history = [] } = useInventoryTx();
  const move = useStockMove();

  const [dialog, setDialog] = useState<null | "in" | "out">(null);
  const [productId, setProductId] = useState("");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("");

  const low = products.filter((p) => statusOf(p) === "low");
  const over = products.filter((p) => statusOf(p) === "over");
  const dead = products.filter((p) => p.quantity > p.low_stock_threshold * 12);

  const productName = (id: string) => products.find((p) => p.id === id)?.name ?? "Produit";

  const submit = async () => {
    const n = Number(qty);
    if (!productId || !n) return;
    await move.mutateAsync({
      product_id: productId,
      quantity_change: dialog === "in" ? Math.abs(n) : -Math.abs(n),
      type: dialog === "in" ? "restock" : "removal",
      reason: reason || (dialog === "in" ? "Stock entrant" : "Stock sortant"),
    });
    setDialog(null);
    setProductId("");
    setQty("");
    setReason("");
  };

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Gestion de stock</h1>

      <div className="grid grid-cols-2 gap-3">
        <Button className="h-14 rounded-2xl bg-gradient-brand text-base" onClick={() => setDialog("in")}>
          <ArrowDownToLine className="h-5 w-5" /> Stock entrant
        </Button>
        <Button variant="secondary" className="h-14 rounded-2xl text-base" onClick={() => setDialog("out")}>
          <ArrowUpFromLine className="h-5 w-5" /> Stock sortant
        </Button>
      </div>

      <section className="space-y-2">
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <TriangleAlert className="h-4 w-4 text-gold" /> Détection IA
        </h2>
        <div className="grid grid-cols-3 gap-2">
          <AIStat icon={TriangleAlert} label="Faible" value={low.length} tone="destructive" />
          <AIStat icon={Snowflake} label="Dormant" value={dead.length} tone="muted" />
          <AIStat icon={Layers} label="Surstock" value={over.length} tone="gold" />
        </div>
      </section>

      <Tabs defaultValue="overview">
        <TabsList className="w-full rounded-full">
          <TabsTrigger value="overview" className="flex-1 rounded-full text-xs">Vue d'ensemble</TabsTrigger>
          <TabsTrigger value="history" className="flex-1 rounded-full text-xs">Historique</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-3 space-y-2">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)
          ) : products.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Aucun produit en stock.</p>
          ) : (
            products.map((p) => {
              const s = statusOf(p);
              return (
                <Card key={p.id} className="flex items-center gap-3 rounded-2xl border-none p-3 shadow-soft">
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.name} className="h-11 w-11 rounded-xl object-cover" />
                  ) : (
                    <div className="grid h-11 w-11 place-items-center rounded-xl bg-secondary"><Package className="h-5 w-5 text-muted-foreground" /></div>
                  )}
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{p.name}</p>
                    <p className="text-xs text-muted-foreground">Valeur: {fmtFCFA(p.quantity * p.cost_price)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-base font-extrabold">{p.quantity}</p>
                    <Badge
                      className={cn(
                        "rounded-full border-none text-[10px]",
                        s === "low" ? "bg-destructive/15 text-destructive" : s === "over" ? "bg-gold/20 text-gold-foreground" : "bg-primary/15 text-primary",
                      )}
                    >
                      {s === "low" ? "Faible" : s === "over" ? "Surstock" : "OK"}
                    </Badge>
                  </div>
                </Card>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="history" className="mt-3 space-y-2">
          {history.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Aucun mouvement de stock enregistré.</p>
          ) : (
            history.map((h) => {
              const incoming = h.quantity_change >= 0;
              return (
                <Card key={h.id} className="flex items-center gap-3 rounded-2xl border-none p-3 shadow-soft">
                  <div className={cn("grid h-9 w-9 place-items-center rounded-xl", incoming ? "bg-primary/15 text-primary" : "bg-gold/20 text-gold-foreground")}>
                    {incoming ? <ArrowDownToLine className="h-4 w-4" /> : <ArrowUpFromLine className="h-4 w-4" />}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{productName(h.product_id)}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(h.created_at).toLocaleString("fr-FR")} · {h.reason ?? h.type}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={cn("font-display text-sm font-extrabold", incoming ? "text-primary" : "text-gold-foreground")}>
                      {incoming ? "+" : "−"}{Math.abs(h.quantity_change)}
                    </p>
                    {h.balance_after != null && <p className="text-[10px] text-muted-foreground">→ {h.balance_after}</p>}
                  </div>
                </Card>
              );
            })
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="rounded-3xl">
          <DialogHeader>
            <DialogTitle className="font-display">
              {dialog === "in" ? "Entrée de stock" : "Sortie de stock"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Produit</Label>
              <Select value={productId} onValueChange={setProductId}>
                <SelectTrigger className="mt-1 rounded-xl"><SelectValue placeholder="Choisir un produit" /></SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name} ({p.quantity})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Quantité</Label>
              <Input type="number" value={qty} onChange={(e) => setQty(e.target.value)} className="mt-1 rounded-xl" placeholder="10" />
            </div>
            <div>
              <Label className="text-xs">Motif (optionnel)</Label>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 rounded-xl" placeholder="Réapprovisionnement fournisseur" />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={submit} disabled={move.isPending || !productId || !qty} className="w-full rounded-full">
              Enregistrer le mouvement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AIStat({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof TriangleAlert;
  label: string;
  value: number;
  tone: "destructive" | "muted" | "gold";
}) {
  return (
    <Card className="flex flex-col items-center gap-1 rounded-2xl border-none p-3 shadow-soft">
      <Icon className={cn("h-5 w-5", tone === "destructive" ? "text-destructive" : tone === "gold" ? "text-gold" : "text-muted-foreground")} />
      <p className="font-display text-lg font-extrabold">{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </Card>
  );
}
