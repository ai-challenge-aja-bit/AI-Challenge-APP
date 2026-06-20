import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import {
  Package,
  Users,
  ShoppingCart,
  Wallet,
  AlertTriangle,
  Sparkles,
  TrendingUp,
  Megaphone,
  Brain,
  ArrowRight,
  Store,
} from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  totals,
  fmt,
  dailySales,
  weeklySales,
  monthlySales,
  products,
  stockStatus,
  aiRecommendations,
} from "@/lib/data";

export const Route = createFileRoute("/app/dashboard")({
  head: () => ({ meta: [{ title: "Tableau de bord — FÈRÈ_SÔ" }] }),
  component: Dashboard,
});

const ranges = {
  Jour: dailySales,
  Semaine: weeklySales,
  Mois: monthlySales,
} as const;

const recIcon = { stock: AlertTriangle, marketing: Megaphone, strategy: Brain, demand: TrendingUp };

function Dashboard() {
  const [range, setRange] = useState<keyof typeof ranges>("Jour");
  const data = ranges[range];
  const lowStock = products.filter((p) => stockStatus(p) === "low");

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Bonjour 👋</p>
        <h1 className="font-display text-2xl font-extrabold">Boutique Soumaré</h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={Package} label="Produits" value={String(totals.products)} trend="+3 ce mois" />
        <StatCard icon={Users} label="Clients" value={String(totals.customers)} trend="+12 ce mois" accent="gold" />
        <StatCard icon={ShoppingCart} label="Ventes" value={totals.sales.toLocaleString("fr-FR")} trend="+8%" accent="gold" />
        <StatCard icon={Wallet} label="Revenu" value={fmt(totals.revenue)} trend="+8%" />
      </div>

      {/* Sales chart */}
      <Card className="rounded-2xl border-none p-4 shadow-card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-base font-bold">Ventes</h2>
          <div className="flex rounded-full bg-secondary p-0.5">
            {(Object.keys(ranges) as (keyof typeof ranges)[]).map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold transition",
                  range === r ? "bg-gradient-brand text-primary-foreground shadow-soft" : "text-muted-foreground",
                )}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={160}>
          <AreaChart data={data} margin={{ left: 0, right: 0, top: 6, bottom: 0 }}>
            <defs>
              <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.4} />
                <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke="var(--color-muted-foreground)" />
            <Tooltip
              cursor={{ stroke: "var(--color-primary)" }}
              contentStyle={{ borderRadius: 12, border: "1px solid var(--color-border)", fontSize: 12 }}
              formatter={(v: number) => [fmt(v), "Revenu"]}
            />
            <Area type="monotone" dataKey="revenue" stroke="var(--color-primary)" strokeWidth={2.5} fill="url(#rev)" />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      {/* Mini volume chart */}
      <Card className="rounded-2xl border-none p-4 shadow-card">
        <h2 className="mb-2 font-display text-base font-bold">Nombre de ventes</h2>
        <ResponsiveContainer width="100%" height={120}>
          <BarChart data={data} margin={{ left: 0, right: 0, top: 6, bottom: 0 }}>
            <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke="var(--color-muted-foreground)" />
            <Tooltip
              cursor={{ fill: "var(--color-accent)" }}
              contentStyle={{ borderRadius: 12, border: "1px solid var(--color-border)", fontSize: 12 }}
            />
            <Bar dataKey="sales" radius={[6, 6, 0, 0]} fill="var(--color-gold)" />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Stock alerts */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <AlertTriangle className="h-4 w-4 text-destructive" /> Alertes de stock
          </h2>
          <Link to="/app/inventory" className="text-xs font-semibold text-primary">
            Voir tout
          </Link>
        </div>
        <div className="space-y-2">
          {lowStock.map((p) => (
            <Card key={p.id} className="flex items-center gap-3 rounded-2xl border-none p-3 shadow-soft">
              <img src={p.image} alt={p.name} className="h-12 w-12 rounded-xl object-cover" />
              <div className="flex-1">
                <p className="text-sm font-semibold">{p.name}</p>
                <p className="text-xs text-muted-foreground">SKU {p.sku}</p>
              </div>
              <Badge variant="destructive" className="rounded-full">
                {p.quantity} restants
              </Badge>
            </Card>
          ))}
        </div>
      </section>

      {/* AI recommendations */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <Sparkles className="h-4 w-4 text-gold" /> Recommandations IA
        </h2>
        <div className="space-y-2">
          {aiRecommendations.map((r) => {
            const Icon = recIcon[r.type];
            return (
              <Card key={r.id} className="rounded-2xl border-none bg-gradient-to-br from-card to-secondary/40 p-4 shadow-soft">
                <div className="flex items-start gap-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-brand text-primary-foreground">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">{r.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{r.body}</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Quick actions */}
      <section className="grid grid-cols-2 gap-3">
        <Link to="/app/marketing">
          <Card className="flex h-full items-center justify-between rounded-2xl border-none bg-gradient-brand p-4 text-primary-foreground shadow-card">
            <div>
              <Megaphone className="mb-2 h-5 w-5" />
              <p className="text-sm font-bold">Marketing IA</p>
              <p className="text-xs opacity-80">Générer du contenu</p>
            </div>
            <ArrowRight className="h-4 w-4" />
          </Card>
        </Link>
        <Link to="/app/marketplace">
          <Card className="flex h-full items-center justify-between rounded-2xl border-none bg-gradient-gold p-4 text-gold-foreground shadow-gold">
            <div>
              <Store className="mb-2 h-5 w-5" />
              <p className="text-sm font-bold">Mon marché</p>
              <p className="text-xs opacity-80">Vue client</p>
            </div>
            <ArrowRight className="h-4 w-4" />
          </Card>
        </Link>
      </section>
    </div>
  );
}
