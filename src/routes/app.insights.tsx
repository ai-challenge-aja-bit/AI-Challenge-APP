import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import {
  Sparkles, TrendingUp, TrendingDown, Trophy, Coins, Users, HeartPulse, ArrowUpRight,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { fmtFCFA } from "@/lib/db";
import { useProducts, useCustomers, useSalesHistory } from "@/hooks/use-data";
import { analyzeProducts, buildBI, inventoryHealthScore, type SaleLite } from "@/lib/analytics";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/insights")({
  head: () => ({ meta: [{ title: "Analyses IA — FÈRÈ_SÔ" }] }),
  component: InsightsPage,
});

const CAT_COLORS = ["bg-primary", "bg-gold", "bg-emerald-400", "bg-amber-400", "bg-sky-400", "bg-rose-400"];

function InsightsPage() {
  const { data: products = [], isLoading } = useProducts();
  const { data: customers = [] } = useCustomers();
  const { data: sales = [] } = useSalesHistory(180);

  const insights = useMemo(() => analyzeProducts(products, sales as SaleLite[]), [products, sales]);
  const bi = useMemo(() => buildBI(insights, sales as SaleLite[], customers), [insights, sales, customers]);
  const health = useMemo(() => inventoryHealthScore(insights), [insights]);

  if (isLoading) {
    return <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Analyses IA</h1>
        <p className="text-xs text-muted-foreground">L'intelligence de votre commerce</p>
      </div>

      {/* AI narrative insights */}
      <Card className="rounded-2xl border-none bg-gradient-to-br from-card to-secondary/40 p-4 shadow-card">
        <div className="mb-2 flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-brand text-primary-foreground"><Sparkles className="h-4 w-4" /></div>
          <p className="font-display text-base font-bold">Ce que voit votre IA</p>
        </div>
        {bi.insights.length === 0 ? (
          <p className="text-sm text-muted-foreground">Enregistrez quelques ventes pour débloquer vos analyses.</p>
        ) : (
          <ul className="space-y-2">
            {bi.insights.map((t, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {t}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Revenue + trend */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="rounded-2xl border-none p-4 shadow-soft">
          <p className="text-xs text-muted-foreground">Revenu (30j)</p>
          <p className="font-display text-xl font-extrabold">{fmtFCFA(bi.revenue30)}</p>
          {bi.revenueTrendPct != null && (
            <p className={cn("mt-1 flex items-center gap-1 text-xs font-semibold", bi.revenueTrendPct >= 0 ? "text-primary" : "text-destructive")}>
              {bi.revenueTrendPct >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
              {Math.round(Math.abs(bi.revenueTrendPct) * 100)}% vs mois précédent
            </p>
          )}
        </Card>
        <Card className="rounded-2xl border-none p-4 shadow-soft">
          <p className="flex items-center gap-1 text-xs text-muted-foreground"><HeartPulse className="h-3.5 w-3.5" /> Santé du stock</p>
          <p className={cn("font-display text-xl font-extrabold", health >= 70 ? "text-primary" : health >= 40 ? "text-gold" : "text-destructive")}>{health}/100</p>
          <Progress value={health} className="mt-2 h-2" />
        </Card>
      </div>

      {/* Category breakdown */}
      {bi.categoryBreakdown.length > 0 && bi.categoryBreakdown[0].revenue > 0 && (
        <Card className="rounded-2xl border-none p-4 shadow-card">
          <h2 className="mb-3 font-display text-base font-bold">Revenu par catégorie</h2>
          <div className="space-y-3">
            {bi.categoryBreakdown.slice(0, 6).map((c, i) => (
              <div key={c.category}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-semibold">{c.category}</span>
                  <span className="text-muted-foreground">{Math.round(c.pct)}% · {fmtFCFA(c.revenue)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-secondary">
                  <div className={cn("h-full rounded-full", CAT_COLORS[i % CAT_COLORS.length])} style={{ width: `${Math.max(3, c.pct)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Best sellers */}
      <Card className="rounded-2xl border-none p-4 shadow-card">
        <h2 className="mb-3 flex items-center gap-2 font-display text-base font-bold"><Trophy className="h-4 w-4 text-gold" /> Meilleures ventes</h2>
        {bi.topProducts.filter((p) => p.unitsSold > 0).length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune vente enregistrée.</p>
        ) : (
          <div className="space-y-2">
            {bi.topProducts.filter((p) => p.unitsSold > 0).map((p, i) => (
              <div key={p.product.id} className="flex items-center gap-3">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-gold/20 font-display text-xs font-extrabold text-gold-foreground">{i + 1}</span>
                <div className="flex-1">
                  <p className="text-sm font-semibold">{p.product.name}</p>
                  <p className="text-[11px] text-muted-foreground">{p.unitsSold} vendus · {fmtFCFA(p.revenue)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Most profitable */}
      {bi.mostProfitable.length > 0 && (
        <Card className="rounded-2xl border-none p-4 shadow-card">
          <h2 className="mb-3 flex items-center gap-2 font-display text-base font-bold"><Coins className="h-4 w-4 text-primary" /> Plus rentables</h2>
          <div className="space-y-2">
            {bi.mostProfitable.map((p) => (
              <div key={p.product.id} className="flex items-center justify-between">
                <p className="text-sm font-semibold">{p.product.name}</p>
                <p className="font-display text-sm font-extrabold text-primary">+{fmtFCFA(p.profit)}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Top customers */}
      <Card className="rounded-2xl border-none p-4 shadow-card">
        <h2 className="mb-1 flex items-center gap-2 font-display text-base font-bold"><Users className="h-4 w-4 text-primary" /> Clients clés</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          {bi.newCustomers30} nouveau(x) ce mois · top {bi.topCustomers.length} = {Math.round(bi.topCustomerSharePct)}% des ventes
        </p>
        {bi.topCustomers.filter((c) => c.total_spent > 0).length === 0 ? (
          <p className="text-sm text-muted-foreground">Pas encore de données clients.</p>
        ) : (
          <div className="space-y-2">
            {bi.topCustomers.filter((c) => c.total_spent > 0).slice(0, 5).map((c) => (
              <div key={c.id} className="flex items-center justify-between">
                <p className="text-sm font-semibold">{c.name}</p>
                <p className="text-[11px] text-muted-foreground">{c.orders_count} cmd · {fmtFCFA(c.total_spent)}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
