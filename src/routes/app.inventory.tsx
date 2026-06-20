import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  History,
  TriangleAlert,
  Snowflake,
  Layers,
  ClipboardCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { products, fmt, stockStatus } from "@/lib/data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/inventory")({
  head: () => ({ meta: [{ title: "Gestion de stock — FÈRÈ_SÔ" }] }),
  component: InventoryPage,
});

const history = [
  { id: "h1", product: "Huile végétale 5L", type: "in", qty: 24, date: "Aujourd'hui · 09:12", by: "Aminata (employée)" },
  { id: "h2", product: "Riz parfumé 25kg", type: "out", qty: 6, date: "Aujourd'hui · 08:40", by: "Vente #1245" },
  { id: "h3", product: "Jus de fruits 1L", type: "out", qty: 12, date: "Hier · 17:20", by: "Vente #1244" },
  { id: "h4", product: "Sucre en poudre 50kg", type: "in", qty: 10, date: "Hier · 10:05", by: "Owner" },
];

function InventoryPage() {
  const [tab, setTab] = useState("overview");
  const low = products.filter((p) => stockStatus(p) === "low");
  const over = products.filter((p) => stockStatus(p) === "over");
  const dead = products.filter((p) => p.quantity > 100); // simulated dead stock signal

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Gestion de stock</h1>

      <div className="grid grid-cols-2 gap-3">
        <Button className="h-14 rounded-2xl bg-gradient-brand text-base" onClick={() => toast.success("Entrée de stock enregistrée")}>
          <ArrowDownToLine className="h-5 w-5" /> Stock entrant
        </Button>
        <Button
          variant="secondary"
          className="h-14 rounded-2xl text-base"
          onClick={() => toast.success("Sortie de stock enregistrée")}
        >
          <ArrowUpFromLine className="h-5 w-5" /> Stock sortant
        </Button>
      </div>

      {/* AI detection */}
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

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-full rounded-full">
          <TabsTrigger value="overview" className="flex-1 rounded-full text-xs">
            Vue d'ensemble
          </TabsTrigger>
          <TabsTrigger value="history" className="flex-1 rounded-full text-xs">
            Historique
          </TabsTrigger>
          <TabsTrigger value="audit" className="flex-1 rounded-full text-xs">
            Audit
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-3 space-y-2">
          {products.map((p) => {
            const s = stockStatus(p);
            return (
              <Card key={p.id} className="flex items-center gap-3 rounded-2xl border-none p-3 shadow-soft">
                <img src={p.image} alt={p.name} className="h-11 w-11 rounded-xl object-cover" />
                <div className="flex-1">
                  <p className="text-sm font-semibold">{p.name}</p>
                  <p className="text-xs text-muted-foreground">Valeur: {fmt(p.quantity * p.costPrice)}</p>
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
          })}
        </TabsContent>

        <TabsContent value="history" className="mt-3 space-y-2">
          {history.map((h) => (
            <Card key={h.id} className="flex items-center gap-3 rounded-2xl border-none p-3 shadow-soft">
              <div
                className={cn(
                  "grid h-9 w-9 place-items-center rounded-xl",
                  h.type === "in" ? "bg-primary/15 text-primary" : "bg-gold/20 text-gold-foreground",
                )}
              >
                {h.type === "in" ? <ArrowDownToLine className="h-4 w-4" /> : <ArrowUpFromLine className="h-4 w-4" />}
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold">{h.product}</p>
                <p className="text-xs text-muted-foreground">
                  {h.date} · {h.by}
                </p>
              </div>
              <p className={cn("font-display text-sm font-extrabold", h.type === "in" ? "text-primary" : "text-gold-foreground")}>
                {h.type === "in" ? "+" : "−"}
                {h.qty}
              </p>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="audit" className="mt-3">
          <Card className="rounded-2xl border-none p-4 shadow-soft">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-primary" />
              <h3 className="font-display font-bold">Audit d'inventaire</h3>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Comparez le stock théorique au comptage physique. L'IA signale les écarts automatiquement.
            </p>
            <Button className="mt-3 w-full rounded-full" onClick={() => toast.success("Audit lancé — comptage en cours")}>
              <History className="h-4 w-4" /> Démarrer un audit
            </Button>
          </Card>
        </TabsContent>
      </Tabs>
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
      <Icon
        className={cn(
          "h-5 w-5",
          tone === "destructive" ? "text-destructive" : tone === "gold" ? "text-gold" : "text-muted-foreground",
        )}
      />
      <p className="font-display text-lg font-extrabold">{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </Card>
  );
}
