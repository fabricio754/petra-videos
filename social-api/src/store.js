// Guarda los tokens de cada red en Postgres (tabla propia de Soy Petra).
import pg from "pg";

const TABLE = "social.soy_petra_social_tokens"; // esquema «social» de massi-db (antes public)
let pool = null;
const memory = new Map();

if (process.env.DATABASE_URL) {
  pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL.includes("render.com") ? { rejectUnauthorized: false } : undefined,
    max: 3,
  });
}

export async function initStore() {
  if (!pool) return;
  await pool.query("CREATE SCHEMA IF NOT EXISTS social");
  await pool.query(`CREATE TABLE IF NOT EXISTS ${TABLE} (
    provider TEXT PRIMARY KEY,
    data JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
}

export async function saveToken(provider, data) {
  memory.set(provider, data);
  if (!pool) return;
  await pool.query(
    `INSERT INTO ${TABLE}(provider, data, updated_at) VALUES ($1, $2, now())
     ON CONFLICT (provider) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [provider, data],
  );
}

export async function getToken(provider) {
  if (memory.has(provider)) return memory.get(provider);
  if (!pool) return null;
  const r = await pool.query(`SELECT data FROM ${TABLE} WHERE provider = $1`, [provider]);
  const data = r.rows[0]?.data ?? null;
  if (data) memory.set(provider, data);
  return data;
}

export async function tokenStatus() {
  const out = {};
  for (const p of ["google", "meta"]) {
    const t = await getToken(p);
    out[p] = t ? { conectado: true, desde: t.saved_at ?? null } : { conectado: false };
  }
  return out;
}
