// Contador de clics de los botones de WhatsApp (soypetra.com y, más adelante, Petra Inmobiliaria).
// Ruta pública: POST /_c/:red/:evento (Soy Petra) y POST /_c/inm/:red/:evento (Petra Inmobiliaria).
// Siempre responde 204 enseguida; guarda en segundo plano solo marca, red, evento, página y fecha.
// No guarda IP, user-agent ni ningún dato personal.
import { pool } from "./store.js";

const TABLE = "social.petra_clics";

// Listas fijas: lo que no esté aquí se ignora (la ruta es pública).
const REDES = new Set([
  "web", "fb", "ig", "tt", "yt", "ytlargo", "dmfb", "dmig", "estado", "grupos", "x", "fr", "mkt",
  ...Array.from({ length: 20 }, (_, i) => `yt-v${i + 1}`),
]);
const EVENTOS = new Set(["visita", "toque", "copia"]);
const BOT = /claude|bot|crawler|spider|preview|facebookexternalhit|whatsapp\/|curl|python|node-fetch|headless/i;

// Tope global por minuto, para que nadie llene la tabla.
const TOPE_POR_MINUTO = 600;
let ventana = 0;
let enVentana = 0;

export async function initClics() {
  if (!pool) return;
  try {
    await pool.query(`CREATE TABLE IF NOT EXISTS ${TABLE} (
      id BIGSERIAL PRIMARY KEY,
      marca TEXT NOT NULL,
      red TEXT NOT NULL,
      evento TEXT NOT NULL,
      pagina TEXT,
      creado TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    await pool.query(`CREATE INDEX IF NOT EXISTS petra_clics_creado ON ${TABLE} (marca, creado)`);
  } catch (e) {
    console.error(`No se pudo verificar/crear ${TABLE}:`, e.message);
  }
}

// Solo la ruta de la página de origen, y solo si viene de un dominio nuestro.
function paginaDe(referer) {
  try {
    const u = new URL(referer);
    if (!/(^|\.)soypetra\.com$|(^|\.)onrender\.com$/.test(u.hostname)) return null;
    return u.pathname.slice(0, 100);
  } catch {
    return null;
  }
}

// Valida y decide si se guarda. Devuelve {marca, red, evento} o null.
export function validarClic(params) {
  let { a, b, c } = params;
  let marca = "sp";
  if (a === "inm") {
    marca = "inm";
    a = b;
    b = c;
  } else if (c !== undefined) {
    return null;
  }
  if (typeof a !== "string" || typeof b !== "string" || a.length > 12 || b.length > 12) return null;
  if (!REDES.has(a) || !EVENTOS.has(b)) return null;
  return { marca, red: a, evento: b };
}

export function rutaClic(req, res) {
  res.set("Access-Control-Allow-Origin", "*");
  res.status(204).end();
  const v = validarClic(req.params);
  if (!v) return;
  const ua = req.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return;
  const min = Math.floor(Date.now() / 60_000);
  if (min !== ventana) {
    ventana = min;
    enVentana = 0;
  }
  if (++enVentana > TOPE_POR_MINUTO) return;
  console.log(`clic ${v.marca} POST /_c/${v.red}/${v.evento}`);
  if (!pool) return;
  pool
    .query(`INSERT INTO ${TABLE}(marca, red, evento, pagina) VALUES ($1, $2, $3, $4)`, [v.marca, v.red, v.evento, paginaDe(req.get("referer"))])
    .catch((e) => console.error("No se pudo guardar el clic:", e.message));
}

// Totales para Métricas, solo de la marca del conector (sp o inm). Días en hora de Bogotá.
export async function contarClics(marcaId, dias) {
  if (!pool) throw new Error("Sin base de datos configurada.");
  const desde = `now() - ($2::int * interval '1 day')`;
  const [porRed, porDia] = await Promise.all([
    pool.query(
      `SELECT red, evento, count(*)::int AS n FROM ${TABLE} WHERE marca = $1 AND creado >= ${desde}
       GROUP BY red, evento ORDER BY red, evento`,
      [marcaId, dias],
    ),
    pool.query(
      `SELECT to_char(creado AT TIME ZONE 'America/Bogota', 'YYYY-MM-DD') AS dia, red, evento, count(*)::int AS n
       FROM ${TABLE} WHERE marca = $1 AND creado >= ${desde}
       GROUP BY 1, 2, 3 ORDER BY 1 DESC, 2, 3`,
      [marcaId, dias],
    ),
  ]);
  const total = {};
  for (const r of porRed.rows) total[r.evento] = (total[r.evento] ?? 0) + r.n;
  return {
    nota: "Clics de los botones de WhatsApp. visita = abrió la página; toque = tocó el botón de WhatsApp; copia = copió el número. Sin bots. Datos desde el 4 dic 2026 (del 1 al 4 dic se perdieron).",
    dias,
    total,
    por_red: porRed.rows,
    por_dia: porDia.rows,
  };
}
