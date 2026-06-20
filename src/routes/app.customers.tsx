import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Phone, MessageCircle, Crown, Heart, Clock, Sparkles, Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { fmtFCFA } from "@/lib/db";
import { useCustomers, useCreateCustomer, useDeleteCustomer } from "@/hooks/use-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/customers")({
  head: () => ({ meta: [{ title: "Clients — FÈRÈ_SÔ" }] }),
  component: CustomersPage,
});

const segments = ["Tous", "VIP", "Loyal", "Inactive", "New"] as const;
const segMeta: Record<string, { cls: string; icon: typeof Crown }> = {
  VIP: { cls: "bg-gold/20 text-gold-foreground", icon: Crown },
  Loyal: { cls: "bg-primary/15 text-primary", icon: Heart },
  Inactive: { cls: "bg-muted text-muted-foreground", icon: Clock },
  New: { cls: "bg-accent text-accent-foreground", icon: Sparkles },
};

function CustomersPage() {
  const { data: customers = [], isLoading } = useCustomers();
  const create = useCreateCustomer();
  const del = useDeleteCustomer();

  const [seg, setSeg] = useState<(typeof segments)[number]>("Tous");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", segment: "New" });

  const list = useMemo(
    () => (seg === "Tous" ? customers : customers.filter((c) => c.segment === seg)),
    [customers, seg],
  );

  const vip = customers.filter((c) => c.segment === "VIP").length;
  const inactive = customers.filter((c) => c.segment === "Inactive").length;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await create.mutateAsync(form);
    setForm({ name: "", phone: "", email: "", segment: "New" });
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold">Clients</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-full"><Plus className="h-4 w-4" /> Ajouter</Button>
          </DialogTrigger>
          <DialogContent className="rounded-3xl">
            <DialogHeader><DialogTitle className="font-display">Nouveau client</DialogTitle></DialogHeader>
            <form onSubmit={submit} className="space-y-3">
              <div><Label className="text-xs">Nom</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 rounded-xl" required /></div>
              <div><Label className="text-xs">Téléphone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 rounded-xl" /></div>
              <div><Label className="text-xs">Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 rounded-xl" /></div>
              <DialogFooter><Button type="submit" disabled={create.isPending} className="w-full rounded-full">Enregistrer</Button></DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="rounded-2xl border-none bg-gradient-to-br from-card to-secondary/40 p-4 shadow-soft">
        <div className="flex items-start gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-brand text-primary-foreground">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <p className="text-xs text-muted-foreground">
            <span className="font-bold text-foreground">Analyse IA :</span> {customers.length} clients · {vip} VIP · {inactive} inactif(s).
            {inactive > 0 && " Relancez vos clients inactifs avec une offre personnalisée pour les réactiver."}
          </p>
        </div>
      </Card>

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

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
      ) : list.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          {customers.length === 0 ? "Aucun client. Ajoutez votre premier client." : "Aucun client dans ce segment."}
        </p>
      ) : (
        <div className="space-y-2">
          {list.map((c) => {
            const meta = segMeta[c.segment] ?? segMeta.New;
            const Icon = meta.icon;
            return (
              <Card key={c.id} className="rounded-2xl border-none p-3 shadow-soft">
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12">
                    {c.avatar_url && <AvatarImage src={c.avatar_url} alt={c.name} />}
                    <AvatarFallback>{c.name[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold">{c.name}</p>
                      <Badge className={cn("rounded-full border-none text-[10px]", meta.cls)}>
                        <Icon className="mr-0.5 h-2.5 w-2.5" /> {c.segment}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{c.phone ?? "—"}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {c.orders_count} commandes · {fmtFCFA(c.total_spent)}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {c.phone && (
                      <a href={`tel:${c.phone}`} className="grid h-8 w-8 place-items-center rounded-lg bg-secondary text-primary"><Phone className="h-4 w-4" /></a>
                    )}
                    {c.phone && (
                      <a href={`https://wa.me/${c.phone.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer" className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary"><MessageCircle className="h-4 w-4" /></a>
                    )}
                    <button onClick={() => del.mutate(c.id)} className="grid h-8 w-8 place-items-center rounded-lg bg-destructive/10 text-destructive"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
