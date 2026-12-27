// Facebook (Página) e Instagram (cuenta profesional): comentarios por Graph API.
import { getToken, saveToken } from "./store.js";
import { marca } from "./marca.js";

const V = "v21.0";
const SCOPES = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_engagement",
  "pages_read_user_content",
  "instagram_basic",
  "instagram_manage_comments",
  "business_management",
  "read_insights",
  "instagram_manage_insights",
];

export function metaAuthUrl(redirectUri, state) {
  const p = new URLSearchParams({
    client_id: process.env.META_APP_ID,
    redirect_uri: redirectUri,
    state,
    response_type: "code",
  });
  // Inicio de sesión con Facebook para empresas: usa config_id si existe; si no, scope clásico.
  if (process.env.META_CONFIG_ID) p.set("config_id", process.env.META_CONFIG_ID);
  else p.set("scope", SCOPES.join(","));
  return `https://www.facebook.com/${V}/dialog/oauth?${p}`;
}

async function graph(path, { method = "GET", query = {}, token } = {}) {
  const url = new URL(`https://graph.facebook.com/${V}/${path}`);
  for (const [k, v] of Object.entries(query)) if (v !== undefined) url.searchParams.set(k, String(v));
  if (token) url.searchParams.set("access_token", token);
  const r = await fetch(url, { method });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(`Meta ${path}: ${JSON.stringify(j.error ?? j)}`);
  return j;
}

export async function metaExchange(code, redirectUri) {
  const short = await graph("oauth/access_token", {
    query: { client_id: process.env.META_APP_ID, client_secret: process.env.META_APP_SECRET, redirect_uri: redirectUri, code },
  });
  const long = await graph("oauth/access_token", {
    query: {
      grant_type: "fb_exchange_token",
      client_id: process.env.META_APP_ID,
      client_secret: process.env.META_APP_SECRET,
      fb_exchange_token: short.access_token,
    },
  });
  const pages = await graph("me/accounts", { query: { fields: "id,name,access_token,instagram_business_account{id,username}" }, token: long.access_token });
  const m = marca();
  const wanted = m.pagina();
  const page = (pages.data ?? []).find((p) => (wanted ? p.id === wanted : m.patron.test(p.name)));
  if (!page) {
    throw new Error(`No encontré la Página de ${m.nombre} entre: ${(pages.data ?? []).map((p) => `${p.name} (${p.id})`).join(", ")}`);
  }
  await saveToken("meta", {
    page_id: page.id,
    page_name: page.name,
    page_token: page.access_token, // token de Página derivado de un token largo: no vence
    ig_user_id: page.instagram_business_account?.id ?? null,
    ig_username: page.instagram_business_account?.username ?? null,
    saved_at: new Date().toISOString(),
  });
  return { page: page.name, instagram: page.instagram_business_account?.username ?? null };
}

async function meta() {
  const t = await getToken("meta");
  if (!t?.page_token) throw new Error("Facebook/Instagram no están autorizados todavía. Abre /oauth/meta/start.");
  return t;
}

export async function metaRecentPosts({ red, days = 7 }) {
  const t = await meta();
  const since = Math.floor((Date.now() - days * 86400_000) / 1000);
  if (red === "instagram") {
    const j = await graph(`${t.ig_user_id}/media`, {
      query: { fields: "id,caption,media_type,permalink,timestamp,comments_count,like_count", limit: 50 },
      token: t.page_token,
    });
    return (j.data ?? [])
      .filter((m) => new Date(m.timestamp).getTime() / 1000 >= since)
      .map((m) => ({ post_id: m.id, tipo: m.media_type, enlace: m.permalink, fecha: m.timestamp, comentarios: m.comments_count, me_gusta: m.like_count, texto: (m.caption ?? "").slice(0, 120) }));
  }
  const j = await graph(`${t.page_id}/posts`, {
    query: { fields: "id,message,permalink_url,created_time,comments.summary(true).limit(0)", since, limit: 50 },
    token: t.page_token,
  });
  const reels = await graph(`${t.page_id}/video_reels`, {
    query: { fields: "id,description,permalink_url,created_time", since, limit: 50 },
    token: t.page_token,
  }).catch(() => ({ data: [] }));
  const posts = (j.data ?? []).map((p) => ({ post_id: p.id, enlace: p.permalink_url, fecha: p.created_time, comentarios: p.comments?.summary?.total_count ?? null, texto: (p.message ?? "").slice(0, 120) }));
  const rs = (reels.data ?? []).map((r) => ({ post_id: r.id, tipo: "REEL", enlace: r.permalink_url ? `https://www.facebook.com${r.permalink_url}` : null, fecha: r.created_time, texto: (r.description ?? "").slice(0, 120) }));
  return [...rs, ...posts];
}

export async function metaListComments({ red, post_id }) {
  const t = await meta();
  if (red === "instagram") {
    const j = await graph(`${post_id}/comments`, {
      query: { fields: "id,text,username,timestamp,replies{id,text,username,timestamp}", limit: 50 },
      token: t.page_token,
    });
    return (j.data ?? []).map((c) => {
      const replies = (c.replies?.data ?? []).map((r) => ({ autor: r.username, texto: r.text, es_la_marca: r.username === t.ig_username }));
      return {
        comment_id: c.id,
        autor: c.username,
        es_la_marca: c.username === t.ig_username,
        texto: c.text,
        fecha: c.timestamp,
        respuestas: replies,
        ya_respondido_por_la_marca: replies.some((r) => r.es_la_marca),
      };
    });
  }
  const j = await graph(`${post_id}/comments`, {
    query: { fields: "id,message,from,created_time,comments{id,message,from,created_time}", filter: "toplevel", limit: 50 },
    token: t.page_token,
  });
  return (j.data ?? []).map((c) => {
    const replies = (c.comments?.data ?? []).map((r) => ({ autor: r.from?.name ?? "(sin nombre)", texto: r.message, es_la_marca: r.from?.id === t.page_id }));
    return {
      comment_id: c.id,
      autor: c.from?.name ?? "(sin nombre)",
      es_la_marca: c.from?.id === t.page_id,
      texto: c.message,
      fecha: c.created_time,
      respuestas: replies,
      ya_respondido_por_la_marca: replies.some((r) => r.es_la_marca),
    };
  });
}

export async function metaReply({ red, comment_id, text }) {
  const t = await meta();
  if (red === "instagram") {
    const j = await graph(`${comment_id}/replies`, { method: "POST", query: { message: text }, token: t.page_token });
    return { reply_id: j.id };
  }
  const j = await graph(`${comment_id}/comments`, { method: "POST", query: { message: text }, token: t.page_token });
  return { reply_id: j.id };
}

export async function metaCommentOnPost({ red, post_id, text }) {
  const t = await meta();
  const path = red === "instagram" ? `${post_id}/comments` : `${post_id}/comments`;
  const j = await graph(path, { method: "POST", query: { message: text }, token: t.page_token });
  return { comment_id: j.id };
}

// ---------- Métricas (insights) ----------
// Cada métrica se pide por separado: si Meta retira o renombra una, las demás siguen funcionando.
async function tryMetric(path, query, token) {
  try {
    const j = await graph(path, { query, token });
    return j.data ?? [];
  } catch (e) {
    return { error: String(e.message).slice(0, 160) };
  }
}

function sumValues(item) {
  if (!item) return null;
  if (item.total_value) return item.total_value.value ?? null;
  const vals = item.values ?? [];
  if (!vals.length) return null;
  if (vals.length === 1) return typeof vals[0].value === "object" ? vals[0].value : vals[0].value;
  return vals.reduce((a, v) => a + (typeof v.value === "number" ? v.value : 0), 0);
}

const IG_MEDIA_METRICS = ["views", "reach", "likes", "comments", "shares", "saved", "total_interactions", "ig_reels_avg_watch_time", "ig_reels_video_view_total_time"];
const IG_ACCOUNT_METRICS = ["reach", "views", "accounts_engaged", "total_interactions", "profile_views", "website_clicks", "profile_links_taps", "follows_and_unfollows"];
const FB_PAGE_METRICS = ["page_impressions_unique", "page_post_engagements", "page_views_total", "page_daily_follows_unique", "page_video_views"];

// Corre fn sobre items con a lo más n llamadas a la vez; respeta el orden de items.
async function enParalelo(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  const trabajador = async () => {
    while (i < items.length) {
      const k = i++;
      out[k] = await fn(items[k]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, trabajador));
  return out;
}

export async function metaMetrics({ red, days = 7 }) {
  const t = await meta();
  const until = Math.floor(Date.now() / 1000);
  const since = until - days * 86400;
  const posts = await metaRecentPosts({ red, days });

  if (red === "instagram") {
    // Todas las métricas de un reel en una sola llamada y varios reels a la vez: así 30 días
    // caben en el tiempo límite. Si Meta rechaza la llamada junta, se piden una por una.
    const por_publicacion = await enParalelo(posts, 8, async (p) => {
      const row = { post_id: p.post_id, fecha: p.fecha, enlace: p.enlace, texto: p.texto };
      const juntas = await tryMetric(`${p.post_id}/insights`, { metric: IG_MEDIA_METRICS.join(",") }, t.page_token);
      if (Array.isArray(juntas)) {
        for (const m of IG_MEDIA_METRICS) row[m] = sumValues(juntas.find((it) => it.name === m));
      } else {
        for (const m of IG_MEDIA_METRICS) {
          const d = await tryMetric(`${p.post_id}/insights`, { metric: m }, t.page_token);
          row[m] = Array.isArray(d) ? sumValues(d[0]) : null;
        }
      }
      return row;
    });
    const cuenta = {};
    for (const m of IG_ACCOUNT_METRICS) {
      const d = await tryMetric(`${t.ig_user_id}/insights`, { metric: m, period: "day", metric_type: "total_value", since, until }, t.page_token);
      cuenta[m] = Array.isArray(d) ? sumValues(d[0]) : null;
    }
    const perfil = await graph(t.ig_user_id, { query: { fields: "followers_count,media_count" }, token: t.page_token }).catch(() => ({}));
    cuenta.seguidores = perfil.followers_count ?? null;
    return { red, desde: new Date(since * 1000).toISOString().slice(0, 10), dias: days, cuenta, por_publicacion };
  }

  // Facebook: reels (video_insights) + Página
  const por_publicacion = await enParalelo(posts.filter((x) => x.tipo === "REEL"), 8, async (p) => {
    const d = await tryMetric(`${p.post_id}/video_insights`, {}, t.page_token);
    const row = { post_id: p.post_id, fecha: p.fecha, enlace: p.enlace, texto: p.texto };
    if (Array.isArray(d)) for (const it of d) row[it.name] = sumValues(it);
    else row.error = d.error;
    return row;
  });
  const pagina = {};
  for (const m of FB_PAGE_METRICS) {
    const d = await tryMetric(`${t.page_id}/insights`, { metric: m, period: "day", since, until }, t.page_token);
    pagina[m] = Array.isArray(d) ? sumValues(d[0]) : null;
  }
  const info = await graph(t.page_id, { query: { fields: "followers_count,fan_count" }, token: t.page_token }).catch(() => ({}));
  pagina.seguidores = info.followers_count ?? info.fan_count ?? null;
  return { red, desde: new Date(since * 1000).toISOString().slice(0, 10), dias: days, pagina, por_publicacion };
}
