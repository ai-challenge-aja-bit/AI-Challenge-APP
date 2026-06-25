import { useMemo, useState } from "react";
import {
  Facebook, MessageCircle, Smartphone, Sparkles, Copy, Wand2, Loader2,
  ShoppingBag, Users, TrendingUp, Target, Trophy, Megaphone, Plug, ArrowLeft, Send,
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { fmtFCFA } from "@/lib/db";
import {
  useOrders, useCustomers, useSalesLedger, useCampaigns, useProducts,
} from "@/hooks/use-data";
import {
  CHANNELS, channelMetrics, allChannelMetrics, channelInsights,
  type ChannelId, type ChannelMetrics,
} from "@/lib/channels";
import { supabase } from "@/integrations/supabase/client";

const CHANNEL_ICON: Record<ChannelId, typeof Facebook> = {
  facebook: Facebook,
  whatsapp: MessageCircle,
  sms: Smartphone,
};

const RANGES = [
  { id: 7, label: "7 j" },
  { id: 30, label: "30 j" },
  { id: 90, label: "90 j" },
] as const;

export function MarketingCenter() {
  const [days, setDays] = useState<number>(30);
  const [active, setActive] = useState<ChannelId | null>(null);

  const { data: orders = [], isLoading: lo } = useOrders();
  const { data: customers = [], isLoading: lc } = useCustomers();
  const { data: ledger = [], isLoading: ll } = useSalesLedger(90);
  const { data: campaigns = [] } = useCampaigns();

  const loading = lo || lc || ll;
  const inputs = { orders, customers, ledger, campaigns, days };

  const metrics = useMemo(() => allChannelMetrics(inputs), [orders, customers, ledger, campaigns, days]);

  if (active) {
    const m = channelMetrics(active, inputs);
    return <ChannelDetail metrics={m} days={days} onBack={() => setActive(null)} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h1 className="font-display text-2xl font-extrabold">Marketing IA</h1>
        <Sparkles className="h-5 w-5 text-gold" />
      </div>
      <p className="text-sm text-muted-foreground">
        Centre multi-canal de vente & acquisition client. Suivez vos performances Facebook, WhatsApp et SMS.
      </p>

      {/* Range filter */}
      <div className="flex gap-2">
        {RANGES.map((r) => (
          <button
            key={r.id}
            onClick={() => setDays(r.id)}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-semibold transition",
              days === r.id ? "bg-gradient-brand text-primary-foreground shadow-soft" : "bg-card text-muted-foreground",
            )}
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* Multi-channel overview */}
      {loading ? (
        <div className="grid gap-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-3xl" />)}</div>
      ) : (
        <div className="space-y-3">
          {metrics.map((m) => (
            <ChannelCard key={m.channel} metrics={m} onOpen={() => setActive(m.channel)} />
          ))}
        </div>
      )}
    </div>
  );
}

function ChannelCard({ metrics: m, onOpen }: { metrics: ChannelMetrics; onOpen: () => void }) {
  const meta = CHANNELS.find((c) => c.id === m.channel)!;
  const Icon = CHANNEL_ICON[m.channel];
  return (
    <button
      onClick={onOpen}
      className="w-full overflow-hidden rounded-3xl text-left shadow-card transition active:scale-[0.99]"
    >
      <div className={cn("bg-gradient-to-br p-4 text-white", meta.gradient)}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-white/20">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-lg font-extrabold leading-none">{meta.label}</p>
              <p className="text-[11px] text-white/80">{meta.tagline}</p>
            </div>
          </div>
          <span className="rounded-full bg-white/20 px-2.5 py-1 text-xs font-bold">{m.revenueShare}% du CA</span>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2 text-center">
          <Mini label="Ventes" value={String(m.orders)} />
          <Mini label="Revenu" value={fmtFCFA(m.revenue).replace(" FCFA", "")} />
          <Mini label="Clients" value={String(m.customers)} />
          <Mini label="Conv." value={m.conversionRate != null ? `${m.conversionRate}%` : "—"} />
        </div>
      </div>
    </button>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/10 py-1.5">
      <p className="font-display text-sm font-extrabold leading-none">{value}</p>
      <p className="mt-0.5 text-[9px] uppercase tracking-wide text-white/70">{label}</p>
    </div>
  );
}

function ChannelDetail({ metrics: m, days, onBack }: { metrics: ChannelMetrics; days: number; onBack: () => void }) {
  const meta = CHANNELS.find((c) => c.id === m.channel)!;
  const Icon = CHANNEL_ICON[m.channel];
  const insights = channelInsights(m, meta.label);
  const [genOpen, setGenOpen] = useState(false);

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
        <ArrowLeft className="h-4 w-4" /> Tous les canaux
      </button>

      <div className={cn("overflow-hidden rounded-3xl bg-gradient-to-br p-5 text-white shadow-card", meta.gradient)}>
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/20"><Icon className="h-6 w-6" /></div>
          <div>
            <p className="font-display text-xl font-extrabold leading-none">{meta.label}</p>
            <p className="text-[11px] text-white/80">{meta.tagline}</p>
          </div>
        </div>
        <p className="mt-4 text-xs text-white/80">Revenu généré ({days} j)</p>
        <p className="font-display text-3xl font-extrabold">{fmtFCFA(m.revenue)}</p>
      </div>

      {/* Connect (integration) */}
      <button
        onClick={() => toast.info("Connexion en attente", {
          description: `La connexion à ${meta.label} nécessite vos identifiants ${meta.label}. En attendant, attribuez vos ventes à ce canal pour suivre les performances.`,
        })}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-3 text-sm font-semibold text-primary"
      >
        <Plug className="h-4 w-4" /> {meta.connectLabel}
      </button>

      {/* KPI grid */}
      <div className="grid grid-cols-2 gap-3">
        <Kpi icon={ShoppingBag} label="Commandes reçues" value={String(m.orders)} />
        <Kpi icon={TrendingUp} label="Revenu" value={fmtFCFA(m.revenue)} />
        <Kpi icon={Users} label="Clients acquis" value={String(m.customers)} />
        <Kpi icon={Target} label="Taux de conversion" value={m.conversionRate != null ? `${m.conversionRate}%` : "—"} />
      </div>

      {/* AI insights */}
      <Card className="rounded-2xl border-none bg-secondary/50 p-4 shadow-card">
        <p className="mb-2 flex items-center gap-1.5 font-display text-sm font-bold">
          <Sparkles className="h-4 w-4 text-gold" /> Insights IA
        </p>
        <ul className="space-y-1.5">
          {insights.map((t, i) => (
            <li key={i} className="flex gap-2 text-sm text-foreground">
              <span className="text-gold">•</span> {t}
            </li>
          ))}
        </ul>
      </Card>

      {/* Top products */}
      {m.topProducts.length > 0 && (
        <section className="space-y-2">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <Trophy className="h-4 w-4 text-gold" /> Produits performants
          </h2>
          <div className="space-y-2">
            {m.topProducts.map((p, i) => (
              <Card key={p.name} className="flex items-center gap-3 rounded-2xl border-none p-3 shadow-soft">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-secondary text-xs font-bold">{i + 1}</span>
                <div className="flex-1">
                  <p className="text-sm font-semibold">{p.name}</p>
                  <p className="text-[11px] text-muted-foreground">{p.units} unités vendues</p>
                </div>
                <p className="font-display text-sm font-extrabold text-primary">{fmtFCFA(p.revenue)}</p>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Campaign performance */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <Megaphone className="h-4 w-4 text-primary" /> Campagnes
          </h2>
          <Button size="sm" className="h-8 rounded-full" onClick={() => setGenOpen(true)}>
            <Wand2 className="h-3.5 w-3.5" /> Nouvelle
          </Button>
        </div>
        {m.campaigns.length === 0 ? (
          <p className="rounded-2xl bg-card p-4 text-center text-sm text-muted-foreground shadow-soft">
            Aucune campagne {meta.label}. Créez votre première campagne IA.
          </p>
        ) : (
          <div className="space-y-2">
            {m.campaigns.slice(0, 8).map((c) => {
              const conv = c.clicks > 0 ? Math.round((c.conversions / c.clicks) * 1000) / 10 : null;
              return (
                <Card key={c.id} className="rounded-2xl border-none p-3 shadow-soft">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold">{c.title ?? "Campagne"}</p>
                    <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                      {new Date(c.created_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}
                    </span>
                  </div>
                  {c.content && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{c.content}</p>}
                  <div className="mt-2 grid grid-cols-4 gap-1 text-center text-[10px]">
                    <CampStat label="Portée" value={c.reach} />
                    <CampStat label="Clics" value={c.clicks} />
                    <CampStat label="Ventes" value={c.conversions} />
                    <div className="rounded-lg bg-secondary/60 py-1">
                      <p className="font-display text-xs font-extrabold text-primary">{conv != null ? `${conv}%` : "—"}</p>
                      <p className="text-muted-foreground">Conv.</p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <CampaignGenerator channel={m.channel} open={genOpen} onClose={() => setGenOpen(false)} />
    </div>
  );
}

function Kpi({ icon: Icon, label, value }: { icon: typeof ShoppingBag; label: string; value: string }) {
  return (
    <Card className="rounded-2xl border-none p-3 shadow-soft">
      <div className="mb-1 grid h-8 w-8 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="h-4 w-4" /></div>
      <p className="font-display text-lg font-extrabold leading-tight">{value}</p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </Card>
  );
}

function CampStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-secondary/60 py-1">
      <p className="font-display text-xs font-extrabold">{value}</p>
      <p className="text-muted-foreground">{label}</p>
    </div>
  );
}

function CampaignGenerator({ channel, open, onClose }: { channel: ChannelId; open: boolean; onClose: () => void }) {
  const meta = CHANNELS.find((c) => c.id === channel)!;
  const { data: products = [] } = useProducts();
  const [productId, setProductId] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);

  const product = products.find((p) => p.id === productId) ?? products[0];

  const generate = async () => {
    if (!product) return;
    setLoading(true);
    setOutput("");
    try {
      const { data, error } = await supabase.functions.invoke("generate-marketing", {
        body: {
          channel,
          product_id: product.id,
          product_name: product.name,
          price: product.selling_price,
          description: product.description,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setOutput(data.content);
    } catch (e) {
      toast.error("Échec de génération", { description: (e as Error).message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl">
        <DialogHeader><DialogTitle className="font-display">Campagne {meta.label} IA</DialogTitle></DialogHeader>
        {products.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ajoutez d'abord un produit pour générer une campagne.</p>
        ) : (
          <div className="space-y-3">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {products.slice(0, 10).map((p) => (
                <button
                  key={p.id}
                  onClick={() => setProductId(p.id)}
                  className={cn(
                    "shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition",
                    (product?.id === p.id) ? "border-primary bg-secondary" : "bg-card text-muted-foreground",
                  )}
                >
                  {p.name.split(" ").slice(0, 2).join(" ")}
                </button>
              ))}
            </div>
            <Button onClick={generate} disabled={loading} className="w-full rounded-full">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              {loading ? "Génération…" : `Générer le contenu ${meta.label}`}
            </Button>
            {output && (
              <Card className="rounded-2xl border-none p-4 shadow-card">
                <p className="whitespace-pre-wrap text-sm">{output}</p>
                <div className="mt-3 flex gap-2">
                  <Button variant="secondary" size="sm" className="rounded-full"
                    onClick={() => { navigator.clipboard?.writeText(output); toast.success("Copié"); }}>
                    <Copy className="h-3.5 w-3.5" /> Copier
                  </Button>
                  <Button size="sm" className="rounded-full"
                    onClick={() => { navigator.clipboard?.writeText(output); toast.success("Prêt à publier", { description: `Collez ce contenu dans ${meta.label}.` }); }}>
                    <Send className="h-3.5 w-3.5" /> Publier sur {meta.label}
                  </Button>
                </div>
              </Card>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
