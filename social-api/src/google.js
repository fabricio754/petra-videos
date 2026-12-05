// YouTube: comentarios (Data API v3) y métricas (YouTube Analytics API).
import { getToken, saveToken } from "./store.js";
import { marca } from "./marca.js";

const SCOPES = [
  "https://www.googleapis.com/auth/youtube.force-ssl",
  "https://www.googleapis.com/auth/yt-analytics.readonly",
];

export function googleAuthUrl(redirectUri, state) {
  const p = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

export async function googleExchange(code, redirectUri) {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  const j = await r.json();
  if (!r.ok || !j.refresh_token) throw new Error(`Google no devolvió refresh_token: ${JSON.stringify(j)}`);
  await saveToken("google", { refresh_token: j.refresh_token, saved_at: new Date().toISOString() });
  cache.delete(marca().id); // nueva cuenta: olvidar el token anterior
  return true;
}

// Un token en memoria por marca (sp / inm).
const cache = new Map();
async function accessToken() {
  const cached = cache.get(marca().id);
  if (cached?.token && Date.now() < cached.exp - 60_000) return cached.token;
  const t = await getToken("google");
  if (!t?.refresh_token) throw new Error("YouTube no está autorizado todavía. Abre /oauth/google/start.");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      refresh_token: t.refresh_token,
      grant_type: "refresh_token",
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`No se pudo renovar el acceso a YouTube: ${JSON.stringify(j)}`);
  cache.set(marca().id, { token: j.access_token, exp: Date.now() + j.expires_in * 1000 });
  return j.access_token;
}

async function yt(path, { method = "GET", query = {}, body } = {}) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${path}`);
  for (const [k, v] of Object.entries(query)) if (v !== undefined) url.searchParams.set(k, String(v));
  const r = await fetch(url, {
    method,
    headers: { authorization: `Bearer ${await accessToken()}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`YouTube ${path}: ${JSON.stringify(j.error ?? j)}`);
  return j;
}

export async function ytChannel() {
  const j = await yt("channels", { query: { part: "snippet,statistics,contentDetails", mine: true } });
  const c = j.items?.[0];
  if (!c) throw new Error("La cuenta autorizada no tiene canal de YouTube.");
  return {
    channel_id: c.id,
    nombre: c.snippet.title,
    suscriptores: Number(c.statistics.subscriberCount),
    videos: Number(c.statistics.videoCount),
    uploads_playlist: c.contentDetails.relatedPlaylists.uploads,
  };
}

export async function ytRecentVideos(days = 7, max = 25) {
  const ch = await ytChannel();
  const since = Date.now() - days * 86400_000;
  const j = await yt("playlistItems", { query: { part: "contentDetails,snippet", playlistId: ch.uploads_playlist, maxResults: Math.min(max, 50) } });
  const items = (j.items ?? [])
    .map((i) => ({ video_id: i.contentDetails.videoId, titulo: i.snippet.title, publicado: i.contentDetails.videoPublishedAt }))
    .filter((v) => v.publicado && new Date(v.publicado).getTime() >= since);
  if (!items.length) return [];
  const s = await yt("videos", { query: { part: "statistics", id: items.map((v) => v.video_id).join(",") } });
  const stats = Object.fromEntries((s.items ?? []).map((v) => [v.id, v.statistics]));
  return items.map((v) => ({
    ...v,
    vistas: Number(stats[v.video_id]?.viewCount ?? 0),
    me_gusta: Number(stats[v.video_id]?.likeCount ?? 0),
    comentarios: Number(stats[v.video_id]?.commentCount ?? 0),
  }));
}

export async function ytListComments({ video_id, days = 3, max = 50 }) {
  const query = { part: "snippet,replies", maxResults: Math.min(max, 100), order: "time", textFormat: "plainText" };
  if (video_id) query.videoId = video_id;
  else query.allThreadsRelatedToChannelId = (await ytChannel()).channel_id;
  const j = await yt("commentThreads", { query });
  const since = Date.now() - days * 86400_000;
  const myChannel = video_id ? null : query.allThreadsRelatedToChannelId;
  return (j.items ?? [])
    .map((t) => {
      const c = t.snippet.topLevelComment.snippet;
      const replies = (t.replies?.comments ?? []).map((r) => ({
        autor: r.snippet.authorDisplayName,
        es_la_marca: myChannel ? r.snippet.authorChannelId?.value === myChannel : undefined,
        texto: r.snippet.textDisplay,
      }));
      return {
        comment_id: t.snippet.topLevelComment.id,
        video_id: c.videoId,
        autor: c.authorDisplayName,
        es_la_marca: myChannel ? c.authorChannelId?.value === myChannel : undefined,
        texto: c.textDisplay,
        fecha: c.publishedAt,
        respuestas: replies,
        ya_respondido_por_la_marca: replies.some((r) => r.es_la_marca),
      };
    })
    .filter((c) => new Date(c.fecha).getTime() >= since);
}

export async function ytReply(parent_id, text) {
  const j = await yt("comments", { method: "POST", query: { part: "snippet" }, body: { snippet: { parentId: parent_id, textOriginal: text } } });
  return { reply_id: j.id, texto: j.snippet.textDisplay };
}

export async function ytCommentOnVideo(video_id, text) {
  const ch = await ytChannel();
  const j = await yt("commentThreads", {
    method: "POST",
    query: { part: "snippet" },
    body: { snippet: { channelId: ch.channel_id, videoId: video_id, topLevelComment: { snippet: { textOriginal: text } } } },
  });
  return { comment_id: j.snippet.topLevelComment.id };
}

export async function ytAnalytics({ start_date, end_date, video_ids }) {
  const token = await accessToken();
  const base = { ids: "channel==MINE", startDate: start_date, endDate: end_date };
  async function q(params) {
    const url = new URL("https://youtubeanalytics.googleapis.com/v2/reports");
    for (const [k, v] of Object.entries({ ...base, ...params })) if (v) url.searchParams.set(k, v);
    const r = await fetch(url, { headers: { authorization: `Bearer ${token}` } });
    const j = await r.json();
    if (!r.ok) throw new Error(`YouTube Analytics: ${JSON.stringify(j.error ?? j)}`);
    const cols = j.columnHeaders.map((c) => c.name);
    return (j.rows ?? []).map((row) => Object.fromEntries(row.map((v, i) => [cols[i], v])));
  }
  const filters = video_ids?.length ? `video==${video_ids.join(",")}` : undefined;
  const por_video = await q({
    dimensions: "video",
    metrics: "views,averageViewDuration,averageViewPercentage,likes,comments,shares,subscribersGained",
    filters,
    sort: "-views",
    maxResults: "50",
  });
  const paises = await q({ dimensions: "country", metrics: "views", sort: "-views", maxResults: "10" });
  const genero_edad = await q({ dimensions: "ageGroup,gender", metrics: "viewerPercentage" });
  return { por_video, paises, genero_edad };
}

// ---------- Retención (curva de audiencia) y fuentes de tráfico ----------
// Duración ISO 8601 (PT1M5S) a segundos.
function isoDurToSec(d) {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/.exec(d || "");
  if (!m) return null;
  return (+(m[1] || 0)) * 86400 + (+(m[2] || 0)) * 3600 + (+(m[3] || 0)) * 60 + (+(m[4] || 0));
}

// Valor de la curva en el segundo t (interpolación lineal entre puntos de elapsedVideoTimeRatio).
export function curveAt(curve, durSec, t, key) {
  if (!curve.length || !durSec) return null;
  const x = t / durSec;
  if (x > 1) return null; // el video dura menos que t
  const pts = curve.filter((p) => p[key] != null);
  if (!pts.length) return null;
  if (x <= pts[0].ratio) return pts[0][key];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (x <= b.ratio) return a[key] + ((b[key] - a[key]) * (x - a.ratio)) / (b.ratio - a.ratio);
  }
  return pts[pts.length - 1][key];
}

async function ytaReport(params) {
  const url = new URL("https://youtubeanalytics.googleapis.com/v2/reports");
  for (const [k, v] of Object.entries({ ids: "channel==MINE", ...params })) if (v) url.searchParams.set(k, v);
  const r = await fetch(url, { headers: { authorization: `Bearer ${await accessToken()}` } });
  const j = await r.json();
  if (!r.ok) {
    const msg = JSON.stringify(j.error ?? j);
    if (r.status === 403 && /scope|insufficient/i.test(msg))
      throw new Error(`Falta el permiso yt-analytics.readonly en la autorización de Google. Reautoriza en /oauth/google/start. Detalle: ${msg}`);
    throw new Error(`YouTube Analytics: ${msg}`);
  }
  const cols = j.columnHeaders.map((c) => c.name);
  return (j.rows ?? []).map((row) => Object.fromEntries(row.map((v, i) => [cols[i], v])));
}

const round = (v, n = 3) => (v == null ? null : Math.round(v * 10 ** n) / 10 ** n);

// Retención por video. La API solo acepta UN video por consulta (filters=video==ID), así que se consulta uno por uno.
// audienceWatchRatio: fracción de espectadores que siguen viendo en ese punto (en Shorts puede pasar de 1 por las repeticiones).
// relativeRetentionPerformance: 0–1, comparado con videos de duración parecida en YouTube (0,5 = promedio).
export async function ytRetention({ video_ids, start_date, end_date, segundos = [2, 3, 6], incluir_curva = true }) {
  const v = await yt("videos", { query: { part: "contentDetails,snippet", id: video_ids.join(",") } });
  const info = Object.fromEntries(
    (v.items ?? []).map((x) => [x.id, { dur: isoDurToSec(x.contentDetails?.duration), publicado: x.snippet?.publishedAt, titulo: x.snippet?.title }]),
  );
  const hoy = new Date().toISOString().slice(0, 10);
  const out = [];
  for (const id of video_ids) {
    const i = info[id];
    if (!i) { out.push({ video_id: id, error: "Video no encontrado en el canal." }); continue; }
    const desde = start_date || (i.publicado ? i.publicado.slice(0, 10) : "2025-01-01");
    const hasta = end_date || hoy;
    try {
      const rows = await ytaReport({
        startDate: desde,
        endDate: hasta,
        dimensions: "elapsedVideoTimeRatio",
        metrics: "audienceWatchRatio,relativeRetentionPerformance",
        filters: `video==${id}`,
      });
      const curva = rows.sort((a, b) => a.elapsedVideoTimeRatio - b.elapsedVideoTimeRatio).map((r) => ({
        ratio: r.elapsedVideoTimeRatio,
        audienceWatchRatio: r.audienceWatchRatio,
        relativeRetentionPerformance: r.relativeRetentionPerformance,
      }));
      const en_segundos = Object.fromEntries(
        segundos.map((t) => [`${t}s`, {
          audienceWatchRatio: round(curveAt(curva, i.dur, t, "audienceWatchRatio")),
          relativeRetentionPerformance: round(curveAt(curva, i.dur, t, "relativeRetentionPerformance")),
        }]),
      );
      out.push({
        video_id: id,
        titulo: i.titulo,
        duracion_s: i.dur,
        desde,
        hasta,
        puntos: curva.length,
        sin_dato: curva.length === 0 ? "YouTube aún no tiene curva de retención para este video (pocas vistas o muy reciente)." : undefined,
        en_segundos,
        curva: incluir_curva ? curva.map((p) => ({ ...p, segundo: i.dur ? round(p.ratio * i.dur, 1) : null })) : undefined,
      });
    } catch (e) {
      out.push({ video_id: id, error: String(e.message || e) });
    }
  }
  return out;
}

// Fuentes de tráfico (insightTrafficSourceType), separadas por tipo de contenido (SHORTS / VIDEO_ON_DEMAND / ...).
// Sin video_ids: total del canal. Con video_ids: una consulta por video.
export async function ytTrafficSources({ start_date, end_date, video_ids }) {
  const base = {
    startDate: start_date,
    endDate: end_date,
    dimensions: "insightTrafficSourceType,creatorContentType",
    metrics: "views,estimatedMinutesWatched",
    sort: "-views",
  };
  const shape = (rows) =>
    rows.map((r) => ({ fuente: r.insightTrafficSourceType, tipo: r.creatorContentType, vistas: r.views, minutos: r.estimatedMinutesWatched }));
  if (!video_ids?.length) return { canal: shape(await ytaReport(base)) };
  const por_video = [];
  for (const id of video_ids) {
    try { por_video.push({ video_id: id, fuentes: shape(await ytaReport({ ...base, filters: `video==${id}` })) }); }
    catch (e) { por_video.push({ video_id: id, error: String(e.message || e) }); }
  }
  return { por_video };
}

// ---------- Búsqueda (para el Buscador de palabras clave) ----------
// Sugerencias de autocompletado de YouTube (lo que la gente escribe) + videos que hoy rankean para esa búsqueda.
export async function ytSearchInsights({ q, region = "CO", lang = "es", max = 10 }) {
  const sug = await fetch(
    `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&hl=${lang}&gl=${region}&q=${encodeURIComponent(q)}`,
  )
    .then((r) => r.json())
    .then((j) => j[1] ?? [])
    .catch(() => []);
  const s = await yt("search", {
    query: { part: "snippet", q, type: "video", regionCode: region, relevanceLanguage: lang, maxResults: Math.min(max, 25), order: "relevance" },
  });
  const ids = (s.items ?? []).map((i) => i.id.videoId).filter(Boolean);
  let stats = {};
  if (ids.length) {
    const v = await yt("videos", { query: { part: "statistics,contentDetails", id: ids.join(",") } });
    stats = Object.fromEntries((v.items ?? []).map((x) => [x.id, { ...x.statistics, duracion: x.contentDetails?.duration }]));
  }
  // Suscriptores de cada canal (1 unidad de cuota por llamada, hasta 50 canales).
  const canales = [...new Set((s.items ?? []).map((i) => i.snippet.channelId).filter(Boolean))];
  let subs = {};
  if (canales.length) {
    const c = await yt("channels", { query: { part: "statistics", id: canales.join(",") } }).catch(() => ({ items: [] }));
    subs = Object.fromEntries((c.items ?? []).map((x) => [x.id, x.statistics?.hiddenSubscriberCount ? null : Number(x.statistics?.subscriberCount ?? 0)]));
  }
  return {
    busqueda: q,
    sugerencias: sug,
    videos_top: (s.items ?? []).map((i) => ({
      video_id: i.id.videoId,
      titulo: i.snippet.title,
      canal: i.snippet.channelTitle,
      suscriptores_canal: subs[i.snippet.channelId] ?? null,
      publicado: i.snippet.publishedAt,
      vistas: Number(stats[i.id.videoId]?.viewCount ?? 0),
      comentarios: Number(stats[i.id.videoId]?.commentCount ?? 0),
      duracion: stats[i.id.videoId]?.duracion ?? null,
    })),
  };
}
