// FÈRÈ_SÔ — AI marketing content generator. Generates channel-specific copy
// with Lovable AI and saves it to marketing_campaigns.
import { createClient } from "npm:@supabase/supabase-js@2";

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const channelBrief: Record<string, string> = {
  facebook: "Post Facebook accrocheur (Page + Boutique) avec accroche forte, emojis, hashtags locaux et appel à l'action « Commandez maintenant ».",
  whatsapp: "Message WhatsApp Business chaleureux et direct, personnel, invitant à répondre pour commander.",
  sms: "SMS très court (160 caractères max), sans accents superflus, avec offre claire et numéro/action.",
};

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

    const { channel, product_id, product_name, price, description } = await req.json();
    const brief = channelBrief[channel] ?? channelBrief.facebook;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "Tu es un expert marketing pour PME africaines. Écris en français, ton vendeur et authentique." },
          { role: "user", content: `${brief}\n\nProduit: ${product_name}\nPrix: ${price} FCFA\nDétails: ${description ?? "—"}\n\nNe renvoie que le texte final, prêt à publier.` },
        ],
      }),
    });
    if (res.status === 429) return json({ error: "Trop de requêtes." }, 429);
    if (res.status === 402) return json({ error: "Crédits IA épuisés." }, 402);
    if (!res.ok) throw new Error(`AI ${res.status}: ${await res.text()}`);

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content ?? "";

    await supabase.from("marketing_campaigns").insert({
      owner_id: user.id,
      channel,
      product_id: product_id ?? null,
      title: `${product_name} — ${channel}`,
      content,
      status: "generated",
    });

    return json({ content });
  } catch (e) {
    console.error(e);
    return json({ error: (e as Error).message }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}
