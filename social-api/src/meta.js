// Facebook (Página) e Instagram (cuenta profesional): comentarios por Graph API.
import { getToken, saveToken } from "./store.js";

const V = "v21.0";
const SCOPES = [
  "pages_show_list",
  "pages_read_engagement",
  "pages_manage_engagement",
  "pages_read_user_content",
  "instagram_basic",
  "instagram_manage_comments",
  "business_management",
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
  const wanted = process.env.META_PAGE_ID;
  const page = (pages.data ?? []).find((p) => (wanted ? p.id === wanted : /soy petra/i.test(p.name)));
  if (!page) {
    throw new Error(`No encontré la Página de Soy Petra entre: ${(pages.data ?? []).map((p) => `${p.name} (${p.id})`).join(", ")}`);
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
