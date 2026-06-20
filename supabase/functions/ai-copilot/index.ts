// FÈRÈ_SÔ — AI Copilot. Understands French/English voice & text commands,
// calls tools that read and write the user's business database (RLS-scoped),
// and returns a spoken/visual response.
import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2";

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const tools = [
  { type: "function", function: { name: "search_products", description: "Recherche des produits par nom.", parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] } } },
  { type: "function", function: { name: "list_low_stock", description: "Liste les produits sous le seuil de stock faible.", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "best_sellers", description: "Liste les produits les plus vendus.", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "add_stock", description: "Ajoute du stock à un produit existant.", parameters: { type: "object", properties: { product_name: { type: "string" }, quantity: { type: "number" } }, required: ["product_name", "quantity"] } } },
  { type: "function", function: { name: "set_price", description: "Met à jour le prix de vente d'un produit (en FCFA).", parameters: { type: "object", properties: { product_name: { type: "string" }, price: { type: "number" } }, required: ["product_name", "price"] } } },
  { type: "function", function: { name: "add_product", description: "Crée un nouveau produit.", parameters: { type: "object", properties: { name: { type: "string" }, selling_price: { type: "number" }, quantity: { type: "number" }, category: { type: "string" } }, required: ["name"] } } },
  { type: "function", function: { name: "create_order", description: "Crée une commande pour un produit, vérifie le stock et le décrémente.", parameters: { type: "object", properties: { product_name: { type: "string" }, quantity: { type: "number" }, customer_name: { type: "string" } }, required: ["product_name", "quantity"] } } },
  { type: "function", function: { name: "revenue_summary", description: "Résume le chiffre d'affaires sur N jours (défaut 30).", parameters: { type: "object", properties: { days: { type: "number" } } } } },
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

    const { message, history = [] } = await req.json();
    if (!message) return json({ error: "Message requis" }, 400);

    await supabase.from("ai_conversations").insert({ owner_id: user.id, role: "user", content: message });

    const messages: Msg[] = [
      {
        role: "system",
        content:
          "Tu es le Copilote IA de FÈRÈ_SÔ, assistant commerce pour PME africaines. " +
          "Tu réponds en français, de façon concise et chaleureuse. Utilise les outils pour lire et modifier la base de données du commerçant. " +
          "Confirme toujours les actions effectuées avec des chiffres précis (FCFA). Si une information manque, demande-la.",
      },
      ...history.slice(-8),
      { role: "user", content: message },
    ];

    const actions: string[] = [];
    let final = "";

    for (let i = 0; i < 6; i++) {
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

async function findProduct(supabase: SupabaseClient, ownerId: string, name: string) {
  const { data } = await supabase
    .from("products")
    .select("*")
    .eq("owner_id", ownerId)
    .ilike("name", `%${name}%`)
    .limit(1);
  return data?.[0] ?? null;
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
        .ilike("name", `%${args.query}%`)
        .limit(10);
      return data ?? [];
    }
    case "list_low_stock": {
      const { data } = await supabase.from("products").select("name, quantity, low_stock_threshold");
      return (data ?? []).filter((p) => p.quantity <= p.low_stock_threshold);
    }
    case "best_sellers": {
      const { data } = await supabase
        .from("sales")
        .select("product_id, quantity, products(name)")
        .order("created_at", { ascending: false })
        .limit(200);
      const agg: Record<string, { name: string; qty: number }> = {};
      for (const s of data ?? []) {
        const pname = (s as { products?: { name?: string } }).products?.name ?? "?";
        const key = s.product_id ?? pname;
        agg[key] = { name: pname, qty: (agg[key]?.qty ?? 0) + (s.quantity ?? 0) };
      }
      return Object.values(agg).sort((a, b) => b.qty - a.qty).slice(0, 5);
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
      const { data } = await supabase
        .from("products")
        .insert({
          owner_id: ownerId,
          name: String(args.name),
          selling_price: Number(args.selling_price ?? 0),
          quantity: Number(args.quantity ?? 0),
          category: args.category ? String(args.category) : null,
        })
        .select()
        .single();
      actions.push(`Produit créé: ${data?.name}`);
      return { ok: true, product: data?.name };
    }
    case "create_order": {
      const p = await findProduct(supabase, ownerId, String(args.product_name));
      if (!p) return { error: "Produit introuvable" };
      const qty = Number(args.quantity);
      if (p.quantity < qty) return { error: `Stock insuffisant (${p.quantity} disponibles)` };
      const total = p.selling_price * qty;
      const { data: order } = await supabase
        .from("orders")
        .insert({ owner_id: ownerId, customer_name: args.customer_name ?? null, channel: "ai", status: "confirmed", total })
        .select()
        .single();
      await supabase.from("order_items").insert({ order_id: order.id, owner_id: ownerId, product_id: p.id, name: p.name, quantity: qty, unit_price: p.selling_price, subtotal: total });
      await supabase.from("sales").insert({ owner_id: ownerId, order_id: order.id, product_id: p.id, quantity: qty, amount: total });
      await supabase.from("inventory_transactions").insert({ owner_id: ownerId, product_id: p.id, type: "sale", quantity_change: -Math.abs(qty), reason: `Commande IA` });
      actions.push(`Commande: ${qty} × ${p.name} = ${total} FCFA`);
      return { ok: true, order_id: order.id, total };
    }
    case "revenue_summary": {
      const days = Number(args.days ?? 30);
      const since = new Date(Date.now() - days * 86400000).toISOString();
      const { data } = await supabase.from("sales").select("amount, quantity").gte("created_at", since);
      const revenue = (data ?? []).reduce((s, r) => s + Number(r.amount), 0);
      const count = (data ?? []).length;
      return { days, revenue, sales_count: count };
    }
    default:
      return { error: "Outil inconnu" };
  }
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}
