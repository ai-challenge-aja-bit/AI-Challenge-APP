import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Phone, MessageCircle, Crown, Heart, Clock, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { customers, fmt, type Customer } from "@/lib/data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/customers")({
  head: () => ({ meta: [{ title: "Clients — FÈRÈ_SÔ" }] }),
  component: CustomersPage,
});

const segments = ["Tous", "VIP", "Loyal", "Inactive", "New"] as const;

const segMeta: Record<Customer["segment"], { cls: string; icon: typeof Crown }> = {
  VIP: { cls: "bg-gold/20 text-gold-foreground", icon: Crown },
  Loyal: { cls: "bg-primary/15 text-primary", icon: Heart },
  Inactive: { cls: "bg-muted text-muted-foreground", icon: Clock },
  New: { cls: "bg-accent text-accent-foreground", icon: Sparkles },
};

function CustomersPage() {
  const [seg, setSeg] = useState<(typeof segments)[number]>("Tous");
  const list = seg === "Tous" ? customers : customers.filter((c) => c.segment === seg);

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold">Clients</h1>

      {/* AI insight */}
      <Card className="rounded-2xl border-none bg-gradient-to-br from-card to-secondary/40 p-4 shadow-soft">
        <div className="flex items-start gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-brand text-primary-foreground">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <p className="text-xs text-muted-foreground">
            <span className="font-bold text-foreground">L'IA a identifié</span> 2 clients VIP et 1 client inactif.
            Relancez Ibrahim Coulibaly avec une offre personnalisée pour le réactiver.
          </p>
        </div>
      </Card>

      {/* Segment filter */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {segments.map((s) => (
          <button
            key={s}
            onClick={() => setSeg(s)}
            className={cn(
              "whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition",
              seg === s ? "border-transparent bg-gradient-brand text-primary-foreground" : "bg-card text-muted-foreground",
            )}
          >
            {s}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {list.map((c) => {
          const meta = segMeta[c.segment];
          const Icon = meta.icon;
          return (
            <Card key={c.id} className="rounded-2xl border-none p-3 shadow-soft">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={c.avatar} alt={c.name} />
                  <AvatarFallback>{c.name[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold">{c.name}</p>
                    <Badge className={cn("rounded-full border-none text-[10px]", meta.cls)}>
                      <Icon className="mr-0.5 h-2.5 w-2.5" /> {c.segment}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{c.phone}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {c.orders} commandes · {fmt(c.totalSpent)} · {c.lastOrder}
                  </p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <a href={`tel:${c.phone}`} className="grid h-8 w-8 place-items-center rounded-lg bg-secondary text-primary">
                    <Phone className="h-4 w-4" />
                  </a>
                  <button className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
                    <MessageCircle className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
