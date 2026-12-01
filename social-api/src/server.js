// petra-social-api: servidor MCP remoto para los agentes de Soy Petra.
// Rutas:
//   GET  /                      estado (sin secretos)
//   GET  /oauth/google/start    autorizar YouTube (requiere ?key=SETUP_KEY)
//   GET  /oauth/meta/start      autorizar Facebook + Instagram (requiere ?key=SETUP_KEY)
//   POST /mcp/:secret           endpoint MCP (Streamable HTTP, sin estado)
import crypto from "node:crypto";
import express from "express";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { initStore, tokenStatus } from "./store.js";
import { googleAuthUrl, googleExchange, ytChannel, ytRecentVideos, ytListComments, ytReply, ytCommentOnVideo, ytAnalytics } from "./google.js";
import { metaAuthUrl, metaExchange, metaRecentPosts, metaListComments, metaReply, metaCommentOnPost, metaMetrics } from "./meta.js";

const PORT = process.env.PORT || 10000;
const BASE_URL = (process.env.BASE_URL || "").replace(/\/$/, "");
const MCP_SECRET = process.env.MCP_SECRET;
const SETUP_KEY = process.env.SETUP_KEY;

const app = express();
app.use(express.json({ limit: "1mb" }));

// ---------- OAuth (una sola vez por red) ----------
const states = new Map();
function newState(provider) {
  const s = crypto.randomBytes(16).toString("hex");
  states.set(s, { provider, exp: Date.now() + 15 * 60_000 });
  return s;
}
function checkState(s, provider) {
  const v = states.get(s);
  states.delete(s);
  return v && v.provider === provider && v.exp > Date.now();
}
function page(title, body) {
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title>
<body style="font-family:system-ui;max-width:560px;margin:40px auto;padding:0 16px"><h2>${title}</h2>${body}</body>`;
}

app.get("/", async (_req, res) => {
  res.json({ servicio: "petra-social-api", ok: true, conexiones: await tokenStatus().catch(() => ({})) });
});

app.get("/oauth/google/start", (req, res) => {
  if (!SETUP_KEY || req.query.key !== SETUP_KEY) return res.status(403).send(page("Sin permiso", "<p>Falta la clave de configuración.</p>"));
  res.redirect(googleAuthUrl(`${BASE_URL}/oauth/google/callback`, newState("google")));
});
app.get("/oauth/google/callback", async (req, res) => {
  try {
    if (!checkState(req.query.state, "google")) throw new Error("La solicitud venció. Vuelve a empezar.");
    await googleExchange(req.query.code, `${BASE_URL}/oauth/google/callback`);
    const ch = await ytChannel();
    res.send(page("YouTube conectado ✅", `<p>Canal: <b>${ch.nombre}</b>. Ya puedes cerrar esta pestaña.</p>`));
  } catch (e) {
    res.status(400).send(page("No se pudo conectar YouTube", `<pre>${String(e.message).slice(0, 800)}</pre>`));
  }
});

app.get("/oauth/meta/start", (req, res) => {
  if (!SETUP_KEY || req.query.key !== SETUP_KEY) return res.status(403).send(page("Sin permiso", "<p>Falta la clave de configuración.</p>"));
  res.redirect(metaAuthUrl(`${BASE_URL}/oauth/meta/callback`, newState("meta")));
});
app.get("/oauth/meta/callback", async (req, res) => {
  try {
    if (!checkState(req.query.state, "meta")) throw new Error("La solicitud venció. Vuelve a empezar.");
    const r = await metaExchange(req.query.code, `${BASE_URL}/oauth/meta/callback`);
    res.send(page("Facebook e Instagram conectados ✅", `<p>Página: <b>${r.page}</b><br>Instagram: <b>${r.instagram ?? "no vinculado"}</b>. Ya puedes cerrar esta pestaña.</p>`));
  } catch (e) {
    res.status(400).send(page("No se pudo conectar Facebook/Instagram", `<pre>${String(e.message).slice(0, 800)}</pre>`));
  }
});

// ---------- MCP ----------
const ok = (data) => ({ content: [{ type: "text", text: JSON.stringify(data, null, 1) }] });
const fail = (e) => ({ isError: true, content: [{ type: "text", text: `Error: ${e.message}` }] });
const wrap = (fn) => async (args) => {
  try {
    return ok(await fn(args));
  } catch (e) {
    return fail(e);
  }
};
const RED_META = z.enum(["facebook", "instagram"]);

function buildServer() {
  const s = new McpServer({ name: "petra-social-api", version: "0.1.0" });

  s.tool("estado_conexiones", "Dice qué redes están autorizadas (YouTube, Facebook/Instagram).", {}, wrap(() => tokenStatus()));

  // YouTube
  s.tool("youtube_canal", "Datos del canal de YouTube de Soy Petra (suscriptores, videos).", {}, wrap(() => ytChannel()));
  s.tool(
    "youtube_videos_recientes",
    "Videos/Shorts del canal publicados en los últimos N días, con vistas, me gusta y número de comentarios.",
    { dias: z.number().int().min(1).max(60).default(7) },
    wrap(({ dias }) => ytRecentVideos(dias)),
  );
  s.tool(
    "youtube_comentarios",
    "Comentarios recientes (de un video o de todo el canal), con sus respuestas y si la marca ya respondió.",
    { video_id: z.string().optional(), dias: z.number().int().min(1).max(30).default(3), max: z.number().int().min(1).max(100).default(50) },
    wrap(({ video_id, dias, max }) => ytListComments({ video_id, days: dias, max })),
  );
  s.tool(
    "youtube_responder",
    "Responde públicamente a un comentario de YouTube como el canal de Soy Petra.",
    { comment_id: z.string(), texto: z.string().min(1).max(1000) },
    wrap(({ comment_id, texto }) => ytReply(comment_id, texto)),
  );
  s.tool(
    "youtube_comentar_video",
    "Publica un comentario nuevo (de la marca) en un video del canal.",
    { video_id: z.string(), texto: z.string().min(1).max(1000) },
    wrap(({ video_id, texto }) => ytCommentOnVideo(video_id, texto)),
  );
  s.tool(
    "youtube_metricas",
    "Métricas de YouTube Analytics entre dos fechas (AAAA-MM-DD): por video (vistas, duración media, % visto, me gusta, comentarios, compartidos, suscriptores ganados), países y género/edad.",
    { desde: z.string(), hasta: z.string(), video_ids: z.array(z.string()).optional() },
    wrap(({ desde, hasta, video_ids }) => ytAnalytics({ start_date: desde, end_date: hasta, video_ids })),
  );

  // Facebook / Instagram
  s.tool(
    "meta_publicaciones_recientes",
    "Publicaciones/reels recientes de la Página de Facebook o de Instagram de Soy Petra, con su post_id.",
    { red: RED_META, dias: z.number().int().min(1).max(60).default(7) },
    wrap(({ red, dias }) => metaRecentPosts({ red, days: dias })),
  );
  s.tool(
    "meta_comentarios",
    "Comentarios de una publicación de Facebook o Instagram, con sus respuestas y si la marca ya respondió.",
    { red: RED_META, post_id: z.string() },
    wrap(({ red, post_id }) => metaListComments({ red, post_id })),
  );
  s.tool(
    "meta_responder",
    "Responde públicamente a un comentario de Facebook o Instagram como la marca Soy Petra.",
    { red: RED_META, comment_id: z.string(), texto: z.string().min(1).max(1000) },
    wrap(({ red, comment_id, texto }) => metaReply({ red, comment_id, text: texto })),
  );
  s.tool(
    "meta_comentar_publicacion",
    "Publica un comentario nuevo de la marca en una publicación propia de Facebook o Instagram.",
    { red: RED_META, post_id: z.string(), texto: z.string().min(1).max(1000) },
    wrap(({ red, post_id, texto }) => metaCommentOnPost({ red, post_id, text: texto })),
  );
  s.tool(
    "meta_metricas",
    "Métricas de Facebook o Instagram de Soy Petra en los últimos N días: por publicación/reel (vistas, alcance, likes, comentarios, compartidos, guardados, tiempo de reproducción) y de la cuenta/Página (alcance, visitas al perfil, clics al enlace, seguidores).",
    { red: RED_META, dias: z.number().int().min(1).max(30).default(7) },
    wrap(({ red, dias }) => metaMetrics({ red, days: dias })),
  );
  return s;
}

app.all("/mcp/:secret", async (req, res) => {
  if (!MCP_SECRET || req.params.secret !== MCP_SECRET) return res.status(404).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Usa POST" });
  try {
    const server = buildServer();
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on("close", () => {
      transport.close();
      server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (e) {
    if (!res.headersSent) res.status(500).json({ jsonrpc: "2.0", error: { code: -32603, message: e.message }, id: null });
  }
});

await initStore().catch((e) => console.error("No se pudo preparar la base de datos:", e.message));
app.listen(PORT, () => console.log(`petra-social-api escuchando en ${PORT}`));
