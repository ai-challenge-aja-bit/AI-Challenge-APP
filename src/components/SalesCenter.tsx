import { useMemo, useState } from "react";
import {
  Smartphone, Globe, Wallet, TrendingUp, Trophy, Coins, Sparkles, ShoppingBag, Receipt,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { fmtFCFA, type SalesLedgerRow } from "@/lib/db";
import { useSalesLedger } from "@/hooks/use-data";

type RangeKey = "today" | "week" | "month" | "all";
type SourceKey = "all" | "mobile" | "web";

const RANGES: { key: RangeKey; label: string }[] = [
  { key: "today", label: "Aujourd'hui" },
  { key: "week", label: "Cette semaine" },
  { key: "month", label: "Ce mois" },
  { key: "all", label: "Tout" },
];

const SOURCES: { key: SourceKey; label: string }[] = [
  { key: "all", label: "Toutes les ventes" },
  { key: "mobile", label: "Ventes mobile" },
  { key: "web", label: "Ventes web" },
];

/** A web sale is anything not explicitly registered from the mobile app. */
function isWeb(source: string): boolean {
  return source === "web" || source === "marketplace" || source === "online";
}

function rangeStart(key: RangeKey): number {
  const d = new Date();
  if (key === "today") { d.setHours(0, 0, 0, 0); return d.getTime(); }
  if (key === "week") { d.setDate(d.getDate() - 7); return d.getTime(); }
  if (key === "month") { d.setMonth(d.getMonth() - 1); return d.getTime(); }
  return 0;
}

export function SalesCenter() {
  const { data: ledger = [], isLoading } = useSalesLedger(180);
  const [range, setRange] = useState<RangeKey>("week");
  const [source, setSource] = useState<SourceKey>("all");

  const rows = useMemo(() => {
    const start = rangeStart(range);
    return ledger.filter((r) => {
      const t = new Date(r.created_at).getTime();
      if (t < start) return false;
      if (source === "mobile" && isWeb(r.source)) return false;
      if (source === "web" && !isWeb(r.source)) return false;
      return true;
    });
  }, [ledger, range, source]);

  const stats = useMemo(() => computeStats(rows), [rows]);
  const insights = useMemo(() => buildInsights(ledger), [ledger]);

  return (
    <div className="space-y-4">
      {/* Filters: time range */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {RANGES.map((r) => (
          <button
            key={r.key}
            onClick={() => setRange(r.key)}
            className={cn(
              "whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition",
              range === r.key ? "bg-gradient-brand text-primary-foreground" : "bg-secondary text-muted-foreground",
            )}
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* Filters: source */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {SOURCES.map((s) => (
          <button
            key={s.key}
            onClick={() => setSource(s.key)}
            className={cn(
              "flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition",
              source === s.key ? "bg-foreground text-background" : "bg-secondary text-muted-foreground",
            )}
          >
            {s.key === "mobile" && <Smartphone className="h-3 w-3" />}
            {s.key === "web" && <Globe className="h-3 w-3" />}
            {s.label}
          </button>
        ))}
      </div>

      {/* AI sales insights */}
      {insights.length > 0 && (
        <Card className="rounded-2xl border-none bg-gradient-to-br from-card to-secondary/40 p-4 shadow-card">
          <p className="mb-2 flex items-center gap-2 font-display text-sm font-bold">
            <Sparkles className="h-4 w-4 text-gold" /> Analyse IA des ventes
          </p>
          <ul className="space-y-1.5">
            {insights.map((t, i) => (
              <li key={i} className="flex gap-2 text-xs text-muted-foreground">
                <span className="text-primary">•</span> {t}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Analytics cards */}
      <div className="grid grid-cols-3 gap-2">
        <StatCard icon={Wallet} label="Total ventes" value={fmtFCFA(stats.total)} tint="bg-primary/10 text-primary" />
        <StatCard icon={Smartphone} label="Rev. mobile" value={fmtFCFA(stats.mobileRevenue)} tint="bg-gold/15 text-gold-foreground" />
        <StatCard icon={Globe} label="Rev. web" value={fmtFCFA(stats.webRevenue)} tint="bg-secondary text-foreground" />
      </div>

      {/* Best selling + most profitable */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="rounded-2xl border-none p-4 shadow-soft">
          <p className="mb-3 flex items-center gap-2 font-display text-sm font-bold">
            <Trophy className="h-4 w-4 text-gold" /> Meilleures ventes
          </p>
          {stats.bestSelling.length === 0 ? (
            <p className="text-xs text-muted-foreground">Aucune vente sur la période.</p>
          ) : (
            <ul className="space-y-2">
              {stats.bestSelling.map((p, i) => (
                <li key={p.name} className="flex items-center gap-2 text-xs">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-secondary font-bold">{i + 1}</span>
                  <span className="flex-1 truncate font-semibold">{p.name}</span>
                  <span className="text-muted-foreground">{p.qty} vendus</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="rounded-2xl border-none p-4 shadow-soft">
          <p className="mb-3 flex items-center gap-2 font-display text-sm font-bold">
            <Coins className="h-4 w-4 text-primary" /> Plus rentables
          </p>
          {stats.mostProfitable.length === 0 ? (
            <p className="text-xs text-muted-foreground">Aucune vente sur la période.</p>
          ) : (
            <ul className="space-y-2">
              {stats.mostProfitable.map((p, i) => (
                <li key={p.name} className="flex items-center gap-2 text-xs">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-secondary font-bold">{i + 1}</span>
                  <span className="flex-1 truncate font-semibold">{p.name}</span>
                  <span className="font-display font-extrabold text-primary">{fmtFCFA(p.revenue)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Unified ledger */}
      <section className="space-y-2">
        <h2 className="flex items-center gap-2 font-display text-base font-bold">
          <Receipt className="h-4 w-4 text-primary" /> Journal des ventes
          <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">{rows.length}</span>
        </h2>
        {isLoading ? (
          <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}</div>
        ) : rows.length === 0 ? (
          <Card className="rounded-2xl border-none p-8 text-center shadow-soft">
            <ShoppingBag className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">Aucune vente pour ces filtres.</p>
          </Card>
        ) : (
          <div className="space-y-2">
            {rows.map((r) => (
              <Card key={r.id} className="rounded-2xl border-none p-3 shadow-soft">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-bold">{r.name}</p>
                      <SourceTag source={r.source} />
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {r.category ?? "Sans catégorie"} · {r.quantity} × {fmtFCFA(r.unit_price)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {r.customer_name || "Client de passage"} · {new Date(r.created_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <p className="shrink-0 font-display text-sm font-extrabold text-primary">{fmtFCFA(r.subtotal)}</p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function SourceTag({ source }: { source: string }) {
  const web = isWeb(source);
  return (
    <span className={cn(
      "flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase",
      web ? "bg-foreground/10 text-foreground" : "bg-primary/15 text-primary",
    )}>
      {web ? <Globe className="h-2.5 w-2.5" /> : <Smartphone className="h-2.5 w-2.5" />}
      {web ? "Vente web" : "Vente mobile"}
    </span>
  );
}

function StatCard({ icon: Icon, label, value, tint }: { icon: typeof Wallet; label: string; value: string; tint: string }) {
  return (
    <Card className="rounded-2xl border-none p-3 shadow-soft">
      <div className={cn("mb-2 grid h-7 w-7 place-items-center rounded-lg", tint)}>
        <Icon className="h-4 w-4" />
      </div>
      <p className="text-[10px] text-muted-foreground">{label}</p>
      <p className="font-display text-sm font-extrabold leading-tight">{value}</p>
    </Card>
  );
}

interface Stats {
  total: number;
  mobileRevenue: number;
  webRevenue: number;
  bestSelling: { name: string; qty: number }[];
  mostProfitable: { name: string; revenue: number }[];
}

function computeStats(rows: SalesLedgerRow[]): Stats {
  let total = 0, mobileRevenue = 0, webRevenue = 0;
  const qtyByName: Record<string, number> = {};
  const revByName: Record<string, number> = {};
  for (const r of rows) {
    total += r.subtotal;
    if (isWeb(r.source)) webRevenue += r.subtotal; else mobileRevenue += r.subtotal;
    qtyByName[r.name] = (qtyByName[r.name] ?? 0) + r.quantity;
    revByName[r.name] = (revByName[r.name] ?? 0) + r.subtotal;
  }
  const bestSelling = Object.entries(qtyByName)
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);
  const mostProfitable = Object.entries(revByName)
    .map(([name, revenue]) => ({ name, revenue }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);
  return { total, mobileRevenue, webRevenue, bestSelling, mostProfitable };
}

/** Rule-based AI sales insights over the full window (mobile + web). */
function buildInsights(ledger: SalesLedgerRow[]): string[] {
  if (ledger.length === 0) return [];
  const out: string[] = [];

  // Best-selling product overall.
  const qtyByName: Record<string, number> = {};
  for (const r of ledger) qtyByName[r.name] = (qtyByName[r.name] ?? 0) + r.quantity;
  const top = Object.entries(qtyByName).sort((a, b) => b[1] - a[1])[0];
  if (top) out.push(`« ${top[0]} » est actuellement votre produit le plus vendu.`);

  // Channel split.
  let mobile = 0, web = 0;
  for (const r of ledger) (isWeb(r.source) ? (web += r.subtotal) : (mobile += r.subtotal));
  const totalRev = mobile + web;
  if (totalRev > 0) {
    const mPct = Math.round((mobile / totalRev) * 100);
    if (mPct >= 50) out.push(`${mPct}% de vos ventes proviennent des transactions mobiles.`);
    else out.push(`${100 - mPct}% de vos ventes proviennent du web.`);
  }

  // Week-over-week web growth.
  const now = Date.now();
  const weekAgo = now - 7 * 86400000;
  const twoWeeksAgo = now - 14 * 86400000;
  let webThis = 0, webPrev = 0;
  for (const r of ledger) {
    if (!isWeb(r.source)) continue;
    const t = new Date(r.created_at).getTime();
    if (t >= weekAgo) webThis += r.subtotal;
    else if (t >= twoWeeksAgo) webPrev += r.subtotal;
  }
  if (webPrev > 0) {
    const change = Math.round(((webThis - webPrev) / webPrev) * 100);
    if (change > 0) out.push(`Les ventes en ligne ont augmenté de ${change}% cette semaine.`);
    else if (change < 0) out.push(`Les ventes en ligne ont baissé de ${Math.abs(change)}% cette semaine.`);
  } else if (webThis > 0) {
    out.push(`Vos premières ventes web sont arrivées cette semaine.`);
  }

  // Rising star (becoming a bestseller).
  const qtyThis: Record<string, number> = {};
  const qtyPrev: Record<string, number> = {};
  for (const r of ledger) {
    const t = new Date(r.created_at).getTime();
    if (t >= weekAgo) qtyThis[r.name] = (qtyThis[r.name] ?? 0) + r.quantity;
    else if (t >= twoWeeksAgo) qtyPrev[r.name] = (qtyPrev[r.name] ?? 0) + r.quantity;
  }
  for (const [name, q] of Object.entries(qtyThis)) {
    const prev = qtyPrev[name] ?? 0;
    if (q >= 3 && q > prev * 1.5 && name !== top?.[0]) {
      out.push(`« ${name} » est en passe de devenir un best-seller.`);
      break;
    }
  }

  return out.slice(0, 4);
}
