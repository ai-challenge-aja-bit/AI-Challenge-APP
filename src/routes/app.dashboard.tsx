import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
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
  Megaphone,
  ArrowRight,
  LineChart,
  Lightbulb,
} from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { fmtFCFA } from "@/lib/db";
import { useProducts, useCustomers, useOrders, useRecentSales } from "@/hooks/use-data";
import { analyzeProducts, inventoryAlerts, buildBI, type SaleLite } from "@/lib/analytics";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/app/dashboard")({
  head: () => ({ meta: [{ title: "Tableau de bord — FÈRÈ_SÔ" }] }),
  component: Dashboard,
});

const ranges = { Jour: 7, Semaine: 28, Mois: 180 } as const;

function bucketSales(
  sales: { created_at: string; amount: number }[],
  days: number,
) {
  const now = Date.now();
  const groups = days <= 7 ? 7 : days <= 28 ? 4 : 6;
  const span = days / groups;
  const labels7 = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
  const out = Array.from({ length: groups }, (_, i) => {
    const end = now - (groups - 1 - i) * span * 86400000;
    const start = end - span * 86400000;
    const inBucket = sales.filter((s) => {
      const t = new Date(s.created_at).getTime();
      return t > start && t <= end + 86400000;
    });
    let label: string;
    if (days <= 7) label = labels7[new Date(end).getDay()];
    else if (days <= 28) label = `S${i + 1}`;
    else label = new Date(end).toLocaleDateString("fr-FR", { month: "short" });
    return {
      label,
      revenue: inBucket.reduce((a, s) => a + Number(s.amount), 0),
      sales: inBucket.length,
    };
  });
  return out;
}

function Dashboard() {
  const { user } = useAuth();
  const [range, setRange] = useState<keyof typeof ranges>("Jour");
  const { data: products = [], isLoading: pL } = useProducts();
  const { data: customers = [] } = useCustomers();
  const { data: orders = [] } = useOrders();
  const { data: sales = [] } = useRecentSales(180);

  const chart = useMemo(() => bucketSales(sales, ranges[range]), [sales, range]);
  const totalRevenue = sales.reduce((a, s) => a + Number(s.amount), 0);
  const lowStock = products.filter((p) => p.quantity <= p.low_stock_threshold);

  // Daily AI recommendations combining inventory alerts + business insights.
  const recommendations = useMemo(() => {
    const insights = analyzeProducts(products, sales as SaleLite[]);
    const alerts = inventoryAlerts(insights).map((a) => a.message);
    const bi = buildBI(insights, sales as SaleLite[], customers);
    return [...alerts, ...bi.insights].slice(0, 4);
  }, [products, sales, customers]);


  const greetingName =
    (user?.user_metadata?.full_name as string | undefined) ?? user?.email?.split("@")[0] ?? "";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Bonjour 👋</p>
        <h1 className="font-display text-2xl font-extrabold">{greetingName || "Votre commerce"}</h1>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={Package} label="Produits" value={String(products.length)} />
        <StatCard icon={Users} label="Clients" value={String(customers.length)} accent="gold" />
        <StatCard icon={ShoppingCart} label="Commandes" value={orders.length.toLocaleString("fr-FR")} accent="gold" />
        <StatCard icon={Wallet} label="Revenu (30j)" value={fmtFCFA(sales.filter((s) => new Date(s.created_at).getTime() > Date.now() - 30 * 86400000).reduce((a, s) => a + Number(s.amount), 0))} />
      </div>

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
          <AreaChart data={chart} margin={{ left: 0, right: 0, top: 6, bottom: 0 }}>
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
              formatter={(v: number) => [fmtFCFA(v), "Revenu"]}
            />
            <Area type="monotone" dataKey="revenue" stroke="var(--color-primary)" strokeWidth={2.5} fill="url(#rev)" />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      <Card className="rounded-2xl border-none p-4 shadow-card">
        <h2 className="mb-2 font-display text-base font-bold">Nombre de ventes</h2>
        <ResponsiveContainer width="100%" height={120}>
          <BarChart data={chart} margin={{ left: 0, right: 0, top: 6, bottom: 0 }}>
            <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke="var(--color-muted-foreground)" />
            <Tooltip
              cursor={{ fill: "var(--color-accent)" }}
              contentStyle={{ borderRadius: 12, border: "1px solid var(--color-border)", fontSize: 12 }}
            />
            <Bar dataKey="sales" radius={[6, 6, 0, 0]} fill="var(--color-gold)" />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <AlertTriangle className="h-4 w-4 text-destructive" /> Alertes de stock
          </h2>
          <Link to="/app/inventory" className="text-xs font-semibold text-primary">
            Voir tout
          </Link>
        </div>
        {pL ? (
          <Skeleton className="h-16 rounded-2xl" />
        ) : lowStock.length === 0 ? (
          <Card className="rounded-2xl border-none p-4 text-sm text-muted-foreground shadow-soft">
            Aucune alerte — tous vos stocks sont sains. 🎉
          </Card>
        ) : (
          <div className="space-y-2">
            {lowStock.map((p) => (
              <Card key={p.id} className="flex items-center gap-3 rounded-2xl border-none p-3 shadow-soft">
                {p.image_url ? (
                  <img src={p.image_url} alt={p.name} className="h-12 w-12 rounded-xl object-cover" />
                ) : (
                  <div className="grid h-12 w-12 place-items-center rounded-xl bg-secondary"><Package className="h-5 w-5 text-muted-foreground" /></div>
                )}
                <div className="flex-1">
                  <p className="text-sm font-semibold">{p.name}</p>
                  <p className="text-xs text-muted-foreground">SKU {p.sku ?? "—"}</p>
                </div>
                <Badge variant="destructive" className="rounded-full">{p.quantity} restants</Badge>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Daily AI recommendations */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <Lightbulb className="h-4 w-4 text-gold" /> Recommandations du jour
          </h2>
          <Link to="/app/insights" className="text-xs font-semibold text-primary">Analyses</Link>
        </div>
        <Card className="rounded-2xl border-none bg-gradient-to-br from-card to-secondary/40 p-4 shadow-soft">
          {recommendations.length === 0 ? (
            <div className="flex items-start gap-3">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-brand text-primary-foreground">
                <Sparkles className="h-4.5 w-4.5" />
              </div>
              <p className="text-xs text-muted-foreground">
                <span className="font-bold text-foreground">Copilote IA :</span> Enregistrez vos ventes pour recevoir des recommandations quotidiennes. Essayez « J'ai vendu 5 sacs de riz ».
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {recommendations.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" /> {r}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <Link to="/app/insights">
          <Card className="flex h-full items-center justify-between rounded-2xl border-none bg-gradient-brand p-4 text-primary-foreground shadow-card">
            <div>
              <LineChart className="mb-2 h-5 w-5" />
              <p className="text-sm font-bold">Analyses IA</p>
              <p className="text-xs opacity-80">Intelligence d'affaires</p>
            </div>
            <ArrowRight className="h-4 w-4" />
          </Card>
        </Link>
        <Link to="/app/marketing">
          <Card className="flex h-full items-center justify-between rounded-2xl border-none bg-gradient-gold p-4 text-gold-foreground shadow-gold">
            <div>
              <Megaphone className="mb-2 h-5 w-5" />
              <p className="text-sm font-bold">Marketing IA</p>
              <p className="text-xs opacity-80">Générer du contenu</p>
            </div>
            <ArrowRight className="h-4 w-4" />
          </Card>
        </Link>
      </section>

    </div>
  );
}
