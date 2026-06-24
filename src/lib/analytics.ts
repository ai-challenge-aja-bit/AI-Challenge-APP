// FÈRÈ_SÔ — Business intelligence engine.
// Pure functions that turn raw sales/products/customers into the insights,
// classifications and recommendations that power the AI-first experience.
import type { ProductRow, CustomerRow } from "@/lib/db";

export interface SaleLite {
  product_id: string | null;
  quantity: number;
  amount: number;
  created_at: string;
}

const DAY = 86400000;
const now = () => Date.now();
const daysAgo = (n: number) => now() - n * DAY;

export type ProductClass =
  | "best_seller"
  | "new_arrival"
  | "trending"
  | "stable"
  | "slow_moving"
  | "dead_stock";

export const PRODUCT_CLASS_META: Record<
  ProductClass,
  { label: string; cls: string; emoji: string }
> = {
  best_seller: { label: "Meilleure vente", cls: "bg-gold/20 text-gold-foreground", emoji: "🏆" },
  new_arrival: { label: "Nouveauté", cls: "bg-primary/15 text-primary", emoji: "✨" },
  trending: { label: "Tendance", cls: "bg-primary/15 text-primary", emoji: "📈" },
  stable: { label: "Stable", cls: "bg-secondary text-secondary-foreground", emoji: "⚖️" },
  slow_moving: { label: "Vente lente", cls: "bg-muted text-muted-foreground", emoji: "⚠️" },
  dead_stock: { label: "Stock dormant", cls: "bg-destructive/15 text-destructive", emoji: "❌" },
};

const NEW_ARRIVAL_DAYS = 30;

/** True while a product is within its automatic "New Arrival" window. */
export function isNewArrival(product: ProductRow): boolean {
  return new Date(product.created_at).getTime() >= daysAgo(NEW_ARRIVAL_DAYS);
}

export interface ProductInsight {
  product: ProductRow;
  unitsSold: number;
  revenue: number;
  avgMonthly: number;
  last30: number;
  prev30: number;
  trendPct: number | null;
  daysSinceLastSale: number | null;
  velocity: number; // units / day (last 30d)
  daysOfStock: number | null; // estimated days until stockout
  classification: ProductClass;
  recommendations: string[];
}

/** Analyze every product against the sales history. */
export function analyzeProducts(products: ProductRow[], sales: SaleLite[]): ProductInsight[] {
  const byProduct = new Map<string, SaleLite[]>();
  for (const s of sales) {
    if (!s.product_id) continue;
    const arr = byProduct.get(s.product_id) ?? [];
    arr.push(s);
    byProduct.set(s.product_id, arr);
  }

  // First pass: compute raw metrics.
  const base = products.map((product) => {
    const ps = byProduct.get(product.id) ?? [];
    const unitsSold = ps.reduce((a, s) => a + (s.quantity ?? 0), 0);
    const revenue = ps.reduce((a, s) => a + Number(s.amount ?? 0), 0);

    const last30 = ps.filter((s) => new Date(s.created_at).getTime() >= daysAgo(30))
      .reduce((a, s) => a + s.quantity, 0);
    const prev30 = ps.filter((s) => {
      const t = new Date(s.created_at).getTime();
      return t >= daysAgo(60) && t < daysAgo(30);
    }).reduce((a, s) => a + s.quantity, 0);

    const times = ps.map((s) => new Date(s.created_at).getTime());
    const firstSale = times.length ? Math.min(...times) : null;
    const lastSale = times.length ? Math.max(...times) : null;
    const monthsSpan = firstSale ? Math.max(1, (now() - firstSale) / (30 * DAY)) : 1;
    const avgMonthly = unitsSold / monthsSpan;
    const daysSinceLastSale = lastSale ? Math.floor((now() - lastSale) / DAY) : null;

    const velocity = last30 / 30;
    const daysOfStock = velocity > 0 ? Math.round(product.quantity / velocity) : null;
    const trendPct = prev30 > 0 ? (last30 - prev30) / prev30 : last30 > 0 ? 1 : null;

    return {
      product, unitsSold, revenue, avgMonthly, last30, prev30,
      trendPct, daysSinceLastSale, velocity, daysOfStock,
    };
  });

  // Determine "best seller" threshold (top sellers by units, with sales).
  const sortedUnits = [...base].filter((b) => b.unitsSold > 0).sort((a, b) => b.unitsSold - a.unitsSold);
  const bestThreshold = sortedUnits.length
    ? sortedUnits[Math.min(sortedUnits.length - 1, Math.max(0, Math.ceil(sortedUnits.length * 0.2) - 1))].unitsSold
    : Infinity;
  const topUnits = sortedUnits[0]?.unitsSold ?? 0;

  return base.map((b) => {
    const classification = classifyProduct(b, bestThreshold);
    return { ...b, classification, recommendations: buildProductRecs(b, classification, topUnits) };
  });
}

function classifyProduct(
  b: Omit<ProductInsight, "classification" | "recommendations">,
  bestThreshold: number,
): ProductClass {
  const { unitsSold, last30, trendPct, daysSinceLastSale } = b;
  const isNew = isNewArrival(b.product);
  // Never sold and no longer new → dormant.
  if (unitsSold === 0 && !isNew) return "dead_stock";
  // No sale in 45+ days → dormant.
  if (daysSinceLastSale != null && daysSinceLastSale >= 45) return "dead_stock";
  // Strong sellers (AI Best Seller).
  if (unitsSold >= bestThreshold && last30 > 0) return "best_seller";
  // Growing fast (≥20% vs previous month) → Trending.
  if (trendPct != null && trendPct >= 0.2 && last30 > 0) return "trending";
  // Recently added → New Arrival.
  if (isNew) return "new_arrival";
  // Some recent movement but slow.
  if (last30 === 0 || (daysSinceLastSale != null && daysSinceLastSale >= 21)) return "slow_moving";
  return "stable";
}

function buildProductRecs(
  b: Omit<ProductInsight, "classification" | "recommendations">,
  cls: ProductClass,
  topUnits: number,
): string[] {
  const recs: string[] = [];
  const name = b.product.name;
  if (cls === "best_seller" && b.unitsSold === topUnits && topUnits > 0) {
    recs.push(`${name} est votre produit n°1.`);
  }
  if (b.trendPct != null && b.trendPct >= 0.2) {
    recs.push(`Ventes en hausse de ${Math.round(b.trendPct * 100)}% ce mois-ci.`);
  }
  if (b.trendPct != null && b.trendPct <= -0.2) {
    recs.push(`Ventes en baisse de ${Math.round(Math.abs(b.trendPct) * 100)}% ce mois-ci.`);
  }
  if (b.daysSinceLastSale != null && b.daysSinceLastSale >= 45) {
    recs.push(`Pas vendu depuis ${b.daysSinceLastSale} jours.`);
  }
  if (b.daysOfStock != null && b.daysOfStock <= 5 && b.product.quantity > 0) {
    recs.push(`Stock épuisé dans ~${b.daysOfStock} jours — pensez à réapprovisionner.`);
  }
  if (b.product.quantity === 0 && (cls === "best_seller" || cls === "trending")) {
    recs.push(`En rupture alors qu'il se vend bien — réapprovisionnez vite.`);
  }
  if (cls === "dead_stock" && b.product.quantity > 0) {
    recs.push(`Écoulez ce stock avec une promotion.`);
  }
  return recs;
}

// ---------------- INVENTORY ----------------
export interface InventoryAlert {
  product: ProductRow;
  level: "critical" | "warning" | "info";
  message: string;
}

export function inventoryAlerts(insights: ProductInsight[]): InventoryAlert[] {
  const alerts: InventoryAlert[] = [];
  for (const i of insights) {
    const p = i.product;
    if (p.quantity === 0) {
      alerts.push({ product: p, level: "critical", message: `${p.name} est en rupture de stock.` });
    } else if (i.daysOfStock != null && i.daysOfStock <= 5) {
      alerts.push({ product: p, level: "critical", message: `${p.name} sera épuisé dans ~${i.daysOfStock} jours.` });
    } else if (p.quantity <= p.low_stock_threshold) {
      alerts.push({ product: p, level: "warning", message: `${p.name} sous le seuil (${p.quantity} restants).` });
    }
    if (i.classification === "dead_stock" && p.quantity > 0 && i.daysSinceLastSale != null) {
      alerts.push({ product: p, level: "info", message: `${p.name} n'a pas bougé depuis ${i.daysSinceLastSale} jours.` });
    }
    if (p.quantity > p.low_stock_threshold * 8 && i.velocity < 0.2) {
      alerts.push({ product: p, level: "info", message: `Surstock de ${p.name} — écoulement lent.` });
    }
  }
  const rank = { critical: 0, warning: 1, info: 2 };
  return alerts.sort((a, b) => rank[a.level] - rank[b.level]);
}

/** 0-100 score of overall inventory health. */
export function inventoryHealthScore(insights: ProductInsight[]): number {
  if (insights.length === 0) return 100;
  let penalty = 0;
  for (const i of insights) {
    const p = i.product;
    if (p.quantity === 0) penalty += 2;
    else if (i.daysOfStock != null && i.daysOfStock <= 5) penalty += 1.5;
    else if (p.quantity <= p.low_stock_threshold) penalty += 1;
    if (i.classification === "dead_stock" && p.quantity > 0) penalty += 1;
  }
  const score = 100 - (penalty / (insights.length * 2)) * 100;
  return Math.max(0, Math.min(100, Math.round(score)));
}

// ---------------- CUSTOMERS ----------------
export type CustomerCat = "VIP" | "Loyal" | "New" | "Inactive";

export function customerCategories(c: CustomerRow, vipThreshold: number): CustomerCat[] {
  const cats: CustomerCat[] = [];
  const created = new Date(c.created_at).getTime();
  const last = c.last_order ? new Date(c.last_order).getTime() : null;
  if (c.total_spent >= vipThreshold && c.total_spent > 0) cats.push("VIP");
  if (c.orders_count >= 4) cats.push("Loyal");
  if (created >= daysAgo(30)) cats.push("New");
  if ((last != null && last < daysAgo(60)) || (last == null && created < daysAgo(60))) cats.push("Inactive");
  return cats;
}

/** Spending level that qualifies a customer as VIP (top 20%, min 100k FCFA). */
export function vipThreshold(customers: CustomerRow[]): number {
  const spends = customers.map((c) => c.total_spent).filter((s) => s > 0).sort((a, b) => b - a);
  if (!spends.length) return 100000;
  const idx = Math.max(0, Math.ceil(spends.length * 0.2) - 1);
  return Math.max(100000, spends[idx]);
}

// ---------------- BUSINESS INTELLIGENCE ----------------
export interface BIReport {
  totalRevenue: number;
  revenue30: number;
  prevRevenue30: number;
  revenueTrendPct: number | null;
  categoryBreakdown: { category: string; revenue: number; pct: number }[];
  topProducts: ProductInsight[];
  mostProfitable: { product: ProductRow; profit: number }[];
  topCustomers: CustomerRow[];
  topCustomerSharePct: number;
  newCustomers30: number;
  insights: string[];
}

export function buildBI(
  insights: ProductInsight[],
  sales: SaleLite[],
  customers: CustomerRow[],
): BIReport {
  const totalRevenue = sales.reduce((a, s) => a + Number(s.amount), 0);
  const revenue30 = sales.filter((s) => new Date(s.created_at).getTime() >= daysAgo(30))
    .reduce((a, s) => a + Number(s.amount), 0);
  const prevRevenue30 = sales.filter((s) => {
    const t = new Date(s.created_at).getTime();
    return t >= daysAgo(60) && t < daysAgo(30);
  }).reduce((a, s) => a + Number(s.amount), 0);
  const revenueTrendPct = prevRevenue30 > 0 ? (revenue30 - prevRevenue30) / prevRevenue30 : revenue30 > 0 ? 1 : null;

  // Revenue by category.
  const catMap = new Map<string, number>();
  for (const i of insights) {
    const cat = i.product.category ?? "Autres";
    catMap.set(cat, (catMap.get(cat) ?? 0) + i.revenue);
  }
  const categoryBreakdown = [...catMap.entries()]
    .map(([category, revenue]) => ({ category, revenue, pct: totalRevenue > 0 ? (revenue / totalRevenue) * 100 : 0 }))
    .sort((a, b) => b.revenue - a.revenue);

  const topProducts = [...insights].sort((a, b) => b.unitsSold - a.unitsSold).slice(0, 5);
  const mostProfitable = insights
    .map((i) => ({ product: i.product, profit: i.revenue - i.unitsSold * i.product.cost_price }))
    .filter((x) => x.profit > 0)
    .sort((a, b) => b.profit - a.profit)
    .slice(0, 5);

  const topCustomers = [...customers].sort((a, b) => b.total_spent - a.total_spent).slice(0, 10);
  const totalSpent = customers.reduce((a, c) => a + c.total_spent, 0);
  const topCustomerSpent = topCustomers.reduce((a, c) => a + c.total_spent, 0);
  const topCustomerSharePct = totalSpent > 0 ? (topCustomerSpent / totalSpent) * 100 : 0;
  const newCustomers30 = customers.filter((c) => new Date(c.created_at).getTime() >= daysAgo(30)).length;

  const insightsText: string[] = [];
  if (categoryBreakdown[0]?.pct > 0) {
    insightsText.push(
      `Votre catégorie « ${categoryBreakdown[0].category} » génère ${Math.round(categoryBreakdown[0].pct)}% du chiffre d'affaires.`,
    );
  }
  if (topCustomerSharePct > 0) {
    insightsText.push(`Vos ${topCustomers.length} meilleurs clients représentent ${Math.round(topCustomerSharePct)}% des ventes.`);
  }
  if (revenueTrendPct != null) {
    const dir = revenueTrendPct >= 0 ? "hausse" : "baisse";
    insightsText.push(`Chiffre d'affaires en ${dir} de ${Math.round(Math.abs(revenueTrendPct) * 100)}% sur 30 jours.`);
  }
  const restock = insights.find((i) => i.daysOfStock != null && i.daysOfStock <= 7 && (i.classification === "best_seller" || i.classification === "trending"));
  if (restock) {
    insightsText.push(`Réapprovisionnez « ${restock.product.name} » avant la semaine prochaine.`);
  }
  if (newCustomers30 > 0) {
    insightsText.push(`${newCustomers30} nouveau(x) client(s) ce mois-ci.`);
  }

  return {
    totalRevenue, revenue30, prevRevenue30, revenueTrendPct,
    categoryBreakdown, topProducts, mostProfitable,
    topCustomers, topCustomerSharePct, newCustomers30,
    insights: insightsText,
  };
}
