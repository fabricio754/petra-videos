// Google Ads (Búsqueda, Display y YouTube) por la API oficial de Google Ads (REST).
// Muralla: cada marca usa su propio token («gads» / «inm:gads») y su propia cuenta de anuncios.
// Seguridad: todo lo que se crea nace PAUSADO; activar exige la orden escrita de Fabricio («activar»);
// ningún presupuesto diario puede pasar el tope GADS_TOPE_DIARIO_COP.
import { getToken, saveToken } from "./store.js";
import { marca } from "./marca.js";

const VERSION = process.env.GADS_API_VERSION || "v26";
const API = `https://googleads.googleapis.com/${VERSION}`;
const SCOPE = "https://www.googleapis.com/auth/adwords";
const TOPE_DIARIO_COP = Number(process.env.GADS_TOPE_DIARIO_COP || 50000);
const COLOMBIA = "geoTargetConstants/2170";
const ESPANOL = "languageConstants/1003";
const MICROS = 1_000_000;

// Cuenta de anuncios de cada marca (sin guiones). INM: Petra Inmobiliaria 6828928298.
function cuenta() {
  const m = marca().id;
  const id = m === "inm" ? process.env.GADS_CUSTOMER_ID_INM || "6828928298" : process.env.GADS_CUSTOMER_ID;
  if (!id) throw new Error(`No hay cuenta de Google Ads configurada para ${marca().nombre}.`);
  return String(id).replace(/-/g, "");
}

// ---------- OAuth (una vez por marca) ----------
export function gadsAuthUrl(redirectUri, state) {
  const p = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPE,
    access_type: "offline",
    prompt: "consent",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

export async function gadsExchange(code, redirectUri) {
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
  await saveToken("gads", { refresh_token: j.refresh_token, saved_at: new Date().toISOString() });
  cache.delete(marca().id);
  return true;
}

const cache = new Map();
async function accessToken() {
  const c = cache.get(marca().id);
  if (c?.token && Date.now() < c.exp - 60_000) return c.token;
  const t = await getToken("gads");
  if (!t?.refresh_token) throw new Error("Google Ads no está autorizado todavía. Abre /oauth/gads/start.");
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
  if (!r.ok) throw new Error(`No se pudo renovar el acceso a Google Ads: ${JSON.stringify(j)}`);
  cache.set(marca().id, { token: j.access_token, exp: Date.now() + j.expires_in * 1000 });
  return j.access_token;
}

async function gads(path, body) {
  const token = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;
  if (!token) throw new Error("Falta GOOGLE_ADS_DEVELOPER_TOKEN en el servidor.");
  const headers = {
    authorization: `Bearer ${await accessToken()}`,
    "developer-token": token,
    "content-type": "application/json",
  };
  if (process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID) headers["login-customer-id"] = process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID.replace(/-/g, "");
  const r = await fetch(`${API}/customers/${cuenta()}/${path}`, { method: "POST", headers, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Google Ads ${path}: ${resumirError(j)}`);
  return j;
}

function resumirError(j) {
  const det = j?.error?.details?.flatMap((d) => d.errors ?? []) ?? [];
  if (det.length) return det.map((e) => `${JSON.stringify(e.errorCode)} ${e.message}${e.location ? ` @ ${JSON.stringify(e.location)}` : ""}`).join(" | ");
  return JSON.stringify(j?.error ?? j).slice(0, 1500);
}

async function buscar(query) {
  const filas = [];
  let pageToken;
  do {
    const j = await gads("googleAds:search", { query, ...(pageToken ? { pageToken } : {}) });
    filas.push(...(j.results ?? []));
    pageToken = j.nextPageToken;
  } while (pageToken && filas.length < 5000);
  return filas;
}

const cop = (micros) => (micros == null ? null : Math.round(Number(micros) / MICROS));
const fecha = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error(`Fecha inválida «${s}». Usa AAAA-MM-DD.`);
  return s;
};
const texto = (t, max, nombre) => {
  const v = String(t).trim();
  if (v.length > max) throw new Error(`${nombre} «${v}» tiene ${v.length} caracteres; el máximo es ${max}.`);
  return { text: v };
};
function revisarTope(diarioCop) {
  if (!(diarioCop > 0)) throw new Error("El presupuesto diario debe ser mayor que 0.");
  if (diarioCop > TOPE_DIARIO_COP)
    throw new Error(`Presupuesto diario ${diarioCop} COP pasa el tope de ${TOPE_DIARIO_COP} COP. Pide a Fabricio que suba el tope.`);
}
function revisarOrden(orden) {
  if (!/\bactivar\b/i.test(orden ?? "")) throw new Error("Para activar hace falta la orden escrita de Fabricio con la palabra «activar». Copia su mensaje en «orden_fabricio».");
}

// ---------- Lectura ----------
export async function gadsCuenta() {
  const [f] = await buscar(
    "SELECT customer.id, customer.descriptive_name, customer.currency_code, customer.time_zone, customer.status, customer.test_account FROM customer LIMIT 1",
  );
  const c = f?.customer ?? {};
  return { id: c.id, nombre: c.descriptiveName, moneda: c.currencyCode, zona_horaria: c.timeZone, estado: c.status, cuenta_de_prueba: c.testAccount ?? false, tope_diario_cop: TOPE_DIARIO_COP };
}

const NIVELES = {
  campana: { from: "campaign", campos: "campaign.id, campaign.name, campaign.status, campaign.advertising_channel_type" },
  grupo: { from: "ad_group", campos: "campaign.name, ad_group.id, ad_group.name, ad_group.status" },
  anuncio: { from: "ad_group_ad", campos: "campaign.name, ad_group.name, ad_group_ad.ad.id, ad_group_ad.ad.type, ad_group_ad.status, ad_group_ad.policy_summary.approval_status" },
  palabra: { from: "keyword_view", campos: "campaign.name, ad_group.name, ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, ad_group_criterion.status" },
  busqueda: { from: "search_term_view", campos: "campaign.name, ad_group.name, search_term_view.search_term" },
};
const METRICAS = "metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions, metrics.ctr, metrics.average_cpc";

export async function gadsReporte({ desde, hasta, nivel = "campana", por_dia = false }) {
  const n = NIVELES[nivel];
  if (!n) throw new Error(`Nivel desconocido: ${nivel}`);
  const q = `SELECT ${n.campos}, ${METRICAS}${por_dia ? ", segments.date" : ""} FROM ${n.from}
    WHERE segments.date BETWEEN '${fecha(desde)}' AND '${fecha(hasta)}' AND metrics.impressions > 0
    ORDER BY metrics.cost_micros DESC LIMIT 500`;
  return (await buscar(q)).map((f) => {
    const m = f.metrics ?? {};
    return {
      fecha: f.segments?.date,
      campana_id: f.campaign?.id,
      campana: f.campaign?.name,
      tipo: f.campaign?.advertisingChannelType,
      estado: f.campaign?.status ?? f.adGroup?.status ?? f.adGroupAd?.status ?? f.adGroupCriterion?.status,
      grupo: f.adGroup?.name,
      anuncio_id: f.adGroupAd?.ad?.id,
      aprobacion: f.adGroupAd?.policySummary?.approvalStatus,
      palabra: f.adGroupCriterion?.keyword?.text,
      concordancia: f.adGroupCriterion?.keyword?.matchType,
      busqueda: f.searchTermView?.searchTerm,
      impresiones: Number(m.impressions ?? 0),
      clics: Number(m.clicks ?? 0),
      gasto_cop: cop(m.costMicros ?? 0),
      conversiones: Number(m.conversions ?? 0),
      ctr: m.ctr != null ? Number(m.ctr) : null,
      cpc_cop: cop(m.averageCpc),
    };
  });
}

// Freno de seguridad: gasto de hoy por campaña frente a su presupuesto y al tope.
export async function gadsGastoHoy() {
  const filas = await buscar(
    `SELECT campaign.id, campaign.name, campaign.status, campaign_budget.amount_micros, metrics.cost_micros, metrics.clicks
     FROM campaign WHERE segments.date DURING TODAY AND campaign.status != 'REMOVED'`,
  );
  const campanas = filas.map((f) => {
    const gasto = cop(f.metrics?.costMicros ?? 0);
    const presupuesto = cop(f.campaignBudget?.amountMicros);
    return {
      campana_id: f.campaign.id,
      campana: f.campaign.name,
      estado: f.campaign.status,
      presupuesto_diario_cop: presupuesto,
      gasto_hoy_cop: gasto,
      clics_hoy: Number(f.metrics?.clicks ?? 0),
      alerta: presupuesto && gasto > presupuesto * 1.2 ? "ALERTA: gasto sobre el presupuesto" : presupuesto > TOPE_DIARIO_COP ? "ALERTA: presupuesto sobre el tope" : null,
    };
  });
  return { tope_diario_cop: TOPE_DIARIO_COP, total_hoy_cop: campanas.reduce((a, c) => a + c.gasto_hoy_cop, 0), campanas };
}

// Consulta GAQL libre, solo lectura (para Métricas).
export async function gadsConsulta(query) {
  if (!/^\s*select\b/i.test(query)) throw new Error("Solo se permiten consultas SELECT.");
  return buscar(query);
}

// ---------- Escritura (todo nace PAUSADO) ----------
function criteriosCampana(campaign, ubicaciones) {
  const ops = (ubicaciones?.length ? ubicaciones : [COLOMBIA]).map((g) => ({
    campaignCriterionOperation: { create: { campaign, location: { geoTargetConstant: g.startsWith("geo") ? g : `geoTargetConstants/${g}` } } },
  }));
  ops.push({ campaignCriterionOperation: { create: { campaign, language: { languageConstant: ESPANOL } } } });
  return ops;
}

// Busca ubicaciones (ciudades, barrios) para usar en «ubicaciones».
export async function gadsBuscarUbicacion(nombre) {
  const token = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;
  const headers = { authorization: `Bearer ${await accessToken()}`, "developer-token": token, "content-type": "application/json" };
  if (process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID) headers["login-customer-id"] = process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID.replace(/-/g, "");
  const r = await fetch(`${API}/geoTargetConstants:suggest`, {
    method: "POST",
    headers,
    body: JSON.stringify({ locale: "es", countryCode: "CO", locationNames: { names: [nombre] } }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`Google Ads ubicaciones: ${resumirError(j)}`);
  return (j.geoTargetConstantSuggestions ?? []).map((s) => ({
    id: s.geoTargetConstant?.id,
    nombre: s.geoTargetConstant?.canonicalName,
    tipo: s.geoTargetConstant?.targetType,
    alcance: s.reach,
  }));
}

export async function gadsCrearBusqueda(a) {
  revisarTope(a.presupuesto_diario_cop);
  const cid = cuenta();
  const budget = `customers/${cid}/campaignBudgets/-1`;
  const campaign = `customers/${cid}/campaigns/-2`;
  const adGroup = `customers/${cid}/adGroups/-3`;
  const ops = [
    { campaignBudgetOperation: { create: { resourceName: budget, name: `${a.nombre} · presupuesto ${Date.now()}`, amountMicros: String(a.presupuesto_diario_cop * MICROS), deliveryMethod: "STANDARD", explicitlyShared: false } } },
    {
      campaignOperation: {
        create: {
          resourceName: campaign,
          name: a.nombre,
          status: "PAUSED",
          advertisingChannelType: "SEARCH",
          campaignBudget: budget,
          targetSpend: {}, // Maximizar clics
          networkSettings: { targetGoogleSearch: true, targetSearchNetwork: false, targetContentNetwork: false, targetPartnerSearchNetwork: false },
          containsEuPoliticalAdvertising: "DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING",
        },
      },
    },
    ...criteriosCampana(campaign, a.ubicaciones),
    { adGroupOperation: { create: { resourceName: adGroup, campaign, name: `${a.nombre} · grupo`, status: "ENABLED", type: "SEARCH_STANDARD" } } },
    ...a.palabras_clave.map((k) => ({
      adGroupCriterionOperation: { create: { adGroup, status: "ENABLED", keyword: { text: k, matchType: a.concordancia ?? "PHRASE" } } },
    })),
    ...(a.palabras_negativas ?? []).map((k) => ({
      campaignCriterionOperation: { create: { campaign, negative: true, keyword: { text: k, matchType: "BROAD" } } },
    })),
    {
      adGroupAdOperation: {
        create: {
          adGroup,
          status: "ENABLED",
          ad: {
            finalUrls: [a.url_final],
            responsiveSearchAd: {
              headlines: a.titulos.map((t) => texto(t, 30, "Título")),
              descriptions: a.descripciones.map((t) => texto(t, 90, "Descripción")),
              ...(a.ruta1 ? { path1: a.ruta1 } : {}),
              ...(a.ruta2 ? { path2: a.ruta2 } : {}),
            },
          },
        },
      },
    },
  ];
  return mutar(ops, a.solo_validar, "Búsqueda");
}

async function subirImagen(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`No se pudo bajar la imagen ${url}: HTTP ${r.status}`);
  return Buffer.from(await r.arrayBuffer()).toString("base64");
}

// YouTube (Shorts, in-feed, in-stream) con campaña Demand Gen y anuncio de video.
export async function gadsCrearYoutube(a) {
  revisarTope(a.presupuesto_diario_cop);
  const cid = cuenta();
  const budget = `customers/${cid}/campaignBudgets/-1`;
  const campaign = `customers/${cid}/campaigns/-2`;
  const adGroup = `customers/${cid}/adGroups/-3`;
  const video = `customers/${cid}/assets/-4`;
  const logo = `customers/${cid}/assets/-5`;
  const ops = [
    { campaignBudgetOperation: { create: { resourceName: budget, name: `${a.nombre} · presupuesto ${Date.now()}`, amountMicros: String(a.presupuesto_diario_cop * MICROS), deliveryMethod: "STANDARD", explicitlyShared: false } } },
    {
      campaignOperation: {
        create: {
          resourceName: campaign,
          name: a.nombre,
          status: "PAUSED",
          advertisingChannelType: "DEMAND_GEN",
          campaignBudget: budget,
          targetSpend: {}, // Maximizar clics
          containsEuPoliticalAdvertising: "DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING",
        },
      },
    },
    ...criteriosCampana(campaign, a.ubicaciones),
    {
      adGroupOperation: {
        create: {
          resourceName: adGroup,
          campaign,
          name: `${a.nombre} · grupo`,
          status: "ENABLED",
          demandGenAdGroupSettings: {
            channelControls: { selectedChannels: { gmail: false, discover: false, display: false, youtubeInFeed: true, youtubeInStream: true, youtubeShorts: true } },
          },
        },
      },
    },
    { assetOperation: { create: { resourceName: video, name: `${a.nombre} · video ${a.youtube_video_id}`, youtubeVideoAsset: { youtubeVideoId: a.youtube_video_id } } } },
    { assetOperation: { create: { resourceName: logo, name: `${a.nombre} · logo ${Date.now()}`, imageAsset: { data: await subirImagen(a.logo_url) } } } },
    {
      adGroupAdOperation: {
        create: {
          adGroup,
          status: "ENABLED",
          ad: {
            name: a.nombre,
            finalUrls: [a.url_final],
            demandGenVideoResponsiveAd: {
              businessName: texto(a.nombre_negocio, 25, "Nombre del negocio"),
              videos: [{ asset: video }],
              logoImages: [{ asset: logo }],
              headlines: a.titulos.map((t) => texto(t, 40, "Título")),
              longHeadlines: a.titulos_largos.map((t) => texto(t, 90, "Título largo")),
              descriptions: a.descripciones.map((t) => texto(t, 90, "Descripción")),
            },
          },
        },
      },
    },
  ];
  return mutar(ops, a.solo_validar, "YouTube (Demand Gen)");
}

async function mutar(ops, soloValidar, tipo) {
  const j = await gads("googleAds:mutate", { mutateOperations: ops, validateOnly: !!soloValidar });
  if (soloValidar) return { validado: true, tipo, nota: "Google revisó la campaña y no creó nada." };
  const res = j.mutateOperationResponses ?? [];
  const camp = res.find((r) => r.campaignResult)?.campaignResult?.resourceName;
  return { creada: true, tipo, estado: "PAUSADA", campana: camp, campana_id: camp?.split("/").pop(), nota: "Nace pausada. Para encenderla hace falta la orden «activar» de Fabricio." };
}

export async function gadsCambiarEstado({ campana_id, estado, orden_fabricio }) {
  if (estado === "ENABLED") {
    revisarOrden(orden_fabricio);
    const [f] = await buscar(`SELECT campaign_budget.amount_micros FROM campaign WHERE campaign.id = ${Number(campana_id)}`);
    revisarTope(cop(f?.campaignBudget?.amountMicros));
  }
  await gads("googleAds:mutate", {
    mutateOperations: [{ campaignOperation: { update: { resourceName: `customers/${cuenta()}/campaigns/${Number(campana_id)}`, status: estado }, updateMask: "status" } }],
  });
  return { campana_id, estado: estado === "ENABLED" ? "ACTIVA" : "PAUSADA" };
}

export async function gadsCambiarPresupuesto({ campana_id, presupuesto_diario_cop }) {
  revisarTope(presupuesto_diario_cop);
  const [f] = await buscar(`SELECT campaign.campaign_budget FROM campaign WHERE campaign.id = ${Number(campana_id)}`);
  const budget = f?.campaign?.campaignBudget;
  if (!budget) throw new Error(`No encontré la campaña ${campana_id}.`);
  await gads("googleAds:mutate", {
    mutateOperations: [{ campaignBudgetOperation: { update: { resourceName: budget, amountMicros: String(presupuesto_diario_cop * MICROS) }, updateMask: "amount_micros" } }],
  });
  return { campana_id, presupuesto_diario_cop };
}
