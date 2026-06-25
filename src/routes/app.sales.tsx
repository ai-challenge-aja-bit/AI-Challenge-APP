import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Plus, Search, Mic, Loader2, Banknote, Smartphone, CreditCard, HandCoins,
  Zap, Receipt, User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fmtFCFA, type ProductRow } from "@/lib/db";
import { useProducts, useOrders, useSalesHistory, useRegisterSale } from "@/hooks/use-data";
import { useSpeechToText, speak } from "@/hooks/use-voice";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { SalesCenter } from "@/components/SalesCenter";

export const Route = createFileRoute("/app/sales")({
  head: () => ({ meta: [{ title: "Ventes — FÈRÈ_SÔ" }] }),
  component: SalesPage,
});

const PAYMENTS = [
  { value: "cash", label: "Espèces", icon: Banknote },
  { value: "mobile_money", label: "Mobile Money", icon: Smartphone },
  { value: "card", label: "Carte", icon: CreditCard },
  { value: "credit", label: "Crédit", icon: HandCoins },
] as const;

const SALE_CHANNELS = [
  { value: "mobile", label: "Boutique" },
  { value: "facebook", label: "Facebook" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "sms", label: "SMS" },
  { value: "web", label: "Web" },
] as const;

function SalesPage() {
  const { lang } = useI18n();
  const { data: products = [], isLoading } = useProducts();
  const { data: orders = [] } = useOrders();
  const { data: sales = [] } = useSalesHistory(90);
  const register = useRegisterSale();
  const qc = useQueryClient();

  const [query, setQuery] = useState("");
  const [active, setActive] = useState<ProductRow | null>(null);
  const [qty, setQty] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [payment, setPayment] = useState("cash");
  const [saleChannel, setSaleChannel] = useState("mobile");
  const [voiceBusy, setVoiceBusy] = useState(false);

  // Frequent products: most sold in last 90 days, fallback to all products.
  const frequent = useMemo(() => {
    const sold: Record<string, number> = {};
    for (const s of sales) if (s.product_id) sold[s.product_id] = (sold[s.product_id] ?? 0) + s.quantity;
    const ranked = [...products].sort((a, b) => (sold[b.id] ?? 0) - (sold[a.id] ?? 0));
    return ranked.filter((p) => p.quantity > 0).slice(0, 6);
  }, [products, sales]);

  const filtered = query
    ? products.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
    : products;

  const todaySales = useMemo(() => {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    return orders.filter((o) => o.channel === "sale" && new Date(o.created_at) >= start);
  }, [orders]);
  const todayTotal = todaySales.reduce((a, o) => a + Number(o.total), 0);

  const openSale = (p: ProductRow) => {
    setActive(p);
    setQty("1");
    setUnitPrice(String(p.selling_price));
    setCustName("");
    setCustPhone("");
    setPayment("cash");
    setSaleChannel("mobile");
  };

  const total = active ? (Number(unitPrice) || 0) * (Number(qty) || 0) : 0;

  const submit = async () => {
    if (!active) return;
    const n = Number(qty);
    if (!n || n <= 0) return toast.error("Quantité invalide");
    if (n > active.quantity) return toast.error("Stock insuffisant", { description: `${active.quantity} disponibles` });
    try {
      const r = await register.mutateAsync({
        product_id: active.id,
        quantity: n,
        unit_price: Number(unitPrice) || active.selling_price,
        customer_name: custName || null,
        customer_phone: custPhone || null,
        payment_method: payment,
        source: saleChannel,
      });
      toast.success("Vente enregistrée ✅", { description: `${r.quantity} × ${active.name} · ${fmtFCFA(r.total)}` });
      setActive(null);
    } catch { /* handled by hook */ }
  };

  // Full voice sale: routed through the copilot which finds product, registers sale, updates stock & customer.
  const handleVoiceSale = async (transcript: string) => {
    setVoiceBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-copilot", {
        body: { message: transcript, lang },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      const reply = data?.reply ?? "Vente traitée.";
      toast.success("Vente vocale 🎙️", { description: reply });
      speak(reply, lang);
      qc.invalidateQueries();
    } catch (e) {
      toast.error("Échec", { description: (e as Error).message });
    } finally {
      setVoiceBusy(false);
    }
  };

  const { listening, supported, start } = useSpeechToText(handleVoiceSale, lang);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Centre des ventes</h1>
        <p className="text-xs text-muted-foreground">Ventes mobile &amp; web unifiées</p>
      </div>

      <Tabs defaultValue="new">
        <TabsList className="grid w-full grid-cols-2 rounded-full">
          <TabsTrigger value="new" className="rounded-full">Nouvelle vente</TabsTrigger>
          <TabsTrigger value="center" className="rounded-full">Toutes les ventes</TabsTrigger>
        </TabsList>

        <TabsContent value="new" className="mt-4 space-y-5">
      {/* Today summary */}
      <Card className="rounded-2xl border-none bg-gradient-brand p-4 text-primary-foreground shadow-card">

        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs opacity-80">Ventes du jour</p>
            <p className="font-display text-2xl font-extrabold">{fmtFCFA(todayTotal)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs opacity-80">Transactions</p>
            <p className="font-display text-2xl font-extrabold">{todaySales.length}</p>
          </div>
        </div>
      </Card>

      {/* Voice sale */}
      <button
        onClick={() => (supported ? start() : toast.error("Reconnaissance vocale non supportée"))}
        disabled={voiceBusy}
        className={cn(
          "flex w-full items-center justify-center gap-3 rounded-2xl p-4 text-base font-bold shadow-gold transition active:scale-[0.98]",
          listening ? "animate-mic-pulse bg-gradient-brand text-primary-foreground" : "bg-gradient-gold text-gold-foreground",
        )}
      >
        {voiceBusy ? <Loader2 className="h-6 w-6 animate-spin" /> : <Mic className="h-6 w-6" />}
        {listening ? "À l'écoute… parlez" : voiceBusy ? "Traitement…" : "Vente vocale — « J'ai vendu 3 sacs de riz »"}
      </button>

      {/* Quick sale */}
      {frequent.length > 0 && (
        <section className="space-y-2">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <Zap className="h-4 w-4 text-gold" /> Ventes rapides
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {frequent.map((p) => (
              <button
                key={p.id}
                onClick={() => openSale(p)}
                className="flex flex-col items-start gap-1 rounded-2xl border-none bg-card p-3 text-left shadow-soft transition active:scale-95"
              >
                <span className="line-clamp-1 text-sm font-bold">{p.name}</span>
                <span className="font-display text-base font-extrabold text-primary">{fmtFCFA(p.selling_price)}</span>
                <span className="text-[11px] text-muted-foreground">{p.quantity} en stock</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* All products picker */}
      <section className="space-y-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un produit à vendre…"
            className="rounded-full pl-9"
          />
        </div>
        {isLoading ? (
          <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-2xl" />)}</div>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Aucun produit. Ajoutez d'abord vos produits.</p>
        ) : (
          <div className="space-y-2">
            {filtered.map((p) => (
              <Card key={p.id} className="flex items-center gap-3 rounded-2xl border-none p-3 shadow-soft">
                <div className="flex-1">
                  <p className="text-sm font-semibold">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{fmtFCFA(p.selling_price)} · {p.quantity} en stock</p>
                </div>
                <Button size="sm" className="h-9 rounded-full" disabled={p.quantity <= 0} onClick={() => openSale(p)}>
                  <Plus className="h-4 w-4" /> Vendre
                </Button>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Recent sales today */}
      {todaySales.length > 0 && (
        <section className="space-y-2">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <Receipt className="h-4 w-4 text-primary" /> Ventes récentes
          </h2>
          <div className="space-y-2">
            {todaySales.slice(0, 8).map((o) => (
              <Card key={o.id} className="flex items-center gap-3 rounded-2xl border-none p-3 shadow-soft">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary"><Receipt className="h-4 w-4" /></div>
                <div className="flex-1">
                  <p className="text-sm font-semibold">{o.customer_name || "Client de passage"}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {new Date(o.created_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                    {o.payment_method && ` · ${PAYMENTS.find((x) => x.value === o.payment_method)?.label ?? o.payment_method}`}
                  </p>
                </div>
                <p className="font-display text-sm font-extrabold text-primary">{fmtFCFA(Number(o.total))}</p>
              </Card>
            ))}
          </div>
        </section>
      )}
        </TabsContent>

        <TabsContent value="center" className="mt-4">
          <SalesCenter />
        </TabsContent>
      </Tabs>

      {/* Sale dialog */}

      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl">
          <DialogHeader><DialogTitle className="font-display">Vendre {active?.name}</DialogTitle></DialogHeader>
          {active && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Quantité</Label>
                  <Input type="number" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} className="mt-1 h-12 rounded-xl text-lg" />
                  <p className="mt-1 text-[11px] text-muted-foreground">{active.quantity} en stock</p>
                </div>
                <div>
                  <Label className="text-xs">Prix unitaire</Label>
                  <Input type="number" inputMode="numeric" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} className="mt-1 h-12 rounded-xl text-lg" />
                </div>
              </div>

              <div>
                <Label className="text-xs">Moyen de paiement</Label>
                <div className="mt-1 grid grid-cols-4 gap-2">
                  {PAYMENTS.map((p) => {
                    const Icon = p.icon;
                    return (
                      <button
                        key={p.value}
                        onClick={() => setPayment(p.value)}
                        className={cn(
                          "flex flex-col items-center gap-1 rounded-xl border p-2 text-[10px] font-semibold transition",
                          payment === p.value ? "border-transparent bg-gradient-brand text-primary-foreground" : "bg-card text-muted-foreground",
                        )}
                      >
                        <Icon className="h-4 w-4" /> {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <Label className="text-xs">Canal de vente</Label>
                <div className="mt-1 flex flex-wrap gap-2">
                  {SALE_CHANNELS.map((c) => (
                    <button
                      key={c.value}
                      onClick={() => setSaleChannel(c.value)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                        saleChannel === c.value ? "border-transparent bg-gradient-brand text-primary-foreground" : "bg-card text-muted-foreground",
                      )}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-secondary/60 p-3">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  <UserIcon className="h-3.5 w-3.5" /> Client (optionnel — enregistré automatiquement)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Input value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="Nom" className="rounded-xl" />
                  <Input value={custPhone} onChange={(e) => setCustPhone(e.target.value)} placeholder="Téléphone" className="rounded-xl" inputMode="tel" />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-primary/10 p-3 font-display font-extrabold">
                <span>Total</span>
                <span className="text-lg text-primary">{fmtFCFA(total)}</span>
              </div>

              <Button onClick={submit} disabled={register.isPending} className="h-12 w-full rounded-full text-base">
                {register.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Enregistrer la vente
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
