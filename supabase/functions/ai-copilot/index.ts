// FÈRÈ_SÔ — AI Copilot. Understands natural commands (French, English, and
// West-African languages) by voice or text, executes actions directly against
// the user's database (RLS-scoped), and replies in the user's language.
import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2";

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const LANG_NAMES: Record<string, string> = {
  fr: "français", en: "English", bm: "bambara", ff: "pulaar (fulfulde)",
  wo: "wolof", mnk: "malinké", sus: "soussou", ha: "hausa", sw: "swahili",
};

const tools = [
  { type: "function", function: { name: "search_products", description: "Recherche des produits par nom (renvoie prix, stock, catégorie).", parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } } },
  { type: "function", function: { name: "stock_of", description: "Donne le stock restant d'un produit précis.", parameters: { type: "object", properties: { product_name: { type: "string" } }, required: ["product_name"] } } },
  { type: "function", function: { name: "list_low_stock", description: "Liste les produits sous le seuil de stock faible.", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "restock_suggestions", description: "Liste les produits à réapprovisionner en priorité (rupture imminente, best-sellers à court).", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "best_sellers", description: "Liste les produits les plus vendus.", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "dead_stock", description: "Liste les produits qui ne se vendent plus (stock dormant).", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "add_stock", description: "Ajoute du stock entrant à un produit existant.", parameters: { type: "object", properties: { product_name: { type: "string" }, quantity: { type: "number" } }, required: ["product_name", "quantity"] } } },
  { type: "function", function: { name: "set_price", description: "Met à jour le prix de vente d'un produit (FCFA).", parameters: { type: "object", properties: { product_name: { type: "string" }, price: { type: "number" } }, required: ["product_name", "price"] } } },
  { type: "function", function: { name: "add_product", description: "Crée un nouveau produit.", parameters: { type: "object", properties: { name: { type: "string" }, selling_price: { type: "number" }, quantity: { type: "number" }, category: { type: "string" } }, required: ["name"] } } },
  { type: "function", function: { name: "register_sale", description: "Enregistre une vente: décrémente le stock, met à jour le revenu et le client. Utilise unit_price seulement si le commerçant précise un prix différent.", parameters: { type: "object", properties: { product_name: { type: "string" }, quantity: { type: "number" }, unit_price: { type: "number" }, customer_name: { type: "string" }, customer_phone: { type: "string" }, payment_method: { type: "string", enum: ["cash", "mobile_money", "card", "credit"] } }, required: ["product_name", "quantity"] } } },
  { type: "function", function: { name: "list_customers", description: "Liste les clients d'une catégorie: VIP, Loyal (fidèles), New (nouveaux), Inactive (inactifs) ou all.", parameters: { type: "object", properties: { category: { type: "string", enum: ["VIP", "Loyal", "New", "Inactive", "all"] } } } } },
  { type: "function", function: { name: "revenue_summary", description: "Résume le chiffre d'affaires sur N jours (défaut 30).", parameters: { type: "object", properties: { days: { type: "number" } } } } },
  { type: "function", function: { name: "business_insights", description: "Donne une vue d'ensemble: meilleures ventes, catégorie la plus rentable, santé du stock, clients clés.", parameters: { type: "object", properties: {} } } },
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await supabase.auth.getUser();
    const user = userData.user;
    if (!user) return json({ error: "Non authentifié" }, 401);

    const { message, history = [], lang = "fr" } = await req.json();
    if (!message) return json({ error: "Message requis" }, 400);

    await supabase.from("ai_conversations").insert({ owner_id: user.id, role: "user", content: message });

    const langName = LANG_NAMES[lang] ?? "français";
    const memory = await buildBusinessMemory(supabase, user.id);

    const messages: Msg[] = [
      {
        role: "system",
        content:
          "Tu es le Copilote IA de FÈRÈ_SÔ, le cerveau commercial intelligent des PME africaines. " +
          `L'utilisateur parle ${langName}. RÉPONDS TOUJOURS en ${langName}, de façon courte, claire et chaleureuse. ` +
          "Tu comprends parfaitement les commandes naturelles, imparfaites, avec accent, bruit de fond ou langues mélangées " +
          "(français, anglais, bambara, pulaar, malinké, wolof). Exemples : « J'ai vendu 5 bouteilles d'huile », « Add 20 bags of rice », « N b'a fɛ ka riz 20 fara stock la ». " +
          "\n\nMÉMOIRE MÉTIER (utilise-la AVANT de poser une question — tu connais déjà ces données) :\n" + memory +
          "\n\nRÈGLES :\n" +
          "1. Agis DIRECTEMENT avec les outils, sans confirmation multiple. Si l'utilisateur dit avoir vendu quelque chose, appelle register_sale immédiatement.\n" +
          "2. Tu connais déjà les produits, catégories, clients et stocks ci-dessus — ne redemande JAMAIS une info que tu as déjà.\n" +
          "3. Si un produit n'existe pas mais ressemble à un existant, utilise l'existant. Sinon propose de le créer.\n" +
          "4. Création de produit par la voix : si le commerçant veut créer un produit, appelle add_product (un SKU est généré automatiquement). Si le nom manque vraiment, pose UNE seule question brève, puis continue l'étape suivante (prix, quantité) en te souvenant des réponses précédentes.\n" +
          "5. Confirme chaque action avec des chiffres précis en FCFA et l'état du stock après l'opération.\n" +
          "6. Sois proactif : signale ruptures, réapprovisionnements et opportunités.",
      },
      ...history.slice(-12),
      { role: "user", content: message },
    ];

    const actions: string[] = [];
    let final = "";

    for (let i = 0; i < 8; i++) {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "google/gemini-2.5-flash", messages, tools }),
      });
      if (res.status === 429) return json({ error: "Trop de requêtes, réessayez dans un instant." }, 429);
      if (res.status === 402) return json({ error: "Crédits IA épuisés." }, 402);
      if (!res.ok) throw new Error(`AI ${res.status}: ${await res.text()}`);

      const data = await res.json();
      const choice = data.choices[0].message;
      messages.push(choice);

      const toolCalls = choice.tool_calls;
      if (!toolCalls?.length) {
        final = choice.content ?? "";
        break;
      }

      for (const call of toolCalls) {
        const args = safeParse(call.function.arguments);
        const result = await runTool(supabase, user.id, call.function.name, args, actions);
        messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) });
      }
    }

    if (!final) final = "C'est fait.";
    await supabase.from("ai_conversations").insert({
      owner_id: user.id,
      role: "assistant",
      content: final,
      action: actions.length ? { actions } : null,
    });

    return json({ reply: final, actions });
  } catch (e) {
    console.error(e);
    return json({ error: (e as Error).message }, 500);
  }
});

interface Msg {
  role: string;
  content?: string | null;
  tool_calls?: unknown[];
  tool_call_id?: string;
}

function safeParse(s: string) {
  try { return JSON.parse(s); } catch { return {}; }
}

const DAY = 86400000;

async function findProduct(supabase: SupabaseClient, ownerId: string, name: string) {
  const { data } = await supabase
    .from("products")
    .select("*")
    .eq("owner_id", ownerId)
    .ilike("name", `%${name}%`)
    .limit(1);
  return data?.[0] ?? null;
}

async function salesByProduct(supabase: SupabaseClient, ownerId: string, days = 180) {
  const since = new Date(Date.now() - days * DAY).toISOString();
  const { data } = await supabase
    .from("sales")
    .select("product_id, quantity, amount, created_at, products(name)")
    .eq("owner_id", ownerId)
    .gte("created_at", since);
  return data ?? [];
}

async function runTool(
  supabase: SupabaseClient,
  ownerId: string,
  name: string,
  args: Record<string, unknown>,
  actions: string[],
) {
  switch (name) {
    case "search_products": {
      const { data } = await supabase
        .from("products")
        .select("name, selling_price, quantity, category")
        .eq("owner_id", ownerId)
        .ilike("name", `%${args.query}%`)
        .limit(10);
      return data ?? [];
    }
    case "stock_of": {
      const p = await findProduct(supabase, ownerId, String(args.product_name));
      if (!p) return { error: "Produit introuvable" };
      return { product: p.name, quantity: p.quantity, low_stock_threshold: p.low_stock_threshold };
    }
    case "list_low_stock": {
      const { data } = await supabase.from("products").select("name, quantity, low_stock_threshold").eq("owner_id", ownerId);
      return (data ?? []).filter((p) => p.quantity <= p.low_stock_threshold);
    }
    case "restock_suggestions": {
      const { data: products } = await supabase.from("products").select("*").eq("owner_id", ownerId);
      const sales = await salesByProduct(supabase, ownerId, 30);
      const sold: Record<string, number> = {};
      for (const s of sales) sold[s.product_id ?? ""] = (sold[s.product_id ?? ""] ?? 0) + (s.quantity ?? 0);
      const out: { name: string; quantity: number; days_left: number | null }[] = [];
      for (const p of products ?? []) {
        const velocity = (sold[p.id] ?? 0) / 30;
        const daysLeft = velocity > 0 ? Math.round(p.quantity / velocity) : null;
        if (p.quantity <= p.low_stock_threshold || (daysLeft != null && daysLeft <= 7)) {
          out.push({ name: p.name, quantity: p.quantity, days_left: daysLeft });
        }
      }
      return out.sort((a, b) => (a.days_left ?? 999) - (b.days_left ?? 999)).slice(0, 10);
    }
    case "best_sellers": {
      const sales = await salesByProduct(supabase, ownerId, 90);
      const agg: Record<string, { name: string; qty: number }> = {};
      for (const s of sales) {
        const pname = (s as { products?: { name?: string } }).products?.name ?? "?";
        const key = s.product_id ?? pname;
        agg[key] = { name: pname, qty: (agg[key]?.qty ?? 0) + (s.quantity ?? 0) };
      }
      return Object.values(agg).sort((a, b) => b.qty - a.qty).slice(0, 5);
    }
    case "dead_stock": {
      const { data: products } = await supabase.from("products").select("*").eq("owner_id", ownerId);
      const sales = await salesByProduct(supabase, ownerId, 180);
      const lastSale: Record<string, number> = {};
      for (const s of sales) {
        const t = new Date(s.created_at).getTime();
        if (s.product_id && t > (lastSale[s.product_id] ?? 0)) lastSale[s.product_id] = t;
      }
      const out: { name: string; days_since: number | null; quantity: number }[] = [];
      for (const p of products ?? []) {
        const last = lastSale[p.id];
        const days = last ? Math.floor((Date.now() - last) / DAY) : null;
        if ((days == null || days >= 45) && p.quantity > 0) out.push({ name: p.name, days_since: days, quantity: p.quantity });
      }
      return out;
    }
    case "add_stock": {
      const p = await findProduct(supabase, ownerId, String(args.product_name));
      if (!p) return { error: "Produit introuvable" };
      const qty = Number(args.quantity);
      const { data } = await supabase
        .from("inventory_transactions")
        .insert({ owner_id: ownerId, product_id: p.id, type: "restock", quantity_change: Math.abs(qty), reason: "Copilote IA" })
        .select()
        .single();
      actions.push(`+${qty} ${p.name} (stock: ${data?.balance_after ?? "?"})`);
      return { ok: true, product: p.name, new_balance: data?.balance_after };
    }
    case "set_price": {
      const p = await findProduct(supabase, ownerId, String(args.product_name));
      if (!p) return { error: "Produit introuvable" };
      const price = Number(args.price);
      await supabase.from("products").update({ selling_price: price }).eq("id", p.id);
      actions.push(`Prix ${p.name} → ${price} FCFA`);
      return { ok: true, product: p.name, price };
    }
    case "add_product": {
      const name = String(args.name).trim();
      const existing = await findProduct(supabase, ownerId, name);
      if (existing) {
        return { error: "already_exists", message: `${existing.name} existe déjà (stock: ${existing.quantity}). Veux-tu ajouter du stock ?`, product: existing.name, stock: existing.quantity };
      }
      const prefix = name.replace(/[^a-zA-Z0-9]/g, "").slice(0, 3).toUpperCase() || "PRD";
      const sku = `${prefix}-${Date.now().toString(36).slice(-5).toUpperCase()}`;
      const qty = Number(args.quantity ?? 0);
      const { data, error } = await supabase
        .from("products")
        .insert({
          owner_id: ownerId,
          name,
          sku,
          selling_price: Number(args.selling_price ?? 0),
          quantity: qty,
          category: args.category ? String(args.category) : null,
        })
        .select()
        .single();
      if (error) return { error: error.message };
      actions.push(`Produit créé: ${data?.name} (SKU ${sku}, stock ${qty})`);
      return { ok: true, product: data?.name, sku, quantity: qty, price: data?.selling_price, category: data?.category };
    }
    case "register_sale": {
      const p = await findProduct(supabase, ownerId, String(args.product_name));
      if (!p) return { error: "Produit introuvable" };
      const { data, error } = await supabase.rpc("register_sale", {
        _product_id: p.id,
        _quantity: Number(args.quantity),
        _unit_price: args.unit_price != null ? Number(args.unit_price) : undefined,
        _customer_name: args.customer_name ? String(args.customer_name) : undefined,
        _customer_phone: args.customer_phone ? String(args.customer_phone) : undefined,
        _payment_method: args.payment_method ? String(args.payment_method) : "cash",
      });
      if (error) return { error: error.message };
      const r = data as { total: number; quantity: number; product: string };
      actions.push(`Vente: ${r.quantity} × ${r.product} = ${r.total} FCFA`);
      return { ok: true, ...r };
    }
    case "list_customers": {
      const cat = String(args.category ?? "all");
      const { data } = await supabase.from("customers").select("*").eq("owner_id", ownerId).order("total_spent", { ascending: false });
      const all = data ?? [];
      const spends = all.map((c) => Number(c.total_spent)).filter((s) => s > 0).sort((a, b) => b - a);
      const vipT = spends.length ? Math.max(100000, spends[Math.max(0, Math.ceil(spends.length * 0.2) - 1)]) : 100000;
      const now = Date.now();
      const filtered = all.filter((c) => {
        if (cat === "all") return true;
        const created = new Date(c.created_at).getTime();
        const last = c.last_order ? new Date(c.last_order).getTime() : null;
        if (cat === "VIP") return Number(c.total_spent) >= vipT && Number(c.total_spent) > 0;
        if (cat === "Loyal") return c.orders_count >= 4;
        if (cat === "New") return created >= now - 30 * DAY;
        if (cat === "Inactive") return (last != null && last < now - 60 * DAY) || (last == null && created < now - 60 * DAY);
        return true;
      });
      return filtered.slice(0, 15).map((c) => ({ name: c.name, phone: c.phone, total_spent: c.total_spent, orders: c.orders_count }));
    }
    case "revenue_summary": {
      const days = Number(args.days ?? 30);
      const since = new Date(Date.now() - days * DAY).toISOString();
      const { data } = await supabase.from("sales").select("amount, quantity").eq("owner_id", ownerId).gte("created_at", since);
      const revenue = (data ?? []).reduce((s, r) => s + Number(r.amount), 0);
      return { days, revenue, sales_count: (data ?? []).length };
    }
    case "business_insights": {
      const { data: products } = await supabase.from("products").select("*").eq("owner_id", ownerId);
      const sales = await salesByProduct(supabase, ownerId, 180);
      const revByCat: Record<string, number> = {};
      const unitsByProduct: Record<string, { name: string; qty: number }> = {};
      let total = 0;
      const prodById = new Map((products ?? []).map((p) => [p.id, p]));
      for (const s of sales) {
        total += Number(s.amount);
        const p = s.product_id ? prodById.get(s.product_id) : null;
        const cat = p?.category ?? "Autres";
        revByCat[cat] = (revByCat[cat] ?? 0) + Number(s.amount);
        const pname = (s as { products?: { name?: string } }).products?.name ?? "?";
        const key = s.product_id ?? pname;
        unitsByProduct[key] = { name: pname, qty: (unitsByProduct[key]?.qty ?? 0) + (s.quantity ?? 0) };
      }
      const topCat = Object.entries(revByCat).sort((a, b) => b[1] - a[1])[0];
      const lowStock = (products ?? []).filter((p) => p.quantity <= p.low_stock_threshold).length;
      return {
        total_revenue: total,
        top_category: topCat ? { category: topCat[0], pct: total ? Math.round((topCat[1] / total) * 100) : 0 } : null,
        best_sellers: Object.values(unitsByProduct).sort((a, b) => b.qty - a.qty).slice(0, 3),
        low_stock_count: lowStock,
        product_count: products?.length ?? 0,
      };
    }
    default:
      return { error: "Outil inconnu" };
  }
}

// Compact, token-efficient snapshot of the business so the model never asks
// for things it already knows (products, categories, stock, customers...).
async function buildBusinessMemory(supabase: SupabaseClient, ownerId: string): Promise<string> {
  const [{ data: products }, { data: customers }, { count: custCount }] = await Promise.all([
    supabase.from("products").select("name, category, quantity, selling_price, low_stock_threshold").eq("owner_id", ownerId).order("quantity", { ascending: true }).limit(60),
    supabase.from("customers").select("name").eq("owner_id", ownerId).order("total_spent", { ascending: false }).limit(15),
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("owner_id", ownerId),
  ]);
  const prods = products ?? [];
  if (prods.length === 0) return "Aucun produit enregistré pour l'instant. Tu peux en créer par la voix.";
  const cats = [...new Set(prods.map((p) => p.category).filter(Boolean))];
  const low = prods.filter((p) => p.quantity <= (p.low_stock_threshold ?? 5));
  const lines: string[] = [];
  lines.push(`Produits (${prods.length}) : ` + prods.slice(0, 40).map((p) => `${p.name} [${p.category ?? "—"}, stock ${p.quantity}, ${p.selling_price} FCFA]`).join(" ; "));
  lines.push(`Catégories : ${cats.length ? cats.join(", ") : "aucune"}`);
  if (low.length) lines.push(`Stock faible : ${low.map((p) => `${p.name} (${p.quantity})`).join(", ")}`);
  lines.push(`Clients : ${custCount ?? 0} au total. Principaux : ${(customers ?? []).map((c) => c.name).slice(0, 10).join(", ") || "aucun"}`);
  return lines.join("\n");
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}
