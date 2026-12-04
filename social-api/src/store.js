// Guarda los tokens de cada red en Postgres (tabla propia de Soy Petra).
import pg from "pg";
import { clave } from "./marca.js";

const TABLE = "social.soy_petra_social_tokens";
export let pool = null;
const memory = new Map();

// Usuario de conexión: el de DATABASE_URL, salvo que PETRA_DB_ROL=petra_social y exista
// PETRA_DB_PASS_SOCIAL. En node-pg, el connectionString gana sobre user/password,
// así que se cambia el usuario dentro de la URL.
function connectionString() {
  const url = process.env.DATABASE_URL;
  if (process.env.PETRA_DB_ROL === "petra_social" && process.env.PETRA_DB_PASS_SOCIAL) {
    const u = new URL(url);
    u.username = "petra_social";
    u.password = encodeURIComponent(process.env.PETRA_DB_PASS_SOCIAL);
    return u.toString();
  }
  return url;
}

if (process.env.DATABASE_URL) {
  const conn = connectionString();
  console.log(`Base de datos: conectando como «${decodeURIComponent(new URL(conn).username)}»`);
  pool = new pg.Pool({
    connectionString: conn,
    ssl: process.env.DATABASE_URL.includes("render.com") ? { rejectUnauthorized: false } : undefined,
    max: 3,
  });
}

export async function initStore() {
  if (!pool) return;
  // El schema «social» ya existe; el usuario petra_social no puede crear schemas.
  try {
    await pool.query(`CREATE TABLE IF NOT EXISTS ${TABLE} (
    provider TEXT PRIMARY KEY,
    data JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  } catch (e) {
    console.error(`No se pudo verificar/crear ${TABLE} (se sigue arrancando; la tabla ya existe):`, e.message);
  }
}

export async function saveToken(provider, data) {
  provider = clave(provider);
  memory.set(provider, data);
  if (!pool) return;
  await pool.query(
    `INSERT INTO ${TABLE}(provider, data, updated_at) VALUES ($1, $2, now())
     ON CONFLICT (provider) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [provider, data],
  );
}

export async function getToken(provider) {
  provider = clave(provider);
  if (memory.has(provider)) return memory.get(provider);
  if (!pool) return null;
  const r = await pool.query(`SELECT data FROM ${TABLE} WHERE provider = $1`, [provider]);
  const data = r.rows[0]?.data ?? null;
  if (data) memory.set(provider, data);
  return data;
}

export async function tokenStatus() {
  const out = {};
  for (const p of ["google", "meta", "gads"]) {
    const t = await getToken(p);
    out[p] = t ? { conectado: true, desde: t.saved_at ?? null } : { conectado: false };
  }
  return out;
}
