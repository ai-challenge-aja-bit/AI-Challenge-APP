import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Facebook, MessageCircle, Smartphone, FileText, Sparkles, Copy, Wand2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { fmtFCFA } from "@/lib/db";
import { useProducts } from "@/hooks/use-data";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/app/marketing")({
  head: () => ({ meta: [{ title: "Marketing IA — FÈRÈ_SÔ" }] }),
  component: MarketingPage,
});

const channels = [
  { id: "facebook", label: "Post Facebook", icon: Facebook },
  { id: "whatsapp", label: "Campagne WhatsApp", icon: MessageCircle },
  { id: "sms", label: "Campagne SMS", icon: Smartphone },
  { id: "desc", label: "Description produit", icon: FileText },
] as const;

function MarketingPage() {
  const { data: products = [], isLoading } = useProducts();
  const [channel, setChannel] = useState<(typeof channels)[number]["id"]>("facebook");
  const [productId, setProductId] = useState<string>("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!productId && products.length) setProductId(products[0].id);
  }, [products, productId]);

  const product = products.find((p) => p.id === productId);

  const generate = async () => {
    if (!product) return;
    setLoading(true);
    setOutput("");
    try {
      const { data, error } = await supabase.functions.invoke("generate-marketing", {
        body: { channel, product_name: product.name, price: product.selling_price, description: product.description },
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
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h1 className="font-display text-2xl font-extrabold">Marketing IA</h1>
        <Sparkles className="h-5 w-5 text-gold" />
      </div>
      <p className="text-sm text-muted-foreground">Générez du contenu marketing avec l'IA.</p>

      <div className="grid grid-cols-2 gap-2">
        {channels.map((c) => {
          const Icon = c.icon;
          const active = channel === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setChannel(c.id)}
              className={cn(
                "flex items-center gap-2 rounded-2xl border p-3 text-left text-sm font-semibold transition",
                active ? "border-transparent bg-gradient-brand text-primary-foreground shadow-soft" : "bg-card text-foreground",
              )}
            >
              <Icon className="h-4 w-4" /> {c.label}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <Skeleton className="h-10 rounded-full" />
      ) : products.length === 0 ? (
        <p className="text-sm text-muted-foreground">Ajoutez d'abord un produit pour générer du contenu.</p>
      ) : (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {products.slice(0, 8).map((p) => (
            <button
              key={p.id}
              onClick={() => setProductId(p.id)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-xs font-semibold transition",
                productId === p.id ? "border-primary bg-secondary" : "bg-card text-muted-foreground",
              )}
            >
              {p.image_url ? (
                <img src={p.image_url} alt={p.name} className="h-6 w-6 rounded-full object-cover" />
              ) : (
                <span className="grid h-6 w-6 place-items-center rounded-full bg-secondary text-[10px]">{p.name[0]}</span>
              )}
              {p.name.split(" ").slice(0, 2).join(" ")}
            </button>
          ))}
        </div>
      )}

      {product && <p className="text-xs text-muted-foreground">Sélectionné : <span className="font-semibold text-foreground">{product.name}</span> · {fmtFCFA(product.selling_price)}</p>}

      <Button onClick={generate} disabled={loading || !product} className="w-full rounded-full">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
        {loading ? "Génération…" : "Générer le contenu"}
      </Button>

      {output && (
        <Card className="rounded-2xl border-none p-4 shadow-card">
          <p className="whitespace-pre-wrap text-sm">{output}</p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-3 rounded-full"
            onClick={() => {
              navigator.clipboard?.writeText(output);
              toast.success("Copié dans le presse-papier");
            }}
          >
            <Copy className="h-3.5 w-3.5" /> Copier
          </Button>
        </Card>
      )}
    </div>
  );
}
