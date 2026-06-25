// FÈRÈ_SÔ — Multi-channel sales & acquisition intelligence.
// Turns raw orders / customers / sales-ledger / campaigns into the per-channel
// metrics and AI insights that power the Marketing command center.
import type { OrderRow, CustomerRow, SalesLedgerRow, CampaignRow } from "@/lib/db";

export type ChannelId = "facebook" | "whatsapp" | "sms";

export interface ChannelMeta {
  id: ChannelId;
  label: string;
  tagline: string;
  /** Tailwind gradient utility used for the channel hero. */
  gradient: string;
  accent: string;
  connectLabel: string;
}

export const CHANNELS: ChannelMeta[] = [
  {
    id: "facebook",
    label: "Facebook",
    tagline: "Page · Boutique · Meta Business Suite",
    gradient: "from-[#1877F2] to-[#0a4db3]",
    accent: "text-[#1877F2]",
    connectLabel: "Connecter Facebook & Meta Business",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    tagline: "WhatsApp Business · API Business",
    gradient: "from-[#25D366] to-[#0e8a45]",
    accent: "text-[#25D366]",
    connectLabel: "Connecter WhatsApp Business",
  },
  {
    id: "sms",
    label: "SMS",
    tagline: "Campagnes SMS & réponses clients",
    gradient: "from-gold to-[#b8860b]",
    accent: "text-gold",
    connectLabel: "Configurer le canal SMS",
  },
];

export interface ChannelTopProduct {
  name: string;
  units: number;
  revenue: number;
}

export interface ChannelMetrics {
  channel: ChannelId;
  orders: number;
  revenue: number;
  customers: number;
  units: number;
  /** % of total revenue across all channels (and other sources). */
  revenueShare: number;
  /** Conversions ÷ clicks across this channel's campaigns (0–100), null if no campaign data. */
  conversionRate: number | null;
  topProducts: ChannelTopProduct[];
  campaigns: CampaignRow[];
  bestCampaign: CampaignRow | null;
}

interface Inputs {
  orders: OrderRow[];
  customers: CustomerRow[];
  ledger: SalesLedgerRow[];
  campaigns: CampaignRow[];
  days: number;
}

const within = (iso: string, days: number) =>
  new Date(iso).getTime() >= Date.now() - days * 86400000;

/** Compute metrics for a single channel from already-fetched data. */
export function channelMetrics(channel: ChannelId, input: Inputs): ChannelMetrics {
  const { orders, customers, ledger, campaigns, days } = input;

  const totalRevenue = orders
    .filter((o) => within(o.created_at, days))
    .reduce((s, o) => s + Number(o.total), 0);

  const chOrders = orders.filter((o) => o.source === channel && within(o.created_at, days));
  const revenue = chOrders.reduce((s, o) => s + Number(o.total), 0);
  const chCustomers = customers.filter((c) => c.origin === channel && within(c.created_at, days));

  const chLines = ledger.filter((l) => l.source === channel && within(l.created_at, days));
  const units = chLines.reduce((s, l) => s + l.quantity, 0);

  const byProduct = new Map<string, ChannelTopProduct>();
  for (const l of chLines) {
    const cur = byProduct.get(l.name) ?? { name: l.name, units: 0, revenue: 0 };
    cur.units += l.quantity;
    cur.revenue += l.subtotal;
    byProduct.set(l.name, cur);
  }
  const topProducts = [...byProduct.values()].sort((a, b) => b.units - a.units).slice(0, 5);

  const chCampaigns = campaigns.filter((c) => c.channel === channel);
  const totalClicks = chCampaigns.reduce((s, c) => s + c.clicks, 0);
  const totalConv = chCampaigns.reduce((s, c) => s + c.conversions, 0);
  const conversionRate = totalClicks > 0 ? Math.round((totalConv / totalClicks) * 1000) / 10 : null;

  const bestCampaign =
    chCampaigns
      .filter((c) => c.clicks > 0)
      .sort((a, b) => b.conversions / b.clicks - a.conversions / a.clicks)[0] ?? null;

  return {
    channel,
    orders: chOrders.length,
    revenue,
    customers: chCustomers.length,
    units,
    revenueShare: totalRevenue > 0 ? Math.round((revenue / totalRevenue) * 100) : 0,
    conversionRate,
    topProducts,
    campaigns: chCampaigns,
    bestCampaign,
  };
}

export function allChannelMetrics(input: Inputs): ChannelMetrics[] {
  return CHANNELS.map((c) => channelMetrics(c.id, input));
}

/** Rule-based AI insights — fast, deterministic, business-grade. */
export function channelInsights(m: ChannelMetrics, label: string): string[] {
  const out: string[] = [];
  if (m.revenue === 0 && m.customers === 0 && m.campaigns.length === 0) {
    out.push(
      `Aucune activité ${label} pour l'instant. Connectez votre compte ${label} et attribuez vos ventes à ce canal pour débloquer les analyses.`,
    );
    return out;
  }
  if (m.revenueShare > 0) {
    out.push(`${label} a généré ${m.revenueShare}% de votre chiffre d'affaires sur la période.`);
  }
  if (m.topProducts.length) {
    const t = m.topProducts[0];
    out.push(`Votre produit le plus performant sur ${label} : ${t.name} (${t.units} unités).`);
  }
  if (m.bestCampaign && m.conversionRate != null) {
    const r = Math.round((m.bestCampaign.conversions / m.bestCampaign.clicks) * 1000) / 10;
    out.push(`Campagne la plus convertissante : « ${m.bestCampaign.title ?? "Sans titre"} » (${r}% de conversion).`);
  }
  if (m.channel === "whatsapp" && m.orders > 0) {
    out.push(`WhatsApp génère un fort engagement : ${m.orders} commande(s) et ${m.customers} nouveau(x) client(s).`);
  }
  if (m.customers > 0) {
    out.push(`${m.customers} client(s) acquis via ${label} sur la période.`);
  }
  return out;
}
