// «Actualizar datos» del panel (Cadena › En vivo): el panel pide aquí, con su clave, los números
// de Instagram, Facebook y YouTube de UNA marca y los guarda él mismo. Solo lectura de las redes.
// Clave: REGISTRADOR_DESPERTAR_TOKEN (la misma que el panel ya usa con este servicio; vive solo en Render).
import { conMarca } from "./marca.js";
import { metaMetrics } from "./meta.js";
import { ytRecentVideos, ytAnalytics, ytRetention } from "./google.js";
import { tokenValido } from "./registrador.js";

const MARCA = { SP: "sp", INM: "inm" };

async function youtube(dias) {
  const vids = await ytRecentVideos(dias, 50);
  if (!vids.length) return [];
  const ids = vids.map((v) => v.video_id);
  const hoy = new Date().toISOString().slice(0, 10);
  const desde = vids.reduce((m, v) => (v.publicado < m ? v.publicado : m), vids[0].publicado).slice(0, 10);
  const [an, ...ret] = await Promise.all([
    ytAnalytics({ start_date: desde, end_date: hoy, video_ids: ids }).catch((e) => ({ error: String(e.message || e) })),
    ...Array.from({ length: Math.ceil(ids.length / 10) }, (_, k) =>
      ytRetention({ video_ids: ids.slice(k * 10, k * 10 + 10), segundos: [3], incluir_curva: false }).catch(() => [])),
  ]);
  const porVideo = Object.fromEntries((an.por_video ?? []).map((r) => [r.video, r]));
  const retPor = Object.fromEntries(ret.flat().map((r) => [r.video_id, r]));
  return vids.map((v) => {
    const a = porVideo[v.video_id] ?? {};
    const r = retPor[v.video_id] ?? {};
    return {
      ...v,
      compartidos: a.shares ?? null,
      seguidores_ganados: a.subscribersGained ?? null,
      vista_completa_pct: a.averageViewPercentage ?? null,
      duracion_s: r.duracion_s ?? null,
      retencion_3s: r.en_segundos?.["3s"]?.audienceWatchRatio ?? null,
    };
  });
}

export async function refrescarMetricas({ dias = 30 } = {}) {
  const [ig, fb, yt] = await Promise.allSettled([
    metaMetrics({ red: "instagram", days: dias }),
    metaMetrics({ red: "facebook", days: dias }),
    youtube(dias),
  ]);
  const err = (x) => (x.status === "rejected" ? String(x.reason?.message || x.reason) : undefined);
  return {
    instagram: ig.status === "fulfilled" ? ig.value.por_publicacion ?? [] : null,
    facebook: fb.status === "fulfilled" ? fb.value.por_publicacion ?? [] : null,
    youtube: yt.status === "fulfilled" ? yt.value : null,
    errores: { instagram: err(ig), facebook: err(fb), youtube: err(yt) },
  };
}

export async function rutaRefrescar(req, res) {
  if (!tokenValido(req.get("Authorization"), process.env.REGISTRADOR_DESPERTAR_TOKEN)) return res.status(401).end();
  const m = MARCA[String(req.body?.marca || "").toUpperCase()];
  if (!m) return res.status(400).json({ error: "marca debe ser SP o INM" });
  const dias = Math.min(Math.max(parseInt(req.body?.dias, 10) || 30, 1), 30);
  try {
    res.json(await conMarca(m, () => refrescarMetricas({ dias })));
  } catch (e) {
    res.status(502).json({ error: String(e.message || e) });
  }
}
