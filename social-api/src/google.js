// YouTube: comentarios (Data API v3) y métricas (YouTube Analytics API).
import { getToken, saveToken } from "./store.js";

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
  cached = { token: null, exp: 0 }; // nueva cuenta: olvidar el token anterior
  return true;
}

let cached = { token: null, exp: 0 };
async function accessToken() {
  if (cached.token && Date.now() < cached.exp - 60_000) return cached.token;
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
  cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return cached.token;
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
  return {
    busqueda: q,
    sugerencias: sug,
    videos_top: (s.items ?? []).map((i) => ({
      video_id: i.id.videoId,
      titulo: i.snippet.title,
      canal: i.snippet.channelTitle,
      publicado: i.snippet.publishedAt,
      vistas: Number(stats[i.id.videoId]?.viewCount ?? 0),
      comentarios: Number(stats[i.id.videoId]?.commentCount ?? 0),
      duracion: stats[i.id.videoId]?.duracion ?? null,
    })),
  };
}
