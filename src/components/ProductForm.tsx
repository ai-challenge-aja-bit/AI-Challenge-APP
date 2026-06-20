import { useState } from "react";
import { Loader2, Upload, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { DialogFooter } from "@/components/ui/dialog";
import { uploadMedia, type ProductRow } from "@/lib/db";
import { useCreateProduct, useUpdateProduct } from "@/hooks/use-data";

interface Props {
  product?: ProductRow;
  onDone: () => void;
}

export function ProductForm({ product, onDone }: Props) {
  const create = useCreateProduct();
  const update = useUpdateProduct();
  const editing = !!product;

  const [form, setForm] = useState({
    name: product?.name ?? "",
    description: product?.description ?? "",
    category: product?.category ?? "",
    sku: product?.sku ?? "",
    barcode: product?.barcode ?? "",
    selling_price: product?.selling_price ?? 0,
    cost_price: product?.cost_price ?? 0,
    quantity: product?.quantity ?? 0,
    low_stock_threshold: product?.low_stock_threshold ?? 5,
    image_url: product?.image_url ?? "",
    best_seller: product?.best_seller ?? false,
    new_arrival: product?.new_arrival ?? false,
    promo: product?.promo ?? null as number | null,
  });
  const [uploading, setUploading] = useState(false);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const onImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadMedia(file, "products");
      set("image_url", url);
      toast.success("Image téléversée");
    } catch (err) {
      toast.error("Échec du téléversement", { description: (err as Error).message });
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...form, promo: form.promo || null };
    if (editing) {
      await update.mutateAsync({ id: product!.id, input: payload });
    } else {
      await create.mutateAsync(payload);
    }
    onDone();
  };

  const busy = create.isPending || update.isPending;

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <Label className="text-xs">Nom du produit</Label>
        <Input
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="Riz parfumé 25kg"
          className="mt-1 rounded-xl"
          required
        />
      </div>
      <div>
        <Label className="text-xs">Description</Label>
        <Textarea
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="Décrivez votre produit"
          className="mt-1 rounded-xl"
          rows={2}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Catégorie" value={form.category} onChange={(v) => set("category", v)} placeholder="Céréales" />
        <Field label="SKU" value={form.sku} onChange={(v) => set("sku", v)} placeholder="RIZ-25" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Prix de vente" type="number" value={String(form.selling_price)} onChange={(v) => set("selling_price", Number(v))} />
        <Field label="Prix de revient" type="number" value={String(form.cost_price)} onChange={(v) => set("cost_price", Number(v))} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Quantité" type="number" value={String(form.quantity)} onChange={(v) => set("quantity", Number(v))} />
        <Field label="Seuil stock faible" type="number" value={String(form.low_stock_threshold)} onChange={(v) => set("low_stock_threshold", Number(v))} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Code-barres" value={form.barcode} onChange={(v) => set("barcode", v)} placeholder="6001240010012" />
        <Field label="Promo (%)" type="number" value={form.promo != null ? String(form.promo) : ""} onChange={(v) => set("promo", v ? Number(v) : null)} />
      </div>

      <div>
        <Label className="text-xs">Image</Label>
        <div className="mt-1 flex items-center gap-3">
          {form.image_url ? (
            <img src={form.image_url} alt="" className="h-14 w-14 rounded-xl object-cover" />
          ) : (
            <div className="grid h-14 w-14 place-items-center rounded-xl bg-secondary text-muted-foreground">
              <Upload className="h-5 w-5" />
            </div>
          )}
          <label className="flex-1">
            <input type="file" accept="image/*" onChange={onImage} className="hidden" />
            <span className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border bg-card px-3 py-2 text-xs font-semibold">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {form.image_url ? "Changer l'image" : "Téléverser une image"}
            </span>
          </label>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl bg-secondary px-3 py-2">
        <span className="text-xs font-semibold">Meilleure vente</span>
        <Switch checked={form.best_seller} onCheckedChange={(v) => set("best_seller", v)} />
      </div>
      <div className="flex items-center justify-between rounded-xl bg-secondary px-3 py-2">
        <span className="text-xs font-semibold">Nouveauté</span>
        <Switch checked={form.new_arrival} onCheckedChange={(v) => set("new_arrival", v)} />
      </div>

      {!editing && (
        <div className="flex items-center gap-2 rounded-xl bg-gold/15 p-3 text-xs">
          <Sparkles className="h-4 w-4 text-gold" />
          Générez une vidéo promo IA après l'enregistrement.
        </div>
      )}

      <DialogFooter>
        <Button type="submit" disabled={busy || uploading} className="w-full rounded-full">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {editing ? "Enregistrer les modifications" : "Enregistrer le produit"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 rounded-xl"
      />
    </div>
  );
}
