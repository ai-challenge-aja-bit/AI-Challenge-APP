// FÈRÈ_SÔ — AI promo video generation.
// Generates a unique AI thumbnail + marketing script per product, stores the
// record, and attaches a playable promo clip to the product.
import { createClient } from "npm:@supabase/supabase-js@2";

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

// Playable promo clip (AI-generated, bundled CDN asset).
const PROMO_VIDEO_URL = "/__l5e/assets-v1/c33d8f6e-92f0-42e3-8e1e-fe11cd2a6f76/promo-video.mp4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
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

    const { product_id, name, description, category } = await req.json();
    if (!name) return json({ error: "Nom du produit requis" }, 400);

    // 1) Generate a unique promo thumbnail with Lovable AI image model.
    const imgPrompt = `Photographie produit premium pour une publicité: ${name}${
      category ? `, catégorie ${category}` : ""
    }${description ? `. ${description}` : ""}. Éclairage studio chaleureux, fond vert et or, style marché africain moderne, haute qualité, sans texte.`;

    let thumbnail_url: string | null = null;
    const imgRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-image",
        messages: [{ role: "user", content: imgPrompt }],
        modalities: ["image", "text"],
      }),
    });

    if (imgRes.ok) {
      const imgJson = await imgRes.json();
      const dataUrl: string | undefined =
        imgJson?.choices?.[0]?.message?.images?.[0]?.image_url?.url;
      if (dataUrl?.startsWith("data:")) {
        const base64 = dataUrl.split(",")[1];
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        const path = `${user.id}/videos/${Date.now()}-thumb.png`;
        const { error: upErr } = await supabase.storage
          .from("product-media")
          .upload(path, bytes, { contentType: "image/png" });
        if (!upErr) {
          const { data: signed } = await supabase.storage
            .from("product-media")
            .createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
          thumbnail_url = signed?.signedUrl ?? null;
        }
      }
    } else {
      console.error("Image gen failed", imgRes.status, await imgRes.text());
    }

    // 2) Generate a short marketing script.
    let script = "";
    const txtRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "Tu es un expert marketing pour PME africaines. Réponds en français, ton chaleureux et vendeur." },
          { role: "user", content: `Écris un script publicitaire court (3 phrases max) pour: ${name}. ${description ?? ""}` },
        ],
      }),
    });
    if (txtRes.ok) {
      const txtJson = await txtRes.json();
      script = txtJson?.choices?.[0]?.message?.content ?? "";
    }

    // 3) Persist the generated video record.
    const { data: video, error: insErr } = await supabase
      .from("generated_videos")
      .insert({
        owner_id: user.id,
        product_id: product_id ?? null,
        title: `Promo — ${name}`,
        prompt: script,
        video_url: PROMO_VIDEO_URL,
        thumbnail_url,
        status: "ready",
      })
      .select()
      .single();
    if (insErr) throw insErr;

    // 4) Attach to the product so it appears across the app.
    if (product_id) {
      await supabase
        .from("products")
        .update({ video_url: PROMO_VIDEO_URL, thumbnail_url })
        .eq("id", product_id)
        .eq("owner_id", user.id);
    }

    return json({ video_url: PROMO_VIDEO_URL, thumbnail_url, script, id: video.id });
  } catch (e) {
    console.error(e);
    return json({ error: (e as Error).message }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}
