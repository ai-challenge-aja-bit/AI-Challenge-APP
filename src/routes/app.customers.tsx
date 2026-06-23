import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Phone, MessageCircle, Crown, Heart, Clock, Sparkles, Plus, Trash2, Users, Search } from "lucide-react";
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
import { fmtFCFA, type CustomerRow } from "@/lib/db";
import { useCustomers, useCreateCustomer, useDeleteCustomer } from "@/hooks/use-data";
import { customerCategories, vipThreshold, type CustomerCat } from "@/lib/analytics";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/customers")({
  head: () => ({ meta: [{ title: "Clients — FÈRÈ_SÔ" }] }),
  component: CustomersPage,
});

type Filter = "Tous" | CustomerCat;
const filters: Filter[] = ["Tous", "VIP", "Loyal", "New", "Inactive"];
const catMeta: Record<CustomerCat, { label: string; cls: string; icon: typeof Crown }> = {
  VIP: { label: "VIP", cls: "bg-gold/20 text-gold-foreground", icon: Crown },
  Loyal: { label: "Fidèle", cls: "bg-primary/15 text-primary", icon: Heart },
  New: { label: "Nouveau", cls: "bg-accent text-accent-foreground", icon: Sparkles },
  Inactive: { label: "Inactif", cls: "bg-muted text-muted-foreground", icon: Clock },
};
const filterLabel: Record<Filter, string> = {
  Tous: "Tous", VIP: "VIP", Loyal: "Fidèles", New: "Nouveaux", Inactive: "Inactifs",
};

function CustomersPage() {
  const { data: customers = [], isLoading } = useCustomers();
  const create = useCreateCustomer();
  const del = useDeleteCustomer();

  const [filter, setFilter] = useState<Filter>("Tous");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", gender: "", location: "" });

  const vipMin = useMemo(() => vipThreshold(customers), [customers]);

  // Attach AI categories to each customer.
  const enriched = useMemo(
    () => customers.map((c) => ({ c, cats: customerCategories(c, vipMin) })),
    [customers, vipMin],
  );

  const counts = useMemo(() => {
    const base: Record<Filter, number> = { Tous: customers.length, VIP: 0, Loyal: 0, New: 0, Inactive: 0 };
    for (const { cats } of enriched) for (const cat of cats) base[cat]++;
    return base;
  }, [enriched, customers.length]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter(({ c, cats }) => {
      const matchFilter = filter === "Tous" || cats.includes(filter as CustomerCat);
      const matchQuery = !q || c.name.toLowerCase().includes(q) || (c.phone ?? "").toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });
  }, [enriched, filter, query]);

  const totalSpent = customers.reduce((a, c) => a + c.total_spent, 0);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await create.mutateAsync({
      name: form.name,
      phone: form.phone || null,
      gender: form.gender || null,
      location: form.location || null,
    } as Partial<CustomerRow>);
    setForm({ name: "", phone: "", gender: "", location: "" });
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
              <div><Label className="text-xs">Nom complet</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 rounded-xl" required /></div>
              <div><Label className="text-xs">Téléphone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 rounded-xl" inputMode="tel" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label className="text-xs">Genre (opt.)</Label><Input value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="mt-1 rounded-xl" placeholder="H / F" /></div>
                <div><Label className="text-xs">Localité (opt.)</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="mt-1 rounded-xl" /></div>
              </div>
              <DialogFooter><Button type="submit" disabled={create.isPending} className="w-full rounded-full">Enregistrer</Button></DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <Card className="rounded-2xl border-none bg-gradient-brand p-4 text-primary-foreground shadow-card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs opacity-80">Total clients</p>
            <p className="font-display text-2xl font-extrabold">{customers.length}</p>
          </div>
          <div className="text-right">
            <p className="text-xs opacity-80">Chiffre cumulé</p>
            <p className="font-display text-2xl font-extrabold">{fmtFCFA(totalSpent)}</p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-4 gap-2">
        {(["VIP", "Loyal", "New", "Inactive"] as CustomerCat[]).map((cat) => {
          const M = catMeta[cat];
          const Icon = M.icon;
          return (
            <Card key={cat} className="flex flex-col items-center gap-0.5 rounded-2xl border-none bg-secondary/40 p-2 shadow-none">
              <Icon className="h-4 w-4 text-primary" />
              <p className="font-display text-base font-extrabold">{counts[cat]}</p>
              <p className="text-[9px] text-muted-foreground">{M.label}</p>
            </Card>
          );
        })}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher par nom ou téléphone…" className="rounded-full pl-9" />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {filters.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={cn(
              "whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition",
              filter === s ? "border-transparent bg-gradient-brand text-primary-foreground" : "bg-card text-muted-foreground",
            )}
          >
            {filterLabel[s]} ({counts[s]})
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
      ) : list.length === 0 ? (
        <div className="py-10 text-center text-sm text-muted-foreground">
          <Users className="mx-auto mb-2 h-8 w-8 opacity-40" />
          {customers.length === 0 ? "Aucun client. Ils s'ajoutent automatiquement à chaque vente." : "Aucun client trouvé."}
        </div>
      ) : (
        <div className="space-y-2">
          {list.map(({ c, cats }) => (
            <Card key={c.id} className="rounded-2xl border-none p-3 shadow-soft">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                  {c.avatar_url && <AvatarImage src={c.avatar_url} alt={c.name} />}
                  <AvatarFallback>{c.name[0]?.toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-bold">{c.name}</p>
                    {cats.map((cat) => {
                      const M = catMeta[cat];
                      const Icon = M.icon;
                      return (
                        <Badge key={cat} className={cn("rounded-full border-none text-[9px]", M.cls)}>
                          <Icon className="mr-0.5 h-2.5 w-2.5" /> {M.label}
                        </Badge>
                      );
                    })}
                  </div>
                  <p className="text-xs text-muted-foreground">{c.phone ?? "—"}{c.location ? ` · ${c.location}` : ""}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {c.orders_count} achat(s) · {fmtFCFA(c.total_spent)}
                    {c.last_order && ` · dernier ${new Date(c.last_order).toLocaleDateString("fr-FR")}`}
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
          ))}
        </div>
      )}
    </div>
  );
}
