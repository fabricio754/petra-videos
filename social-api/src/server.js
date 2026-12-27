// petra-social-api: servidor MCP remoto para los agentes de Soy Petra.
// Rutas:
//   GET  /                      estado (sin secretos)
//   GET  /oauth/google/start    autorizar YouTube (requiere ?key=SETUP_KEY)
//   GET  /oauth/meta/start      autorizar Facebook + Instagram (requiere ?key=SETUP_KEY)
//   POST /mcp/:secret           endpoint MCP (Streamable HTTP, sin estado)
//   POST /_c/:red/:evento       contador público de clics de WhatsApp (204; /_c/inm/... para INM)
//   POST /kapso/registrador     copia firmada de Kapso; si es de Del Mar, despierta al Registrador (Ultra)
//   POST /registrador/despertar aviso del panel (Bearer REGISTRADOR_DESPERTAR_TOKEN): subida de una agente; misma espera
// Marcas: MCP_SECRET abre Soy Petra (sp); MCP_SECRET_INM abre Petra Inmobiliaria (inm).
// Los /oauth/*/start aceptan ?marca=inm para autorizar las cuentas de Petra Inmobiliaria.
import crypto from "node:crypto";
import express from "express";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { initStore, tokenStatus } from "./store.js";
import { conMarca, marca, MARCAS } from "./marca.js";
import { gadsAuthUrl, gadsExchange, gadsCuenta, gadsReporte, gadsGastoHoy, gadsConsulta, gadsBuscarUbicacion, gadsCrearYoutube, gadsCambiarEstado, gadsCambiarPresupuesto } from "./googleads.js";
import { googleAuthUrl, googleExchange, ytChannel, ytRecentVideos, ytListComments, ytReply, ytCommentOnVideo, ytAnalytics, ytSearchInsights, ytRetention, ytTrafficSources } from "./google.js";
import { verVideo, leerClip } from "./video.js";
import { initClics, rutaClic, contarClics } from "./clics.js";
import { dispararBrazo } from "./brazo.js";
import { rutaRegistrador, rutaDespertar, estadoRegistrador } from "./registrador.js";
import { rutaRefrescar } from "./refrescar.js";
import { metaAuthUrl, metaExchange, metaRecentPosts, metaListComments, metaReply, metaCommentOnPost, metaMetrics } from "./meta.js";

const PORT = process.env.PORT || 10000;
const BASE_URL = (process.env.BASE_URL || "").replace(/\/$/, "");
const MCP_SECRET = process.env.MCP_SECRET;
const MCP_SECRET_INM = process.env.MCP_SECRET_INM;
const SETUP_KEY = process.env.SETUP_KEY;

const app = express();
// rawBody: Kapso firma los bytes exactos que manda (ver /kapso/registrador).
app.use(express.json({ limit: "1mb", verify: (req, _res, buf) => { req.rawBody = buf; } }));

// ---------- OAuth (una sola vez por red) ----------
const states = new Map();
function newState(provider, marcaId) {
  const s = crypto.randomBytes(16).toString("hex");
  states.set(s, { provider, marca: marcaId, exp: Date.now() + 15 * 60_000 });
  return s;
}
// Devuelve la marca del pedido si el state es válido; si no, null.
function checkState(s, provider) {
  const v = states.get(s);
  states.delete(s);
  return v && v.provider === provider && v.exp > Date.now() ? v.marca : null;
}
function marcaDe(req) {
  const m = String(req.query.marca ?? "sp");
  return MARCAS[m] ? m : null;
}
function page(title, body) {
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title>
<body style="font-family:system-ui;max-width:560px;margin:40px auto;padding:0 16px"><h2>${title}</h2>${body}</body>`;
}

const FOOT = `<hr><p style="font-size:14px"><a href="/privacidad">Política de privacidad</a> · <a href="/terminos">Términos del servicio</a> · Contacto: fabricio@petrasecondaries.com</p>`;

app.get("/", async (req, res) => {
  if (!(req.headers.accept ?? "").includes("text/html")) {
    return res.json({ servicio: "petra-social-api", ok: true, conexiones: await tokenStatus().catch(() => ({})), conexiones_inm: await conMarca("inm", () => tokenStatus()).catch(() => ({})), registrador: estadoRegistrador() });
  }
  res.send(page("Petra Social", `
<p><b>Petra Social</b> es la herramienta interna de <b>Soy Petra</b> (Petra Secondaries, Colombia) para gestionar sus propias cuentas en redes sociales: YouTube, Facebook, Instagram y TikTok.</p>
<p>Con ella el equipo de Soy Petra:</p>
<ul><li>Lee y responde los comentarios que reciben sus propios videos.</li>
<li>Consulta las métricas de sus propios videos (vistas, me gusta, comentarios, compartidos, tiempo de reproducción) para decidir qué contenido publicar.</li></ul>
<p>También la usa <b>Petra Inmobiliaria</b>, de la misma empresa, para sus propias cuentas, con permisos y datos separados.</p>
<p>Solo se conectan cuentas que pertenecen a Soy Petra o a Petra Inmobiliaria. No se publica contenido en cuentas de terceros y no se venden datos. Con Google Ads, cada marca administra solo sus propias campañas de anuncios.</p>
<p><b>Conexiones activas:</b> ${Object.entries(await tokenStatus().catch(() => ({}))).map(([k, v]) => `${k}: ${v?.conectado ? "conectado" : "pendiente"}`).join(" · ")}</p>
${FOOT}`));
});

app.get("/clip/:id.m4a", (req, res) => {
  const buf = leerClip(req.params.id);
  if (!buf) return res.status(404).end();
  res.type("audio/mp4").send(buf);
});

app.get("/privacidad", (_req, res) => res.send(page("Política de privacidad — Petra Social", `
<p>Última actualización: 1 de diciembre de 2026.</p>
<p>Petra Social es una herramienta interna de Petra Secondaries («Soy Petra», Bogotá, Colombia) que se conecta únicamente a las cuentas de redes sociales de Soy Petra (YouTube, Facebook, Instagram y TikTok) con autorización expresa de su administrador.</p>
<h3>Qué datos usamos</h3>
<ul><li>Datos públicos de las cuentas de Soy Petra (nombre, identificador, videos publicados).</li>
<li>Métricas de esos videos (vistas, me gusta, comentarios, compartidos, tiempo de reproducción).</li>
<li>Comentarios públicos que otras personas dejan en los videos de Soy Petra (nombre de usuario y texto), solo para leerlos y responderlos.</li></ul>
<h3>Para qué los usamos</h3>
<p>Para responder comentarios como la marca y para medir qué contenido funciona mejor. No vendemos ni compartimos estos datos con terceros, no los usamos para publicidad y no creamos perfiles de personas.</p>
<h3>Dónde se guardan</h3>
<p>Los permisos (tokens) se guardan cifrados en tránsito en una base de datos privada (Render, EE. UU.). Las métricas se copian a nuestro espacio de trabajo interno. Los comentarios no se almacenan de forma permanente.</p>
<h3>Cómo eliminar los datos</h3>
<p>El administrador puede revocar el acceso en cualquier momento desde la configuración de cada red (Google, Meta o TikTok). Cualquier persona puede pedir que eliminemos datos suyos escribiendo a fabricio@petrasecondaries.com; respondemos en un máximo de 15 días hábiles.</p>
<h3>Contacto</h3><p>fabricio@petrasecondaries.com</p>${FOOT}`)));

app.get("/terminos", (_req, res) => res.send(page("Términos del servicio — Petra Social", `
<p>Última actualización: 1 de diciembre de 2026.</p>
<p>Petra Social es una herramienta de uso interno de Petra Secondaries («Soy Petra»). Solo pueden usarla miembros autorizados del equipo de Soy Petra y solo sobre las cuentas de redes sociales de Soy Petra.</p>
<ul><li>El uso debe cumplir las condiciones de YouTube, Meta y TikTok.</li>
<li>Las respuestas a comentarios se publican en nombre de Soy Petra y deben ser respetuosas y veraces.</li>
<li>No se permite usar la herramienta para enviar spam, recopilar datos de terceros ni publicar en cuentas ajenas.</li>
<li>Soy Petra puede suspender el acceso en cualquier momento.</li></ul>
<p>Contacto: fabricio@petrasecondaries.com</p>${FOOT}`)));

// Contador de clics de los botones de WhatsApp (sendBeacon). Siempre 204.
app.post("/_c/:a/:b/:c?", rutaClic);

// Copia de Kapso (número de Petra): despierta al «SP · Registrador» cuando escribe Del Mar.
app.post("/kapso/registrador", rutaRegistrador);
// Aviso del panel (subida de una agente): misma espera y mismo disparo. Bearer REGISTRADOR_DESPERTAR_TOKEN.
app.post("/registrador/despertar", rutaDespertar);
// «Actualizar datos» del panel: números de IG, FB y YouTube de una marca (clave del panel).
app.post("/metricas/refrescar", rutaRefrescar);

// Verificación de dominio por archivo (TikTok y otros): TIKTOK_VERIFY_FILE="nombre.txt|contenido"
app.get("/:file([A-Za-z0-9_\\-]+\\.txt)", (req, res, next) => {
  const [name, content] = (process.env.TIKTOK_VERIFY_FILE ?? "").split("|");
  if (name && req.params.file === name) return res.type("text/plain").send(content ?? "");
  next();
});

app.get("/oauth/google/start", (req, res) => {
  if (!SETUP_KEY || req.query.key !== SETUP_KEY) return res.status(403).send(page("Sin permiso", "<p>Falta la clave de configuración.</p>"));
  const m = marcaDe(req);
  if (!m) return res.status(400).send(page("Marca desconocida", "<p>Usa marca=sp o marca=inm.</p>"));
  res.redirect(googleAuthUrl(`${BASE_URL}/oauth/google/callback`, newState("google", m)));
});
app.get("/oauth/google/callback", async (req, res) => {
  try {
    const m = checkState(req.query.state, "google");
    if (!m) throw new Error("La solicitud venció. Vuelve a empezar.");
    const ch = await conMarca(m, async () => {
      await googleExchange(req.query.code, `${BASE_URL}/oauth/google/callback`);
      return ytChannel();
    });
    res.send(page("YouTube conectado ✅", `<p>Marca: <b>${MARCAS[m].nombre}</b><br>Canal: <b>${ch.nombre}</b>. Ya puedes cerrar esta pestaña.</p>`));
  } catch (e) {
    res.status(400).send(page("No se pudo conectar YouTube", `<pre>${String(e.message).slice(0, 800)}</pre>`));
  }
});

app.get("/oauth/meta/start", (req, res) => {
  if (!SETUP_KEY || req.query.key !== SETUP_KEY) return res.status(403).send(page("Sin permiso", "<p>Falta la clave de configuración.</p>"));
  const m = marcaDe(req);
  if (!m) return res.status(400).send(page("Marca desconocida", "<p>Usa marca=sp o marca=inm.</p>"));
  res.redirect(metaAuthUrl(`${BASE_URL}/oauth/meta/callback`, newState("meta", m)));
});
app.get("/oauth/meta/callback", async (req, res) => {
  try {
    const m = checkState(req.query.state, "meta");
    if (!m) throw new Error("La solicitud venció. Vuelve a empezar.");
    const r = await conMarca(m, () => metaExchange(req.query.code, `${BASE_URL}/oauth/meta/callback`));
    res.send(page("Facebook e Instagram conectados ✅", `<p>Marca: <b>${MARCAS[m].nombre}</b><br>Página: <b>${r.page}</b><br>Instagram: <b>${r.instagram ?? "no vinculado"}</b>. Ya puedes cerrar esta pestaña.</p>`));
  } catch (e) {
    res.status(400).send(page("No se pudo conectar Facebook/Instagram", `<pre>${String(e.message).slice(0, 800)}</pre>`));
  }
});

app.get("/oauth/gads/start", (req, res) => {
  if (!SETUP_KEY || req.query.key !== SETUP_KEY) return res.status(403).send(page("Sin permiso", "<p>Falta la clave de configuración.</p>"));
  const m = marcaDe(req);
  if (!m) return res.status(400).send(page("Marca desconocida", "<p>Usa marca=sp o marca=inm.</p>"));
  res.redirect(gadsAuthUrl(`${BASE_URL}/oauth/gads/callback`, newState("gads", m)));
});
app.get("/oauth/gads/callback", async (req, res) => {
  try {
    const m = checkState(req.query.state, "gads");
    if (!m) throw new Error("La solicitud venció. Vuelve a empezar.");
    const c = await conMarca(m, async () => {
      await gadsExchange(req.query.code, `${BASE_URL}/oauth/gads/callback`);
      return gadsCuenta().catch((e) => ({ nombre: `(autorizado; la cuenta aún no responde: ${e.message.slice(0, 300)})` }));
    });
    res.send(page("Google Ads conectado ✅", `<p>Marca: <b>${MARCAS[m].nombre}</b><br>Cuenta: <b>${c.nombre ?? ""}</b> ${c.id ?? ""}. Ya puedes cerrar esta pestaña.</p>`));
  } catch (e) {
    res.status(400).send(page("No se pudo conectar Google Ads", `<pre>${String(e.message).slice(0, 800)}</pre>`));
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
  const M = marca().nombre;
  const s = new McpServer({ name: marca().id === "inm" ? "petra-social-inm" : "petra-social-api", version: "0.2.0" });

  s.tool("estado_conexiones", "Dice qué redes están autorizadas (YouTube, Facebook/Instagram).", {}, wrap(() => tokenStatus()));

  // YouTube
  s.tool("youtube_canal", `Datos del canal de YouTube de ${M} (suscriptores, videos).`, {}, wrap(() => ytChannel()));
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
    `Responde públicamente a un comentario de YouTube como el canal de ${M}.`,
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

  s.tool(
    "youtube_retencion",
    "Retención de audiencia de YouTube por video (máx. 10): curva completa (elapsedVideoTimeRatio) con audienceWatchRatio (fracción que sigue viendo; en Shorts puede pasar de 1 por repeticiones) y relativeRetentionPerformance (0–1 frente a videos de duración parecida; 0,5 = promedio), y los valores en 2 s, 3 s y 6 s calculados con la duración del video. Fechas AAAA-MM-DD opcionales (por defecto: desde que se publicó hasta hoy). Si un video aún no tiene datos, lo dice en sin_dato.",
    {
      video_ids: z.array(z.string()).min(1).max(10),
      desde: z.string().optional(),
      hasta: z.string().optional(),
      segundos: z.array(z.number().positive()).max(10).default([2, 3, 6]),
      incluir_curva: z.boolean().default(true),
    },
    wrap(({ video_ids, desde, hasta, segundos, incluir_curva }) =>
      ytRetention({ video_ids, start_date: desde, end_date: hasta, segundos, incluir_curva }),
    ),
  );

  s.tool(
    "youtube_fuentes_trafico",
    "Fuentes de tráfico de YouTube (insightTrafficSourceType: SHORTS = feed de Shorts, YT_SEARCH, BROWSE, EXT_URL, etc.) con vistas y minutos, separadas por tipo de contenido (SHORTS / VIDEO_ON_DEMAND). Sin video_ids da el total del canal; con video_ids, una por video. Fechas AAAA-MM-DD.",
    { desde: z.string(), hasta: z.string(), video_ids: z.array(z.string()).max(10).optional() },
    wrap(({ desde, hasta, video_ids }) => ytTrafficSources({ start_date: desde, end_date: hasta, video_ids })),
  );

  s.tool(
    "youtube_buscar",
    "Para el Buscador de palabras clave: dada una búsqueda, devuelve las sugerencias de autocompletado de YouTube en Colombia (lo que la gente escribe) y los videos que hoy rankean para esa búsqueda, con vistas, comentarios, duración y suscriptores del canal.",
    { q: z.string().min(2), region: z.string().default("CO"), max: z.number().int().min(1).max(25).default(10) },
    wrap(({ q, region, max }) => ytSearchInsights({ q, region, max })),
  );

  // Facebook / Instagram
  s.tool(
    "meta_publicaciones_recientes",
    `Publicaciones/reels recientes de la Página de Facebook o de Instagram de ${M}, con su post_id.`,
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
    `Responde públicamente a un comentario de Facebook o Instagram como la marca ${M}.`,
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
    `Métricas de Facebook o Instagram de ${M} en los últimos N días: por publicación/reel (vistas, alcance, likes, comentarios, compartidos, guardados, tiempo de reproducción) y de la cuenta/Página (alcance, visitas al perfil, clics al enlace, seguidores).`,
    { red: RED_META, dias: z.number().int().min(1).max(30).default(7) },
    wrap(({ red, dias }) => metaMetrics({ red, days: dias })),
  );
  s.tool(
    "contador_whatsapp",
    `Clics en los botones de WhatsApp de ${M} en los últimos N días (hora de Bogotá): totales por evento (visita, toque, copia), por red y por día. Sin bots. Reemplaza leer los logs de Render.`,
    { dias: z.number().int().min(1).max(90).default(7) },
    wrap(({ dias }) => contarClics(marca().id, dias)),
  );
  // Ver videos ajenos (Cazador, Desarmador)

  // Google Ads (solo YouTube). Todo nace pausado; activar exige la orden «activar» de Fabricio.
  s.tool("gads_cuenta", `Cuenta de Google Ads de ${M}: nombre, moneda, zona horaria y tope diario de seguridad.`, {}, wrap(() => gadsCuenta()));
  s.tool(
    "gads_reporte",
    "Métricas de Google Ads (YouTube) entre dos fechas (AAAA-MM-DD) por campaña, grupo o anuncio: impresiones, clics, gasto en COP, conversiones, CTR y CPC.",
    { desde: z.string(), hasta: z.string(), nivel: z.enum(["campana", "grupo", "anuncio"]).default("campana"), por_dia: z.boolean().default(false) },
    wrap((a) => gadsReporte(a)),
  );
  s.tool("gads_gasto_hoy", "Freno de seguridad: gasto de hoy por campaña frente a su presupuesto diario y al tope. Marca ALERTA si se pasa.", {}, wrap(() => gadsGastoHoy()));
  s.tool("gads_consulta", "Consulta GAQL libre de solo lectura (SELECT ...) sobre la cuenta de Google Ads.", { query: z.string().min(10) }, wrap(({ query }) => gadsConsulta(query)));
  s.tool("gads_buscar_ubicacion", "Busca el id de una ciudad o zona de Colombia para usar en «ubicaciones».", { nombre: z.string().min(2) }, wrap(({ nombre }) => gadsBuscarUbicacion(nombre)));
  s.tool(
    "gads_crear_youtube",
    "Crea una campaña de YouTube (Shorts, in-feed e in-stream; tipo Demand Gen) PAUSADA con un video ya subido al canal: id del video, logo cuadrado (URL), títulos (≤40), títulos largos (≤90), descripciones (≤90). Usa solo_validar=true para revisar sin crear.",
    {
      nombre: z.string().min(3),
      presupuesto_diario_cop: z.number().int().positive(),
      url_final: z.string().url(),
      youtube_video_id: z.string().min(5),
      logo_url: z.string().url(),
      nombre_negocio: z.string().min(2).max(25),
      titulos: z.array(z.string()).min(1).max(5),
      titulos_largos: z.array(z.string()).min(1).max(5),
      descripciones: z.array(z.string()).min(1).max(5),
      ubicaciones: z.array(z.string()).optional(),
      solo_validar: z.boolean().default(false),
    },
    wrap((a) => gadsCrearYoutube(a)),
  );
  s.tool(
    "gads_cambiar_estado",
    "Pausa (PAUSED) o activa (ENABLED) una campaña. Pausar siempre se puede. Activar exige copiar en orden_fabricio el mensaje de Fabricio con la palabra «activar».",
    { campana_id: z.string(), estado: z.enum(["PAUSED", "ENABLED"]), orden_fabricio: z.string().optional() },
    wrap((a) => gadsCambiarEstado(a)),
  );
  s.tool(
    "gads_cambiar_presupuesto",
    "Cambia el presupuesto diario (COP) de una campaña, sin pasar el tope de seguridad.",
    { campana_id: z.string(), presupuesto_diario_cop: z.number().int().positive() },
    wrap((a) => gadsCambiarPresupuesto(a)),
  );
  // Solo Soy Petra: el Constructor dispara al Brazo de la cuenta Ultra para que ejecute ya sus órdenes.
  if (marca().id === "sp") {
    s.tool(
      "disparar_brazo",
      "Solo para el Constructor: hace que el «Brazo del Constructor» (cuenta Ultra) corra YA y ejecute las órdenes Pendiente de «🛠️ Órdenes para Ultra». Primero escribe la orden en Notion, después llama esto. Máximo un disparo cada 30 s.",
      { motivo: z.string().max(300).optional() },
      wrap((a) => dispararBrazo(a)),
    );
  }
  s.tool(
    "ver_video",
    "Para el Cazador y el Desarmador: baja un video público de TikTok, Instagram (Reel), Facebook (Reel o video) o YouTube (Short) y devuelve sus cuadros como imágenes (denso en el gancho 0–3 s y luego a lo largo de todo el video), la transcripción del audio con tiempos, la canción (según la red y reconocida por su sonido), cómo arranca el audio en el gancho, lo que se oye (audio_escuchado: sonidos con tiempos como música, risas o efectos, la voz por frases y el volumen segundo a segundo), el texto de la publicación y sus números. Tú miras los cuadros y describes el gancho visual, las tomas y el texto en pantalla. Si los cuadros no caben en una respuesta, llegan por partes: pide la siguiente con la misma url y parte=2, 3… El video no se guarda; los cuadros quedan 15 min en memoria para servir las partes.",
    { url: z.string().url(), max_cuadros: z.number().int().min(6).max(30).default(20), parte: z.number().int().min(1).default(1) },
    async (args) => {
      try {
        return await verVideo(args);
      } catch (e) {
        return fail(e);
      }
    },
  );
  return s;
}

app.all("/mcp/:secret", async (req, res) => {
  let m = null;
  if (MCP_SECRET && req.params.secret === MCP_SECRET) m = "sp";
  else if (MCP_SECRET_INM && req.params.secret === MCP_SECRET_INM) m = "inm";
  if (!m) return res.status(404).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Usa POST" });
  return conMarca(m, () => atenderMcp(req, res));
});

async function atenderMcp(req, res) {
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
}

await initStore().catch((e) => console.error("No se pudo preparar la base de datos:", e.message));
await initClics();
app.listen(PORT, () => console.log(`petra-social-api escuchando en ${PORT}`));
