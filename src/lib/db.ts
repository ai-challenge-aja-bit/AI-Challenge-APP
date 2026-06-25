import { supabase } from "@/integrations/supabase/client";

// ---------- Row types (match DB schema, snake_case) ----------
export interface ProductRow {
  id: string;
  owner_id: string;
  name: string;
  category: string | null;
  description: string | null;
  selling_price: number;
  cost_price: number;
  quantity: number;
  low_stock_threshold: number;
  sku: string | null;
  barcode: string | null;
  image_url: string | null;
  video_url: string | null;
  thumbnail_url: string | null;
  best_seller: boolean;
  new_arrival: boolean;
  promo: number | null;
  classification: string | null;
  origin: string;
  created_at: string;
  updated_at: string;
}

export interface ServiceRow {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  price: number;
  duration: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerRow {
  id: string;
  owner_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  gender: string | null;
  location: string | null;
  segment: string;
  total_spent: number;
  orders_count: number;
  last_order: string | null;
  avatar_url: string | null;
  origin: string;
  created_at: string;
  updated_at: string;
}

export interface OrderRow {
  id: string;
  owner_id: string;
  customer_id: string | null;
  customer_name: string | null;
  status: string;
  channel: string;
  payment_method: string | null;
  source: string;
  total: number;
  created_at: string;
  updated_at: string;
}

export interface InventoryTxRow {
  id: string;
  owner_id: string;
  product_id: string;
  type: string;
  quantity_change: number;
  reason: string | null;
  balance_after: number | null;
  created_at: string;
}

export interface SceneRow {
  caption: string;
  image_prompt?: string;
  image_url: string | null;
  duration: number;
}

export interface PromoMessage {
  channel: string;
  text: string;
}

export interface GeneratedVideoRow {
  id: string;
  owner_id: string;
  product_id: string | null;
  title: string | null;
  prompt: string | null;
  script: string | null;
  voiceover_text: string | null;
  strategy: string | null;
  captions: string[] | null;
  scenes: SceneRow[] | null;
  promo_messages: PromoMessage[] | null;
  video_url: string | null;
  thumbnail_url: string | null;
  status: string;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  owner_id: string;
  title: string;
  body: string | null;
  type: string;
  read: boolean;
  created_at: string;
}

export const fmtFCFA = (n: number) => `${Math.round(n).toLocaleString("fr-FR")} FCFA`;

async function uid() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Non authentifié");
  return data.user.id;
}

const MEDIA_BUCKET = "product-media";
const SIGNED_TTL = 60 * 60 * 24 * 365 * 5; // ~5 years

/** Uploads a file to private storage and returns a long-lived signed URL. */
export async function uploadMedia(file: File, folder: string): Promise<string> {
  const owner = await uid();
  const safe = file.name.replace(/[^a-zA-Z0-9.]/g, "_");
  const path = `${owner}/${folder}/${Date.now()}-${safe}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file);
  if (error) throw error;
  const { data, error: sErr } = await supabase.storage
    .from(MEDIA_BUCKET)
    .createSignedUrl(path, SIGNED_TTL);
  if (sErr) throw sErr;
  return data.signedUrl;
}

// ============ PRODUCTS ============
export const productsApi = {
  async list(): Promise<ProductRow[]> {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
  async create(input: Partial<ProductRow>): Promise<ProductRow> {
    const owner_id = await uid();
    const { data, error } = await supabase
      .from("products")
      .insert({ ...input, owner_id } as never)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
  async update(id: string, input: Partial<ProductRow>): Promise<ProductRow> {
    const { data, error } = await supabase
      .from("products")
      .update(input as never)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
  async remove(id: string): Promise<void> {
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) throw error;
  },
};

// ============ SERVICES ============
export const servicesApi = {
  async list(): Promise<ServiceRow[]> {
    const { data, error } = await supabase
      .from("services")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
  async create(input: Partial<ServiceRow>): Promise<ServiceRow> {
    const owner_id = await uid();
    const { data, error } = await supabase
      .from("services")
      .insert({ ...input, owner_id } as never)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
  async update(id: string, input: Partial<ServiceRow>): Promise<ServiceRow> {
    const { data, error } = await supabase
      .from("services")
      .update(input as never)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
  async remove(id: string): Promise<void> {
    const { error } = await supabase.from("services").delete().eq("id", id);
    if (error) throw error;
  },
};

// ============ INVENTORY ============
export const inventoryApi = {
  async transactions(productId?: string): Promise<InventoryTxRow[]> {
    let q = supabase
      .from("inventory_transactions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (productId) q = q.eq("product_id", productId);
    const { data, error } = await q;
    if (error) throw error;
    return data ?? [];
  },
  /** Records a stock movement; DB trigger updates product.quantity automatically. */
  async move(input: {
    product_id: string;
    quantity_change: number;
    type: string;
    reason?: string;
  }): Promise<InventoryTxRow> {
    const owner_id = await uid();
    const { data, error } = await supabase
      .from("inventory_transactions")
      .insert({ ...input, owner_id } as never)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};

// ============ CUSTOMERS ============
export const customersApi = {
  async list(): Promise<CustomerRow[]> {
    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .order("total_spent", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
  async create(input: Partial<CustomerRow>): Promise<CustomerRow> {
    const owner_id = await uid();
    const { data, error } = await supabase
      .from("customers")
      .insert({ ...input, owner_id } as never)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
  async update(id: string, input: Partial<CustomerRow>): Promise<CustomerRow> {
    const { data, error } = await supabase
      .from("customers")
      .update(input as never)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
  async remove(id: string): Promise<void> {
    const { error } = await supabase.from("customers").delete().eq("id", id);
    if (error) throw error;
  },
};

// ============ ORDERS ============
export interface OrderItemInput {
  product_id: string | null;
  name: string;
  quantity: number;
  unit_price: number;
}

export const ordersApi = {
  async list(): Promise<OrderRow[]> {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
  /** Creates an order + items, records sales and decrements stock. */
  async create(input: {
    customer_id?: string | null;
    customer_name?: string | null;
    channel?: string;
    items: OrderItemInput[];
  }): Promise<OrderRow> {
    const owner_id = await uid();
    const total = input.items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
    const { data: order, error } = await supabase
      .from("orders")
      .insert({
        owner_id,
        customer_id: input.customer_id ?? null,
        customer_name: input.customer_name ?? null,
        channel: input.channel ?? "manual",
        status: "confirmed",
        total,
      } as never)
      .select()
      .single();
    if (error) throw error;

    const items = input.items.map((i) => ({
      order_id: order.id,
      owner_id,
      product_id: i.product_id,
      name: i.name,
      quantity: i.quantity,
      unit_price: i.unit_price,
      subtotal: i.unit_price * i.quantity,
    }));
    const { error: itemErr } = await supabase.from("order_items").insert(items as never);
    if (itemErr) throw itemErr;

    // Record sales + decrement stock for each line.
    for (const i of input.items) {
      await supabase.from("sales").insert({
        owner_id,
        order_id: order.id,
        product_id: i.product_id,
        quantity: i.quantity,
        amount: i.unit_price * i.quantity,
      } as never);
      if (i.product_id) {
        await supabase.from("inventory_transactions").insert({
          owner_id,
          product_id: i.product_id,
          type: "sale",
          quantity_change: -Math.abs(i.quantity),
          reason: `Commande ${order.id.slice(0, 8)}`,
        } as never);
      }
    }
    return order;
  },
};

export interface RegisterSaleInput {
  product_id: string;
  quantity: number;
  unit_price?: number | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  payment_method?: string;
  source?: string;
}

/** A single enriched sale line for the unified sales center. */
export interface SalesLedgerRow {
  id: string;
  name: string;
  category: string | null;
  quantity: number;
  unit_price: number;
  subtotal: number;
  customer_name: string | null;
  created_at: string;
  source: string;
  payment_method: string | null;
}

export const salesApi = {
  async recent(days = 30) {
    const since = new Date(Date.now() - days * 86400000).toISOString();
    const { data, error } = await supabase
      .from("sales")
      .select("*")
      .gte("created_at", since)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return data ?? [];
  },
  /** Unified ledger: every sale line (mobile + web) with product, customer & source. */
  async ledger(days = 90): Promise<SalesLedgerRow[]> {
    const since = new Date(Date.now() - days * 86400000).toISOString();
    const { data, error } = await supabase
      .from("order_items")
      .select(
        "id, name, quantity, unit_price, subtotal, created_at, products(category), orders!inner(customer_name, source, payment_method, channel)",
      )
      .gte("created_at", since)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((r: Record<string, unknown>) => {
      const order = (r.orders ?? {}) as Record<string, unknown>;
      const product = (r.products ?? {}) as Record<string, unknown>;
      return {
        id: String(r.id),
        name: String(r.name),
        category: (product.category as string) ?? null,
        quantity: Number(r.quantity),
        unit_price: Number(r.unit_price),
        subtotal: Number(r.subtotal),
        customer_name: (order.customer_name as string) ?? null,
        created_at: String(r.created_at),
        source: (order.source as string) ?? "mobile",
        payment_method: (order.payment_method as string) ?? null,
      };
    });
  },
  /** Registers a sale via the atomic register_sale RPC (stock, revenue, customer). */
  async register(input: RegisterSaleInput) {
    const { data, error } = await supabase.rpc("register_sale", {
      _product_id: input.product_id,
      _quantity: input.quantity,
      _unit_price: input.unit_price ?? undefined,
      _customer_name: input.customer_name ?? undefined,
      _customer_phone: input.customer_phone ?? undefined,
      _payment_method: input.payment_method ?? "cash",
      _source: input.source ?? "mobile",
    });
    if (error) throw error;
    return data as { order_id: string; total: number; product: string; quantity: number };
  },
};

// ============ VIDEOS ============
export const videosApi = {
  async list(productId?: string): Promise<GeneratedVideoRow[]> {
    let q = supabase
      .from("generated_videos")
      .select("*")
      .order("created_at", { ascending: false });
    if (productId) q = q.eq("product_id", productId);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []).map((v) => ({
      ...v,
      captions: (v.captions as string[] | null) ?? null,
      scenes: (v.scenes as unknown as SceneRow[] | null) ?? null,
      promo_messages: (v.promo_messages as unknown as PromoMessage[] | null) ?? null,
    })) as GeneratedVideoRow[];
  },
};

// ============ MARKETING CAMPAIGNS ============
export interface CampaignRow {
  id: string;
  owner_id: string;
  channel: string;
  title: string | null;
  content: string | null;
  status: string;
  product_id: string | null;
  reach: number;
  clicks: number;
  conversions: number;
  revenue: number;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
}

export const campaignsApi = {
  async list(): Promise<CampaignRow[]> {
    const { data, error } = await supabase
      .from("marketing_campaigns")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as CampaignRow[];
  },
  async remove(id: string): Promise<void> {
    const { error } = await supabase.from("marketing_campaigns").delete().eq("id", id);
    if (error) throw error;
  },
};

// ============ NOTIFICATIONS ============
export const notificationsApi = {
  async list(): Promise<NotificationRow[]> {
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return data ?? [];
  },
  async markRead(id: string) {
    await supabase.from("notifications").update({ read: true } as never).eq("id", id);
  },
};
