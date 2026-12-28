// IA del kiosco de fundas: crear diseño desde una frase, pasar una foto a un estilo y mejorar fotos.
// Usa Vercel AI Gateway con el token OIDC del proyecto (sin claves guardadas).
const GW = "https://ai-gateway.vercel.sh/v1";
const STYLES = {
  acuarela: "soft watercolor painting, paper texture, gentle pastel washes",
  anime: "modern anime illustration, clean line art, vibrant cel shading",
  cartoon3d: "cute 3D cartoon render, soft studio lighting, rounded shapes, Pixar-like charm but original characters",
  popart: "bold pop art, halftone dots, thick outlines, saturated flat colors",
  minimal: "minimalist flat vector illustration, few colors, lots of negative space",
  foto: "photorealistic, natural light, high detail",
  floral: "elegant botanical floral pattern, detailed flowers and leaves",
  graffiti: "colorful street-art graffiti mural style, spray paint texture",
  retro: "retro 80s synthwave style, neon gradients, grain",
};
const SAFE = "Original artwork only: no logos, no brand names, no watermarks, no text or letters, no copyrighted or famous characters, no phone or case drawn, fill the whole vertical frame edge to edge.";
const hits = new Map(); let day = { d: "", n: 0 };
function limited(ip) {
  const now = Date.now(), today = new Date().toISOString().slice(0, 10);
  if (day.d !== today) day = { d: today, n: 0 };
  if (++day.n > 400) return "Hoy se agotaron las creaciones con IA. Probá mañana o escribinos por WhatsApp.";
  const h = (hits.get(ip) || []).filter(t => now - t < 15 * 60e3); h.push(now); hits.set(ip, h);
  if (h.length > 8) return "Hiciste muchas creaciones seguidas. Esperá unos minutos y probá de nuevo.";
  return null;
}
async function gw(path, body, token) {
  const r = await fetch(GW + path, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const txt = await r.text(); let j; try { j = JSON.parse(txt); } catch { j = null; }
  if (!r.ok) { const e = new Error((j && j.error && j.error.message) || txt.slice(0, 300)); e.status = r.status; throw e; }
  const d = j && j.data && j.data[0]; if (!d) throw new Error("sin imagen");
  return d.b64_json ? "data:image/" + (d.output_format || "png") + ";base64," + d.b64_json : d.url;
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") return res.status(200).json({ ok: true, estilos: Object.keys(STYLES) });
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });
  const origin = req.headers.origin || "";
  if (origin && !/^https:\/\/(www\.)?teamelectronic\.com\.ar$|^https:\/\/te-redirect[\w-]*\.vercel\.app$|^http:\/\/localhost(:\d+)?$/.test(origin)) return res.status(403).json({ error: "Origen no permitido" });
  const token = req.headers["x-vercel-oidc-token"] || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
  if (!token) return res.status(503).json({ error: "La IA todavía no está activada." });
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "x";
  const lim = limited(ip); if (lim) return res.status(429).json({ error: lim });
  const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const style = STYLES[b.style] || "";
  try {
    if (b.mode === "crear") {
      const p = String(b.prompt || "").slice(0, 400).trim(); if (p.length < 3) return res.status(400).json({ error: "Contanos qué querés ver en tu funda." });
      const img = await gw("/images/generations", { model: "bfl/flux-3.1-image", prompt: `Vertical phone case artwork. ${p}. ${style}. ${SAFE}`, size: "768x1536", n: 1, response_format: "b64_json" }, token);
      return res.status(200).json({ image: img });
    }
    if (b.mode === "estilo" || b.mode === "mejorar") {
      const src = String(b.image || ""); if (!/^data:image\/(jpeg|png|webp);base64,/.test(src) || src.length > 6e6) return res.status(400).json({ error: "La foto no es válida o es muy pesada." });
      const prompt = b.mode === "mejorar"
        ? "Restore and enhance this photo for large print: sharpen details, remove blur, noise and compression artifacts, fix scratches, natural colors. Keep the exact same people, faces, pose, composition and background. Do not add anything."
        : `Redraw this photo as ${style || "a beautiful illustration"}. Keep the same people or pets recognizable, same pose and composition. ${SAFE}`;
      const img = await gw("/images/edits", { model: "openai/gpt-image-2", prompt, images: [{ image_url: src }], size: "1024x1536", quality: "medium", n: 1 }, token);
      return res.status(200).json({ image: img });
    }
    return res.status(400).json({ error: "Pedido inválido" });
  } catch (e) {
    console.error("fundas-ia", e.status, e.message);
    const msg = e.status === 403 || e.status === 402 ? "La IA todavía no está activada en la cuenta." : /safety|moderation|policy/i.test(e.message) ? "No podemos crear esa imagen. Probá con otra idea." : "La IA no respondió. Probá de nuevo en un momento.";
    return res.status(502).json({ error: msg });
  }
}
