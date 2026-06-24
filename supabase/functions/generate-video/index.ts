// FÈRÈ_SÔ — Per-product AI promotional video generation.
// For EVERY product we generate a completely unique marketing campaign:
// strategy, script, captions, voice-over, promotional messages and a set of
// unique AI-generated scenes (images). Nothing is ever reused between products.
// The "video" is a scene-based promo (Ken-Burns slideshow + captions +
// voice-over) rendered client-side from this product's own scenes.
import { createClient } from "npm:@supabase/supabase-js@2";

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface Scene {
  caption: string;
  image_prompt: string;
  image_url: string | null;
  duration: number;
}

interface Campaign {
  strategy: string;
  script: string;
  voiceover_text: string;
  captions: string[];
  scenes: { caption: string; image_prompt: string; duration?: number }[];
  promo_messages: { channel: string; text: string }[];
}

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

    const body = await req.json();
    const { product_id, name, description, category, price, image_url } = body;
    if (!name) return json({ error: "Nom du produit requis" }, 400);

    // 1) Generate the FULL unique campaign as strict JSON, grounded in THIS product.
    const campaign = await generateCampaign({ name, description, category, price });

    // 2) Generate a unique image for each scene (max 3 to control latency).
    const scenes: Scene[] = [];
    const wanted = campaign.scenes.slice(0, 3);
    for (let i = 0; i < wanted.length; i++) {
      const sc = wanted[i];
      let url: string | null = null;
      try {
        url = await generateSceneImage(supabase, user.id, product_id ?? "p", i, sc.image_prompt, name);
      } catch (e) {
        console.error("scene image failed", i, e);
      }
      // Fall back to the product's own photo only for the very first scene.
      if (!url && i === 0 && typeof image_url === "string" && image_url) url = image_url;
      scenes.push({
        caption: sc.caption,
        image_prompt: sc.image_prompt,
        image_url: url,
        duration: sc.duration && sc.duration > 0 ? sc.duration : 4,
      });
    }

    const thumbnail_url = scenes.find((s) => s.image_url)?.image_url ?? image_url ?? null;

    // 3) Persist the generated video record — every field belongs to this product.
    const { data: video, error: insErr } = await supabase
      .from("generated_videos")
      .insert({
        owner_id: user.id,
        product_id: product_id ?? null,
        title: `Promo — ${name}`,
        prompt: campaign.script,
        script: campaign.script,
        voiceover_text: campaign.voiceover_text,
        strategy: campaign.strategy,
        captions: campaign.captions,
        scenes,
        promo_messages: campaign.promo_messages,
        video_url: null,
        thumbnail_url,
        status: "ready",
      })
      .select()
      .single();
    if (insErr) throw insErr;

    // 4) Keep the product thumbnail fresh (only this product is touched).
    if (product_id) {
      await supabase
        .from("products")
        .update({ thumbnail_url })
        .eq("id", product_id)
        .eq("owner_id", user.id);
    }

    return json({
      id: video.id,
      thumbnail_url,
      script: campaign.script,
      voiceover_text: campaign.voiceover_text,
      strategy: campaign.strategy,
      captions: campaign.captions,
      scenes,
      promo_messages: campaign.promo_messages,
    });
  } catch (e) {
    console.error(e);
    return json({ error: (e as Error).message }, 500);
  }
});

async function generateCampaign(p: {
  name: string;
  description?: string;
  category?: string;
  price?: number;
}): Promise<Campaign> {
  const sys =
    "Tu es directeur marketing pour PME africaines (FÈRÈ_SÔ). Tu crées des campagnes publicitaires UNIQUES, spécifiques à un seul produit. Réponds STRICTEMENT en JSON valide, en français, ton chaleureux et vendeur, adapté au marché africain.";
  const userPrompt = `Crée une campagne promo entièrement UNIQUE pour CE produit précis (n'invente jamais un autre produit, base-toi uniquement sur ces données).
Produit: ${p.name}
Catégorie: ${p.category ?? "non précisée"}
Description: ${p.description ?? "non précisée"}
Prix: ${p.price ? `${p.price} FCFA` : "non précisé"}

Renvoie un JSON avec EXACTEMENT ces clés:
{
  "strategy": "2-3 phrases de stratégie marketing propre à ce produit",
  "script": "script publicitaire de 3-4 phrases pour ce produit",
  "voiceover_text": "texte de voix off prêt à être lu à voix haute (4-6 phrases dynamiques)",
  "captions": ["3 à 5 sous-titres courts et accrocheurs spécifiques à ce produit"],
  "scenes": [
    {"caption": "texte affiché à l'écran", "image_prompt": "description visuelle détaillée en anglais pour générer une image de CE produit, fond vert et or, marché africain moderne, sans texte", "duration": 4}
  ],
  "promo_messages": [
    {"channel": "whatsapp", "text": "message promo WhatsApp pour ce produit"},
    {"channel": "facebook", "text": "post Facebook pour ce produit"},
    {"channel": "sms", "text": "SMS court pour ce produit"}
  ]
}
Donne 3 scènes. Tout le contenu doit parler UNIQUEMENT de "${p.name}".`;

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: sys },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    if (res.status === 429) throw new Error("Trop de requêtes IA, réessayez dans un instant.");
    if (res.status === 402) throw new Error("Crédits IA épuisés.");
    throw new Error(`Échec génération campagne: ${t}`);
  }
  const data = await res.json();
  const raw = data?.choices?.[0]?.message?.content ?? "{}";
  let parsed: Campaign;
  try {
    parsed = JSON.parse(raw);
  } catch {
    const m = raw.match(/\{[\s\S]*\}/);
    parsed = m ? JSON.parse(m[0]) : ({} as Campaign);
  }
  // Defensive defaults so we never crash on a malformed response.
  return {
    strategy: parsed.strategy ?? `Mettre en avant ${p.name} auprès de vos clients.`,
    script: parsed.script ?? `Découvrez ${p.name}, la qualité au meilleur prix !`,
    voiceover_text: parsed.voiceover_text ?? parsed.script ?? `Découvrez ${p.name} dès aujourd'hui.`,
    captions: Array.isArray(parsed.captions) && parsed.captions.length ? parsed.captions : [p.name, "Qualité garantie", "Disponible maintenant"],
    scenes:
      Array.isArray(parsed.scenes) && parsed.scenes.length
        ? parsed.scenes
        : [
            { caption: p.name, image_prompt: `Premium product photo of ${p.name}, ${p.category ?? ""}, warm studio light, green and gold background, modern African market, no text`, duration: 4 },
          ],
    promo_messages: Array.isArray(parsed.promo_messages) && parsed.promo_messages.length
      ? parsed.promo_messages
      : [{ channel: "whatsapp", text: `Découvrez ${p.name} chez nous !` }],
  };
}

async function generateSceneImage(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  productId: string,
  index: number,
  prompt: string,
  name: string,
): Promise<string | null> {
  const fullPrompt = `${prompt}. High quality advertising photography for "${name}", warm studio lighting, green and gold tones, modern African market aesthetic, no text, no watermark.`;
  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash-image",
      messages: [{ role: "user", content: fullPrompt }],
      modalities: ["image", "text"],
    }),
  });
  if (!res.ok) {
    console.error("image gen failed", res.status, await res.text());
    return null;
  }
  const data = await res.json();
  const dataUrl: string | undefined = data?.choices?.[0]?.message?.images?.[0]?.image_url?.url;
  if (!dataUrl?.startsWith("data:")) return null;
  const base64 = dataUrl.split(",")[1];
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const path = `${userId}/videos/${productId}-${Date.now()}-s${index}.png`;
  const { error: upErr } = await supabase.storage.from("product-media").upload(path, bytes, { contentType: "image/png" });
  if (upErr) {
    console.error("upload failed", upErr);
    return null;
  }
  const { data: signed } = await supabase.storage
    .from("product-media")
    .createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
  return signed?.signedUrl ?? null;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}
