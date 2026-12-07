// Disparo inmediato del «Brazo del Constructor», que corre en la otra cuenta de Claude (Ultra).
// El Constructor (cuenta Max) llama a esta herramienta y el servidor hace el POST a la API de
// rutinas de Claude Code. La clave vive solo en Render (BRAZO_TOKEN); nunca pasa por un chat.
// Docs: https://platform.claude.com/docs/en/api/claude-code/routines-fire

const URL_POR_DEFECTO = "https://api.anthropic.com/v1/claude_code/routines/trig_0113rvz195txRDorAJmJ8cWV/fire";
const ESPERA_MIN_MS = 30_000; // freno: como mucho un disparo cada 30 s (la API acepta 30 por hora)

let ultimoDisparo = 0;

export async function dispararBrazo({ motivo }) {
  const token = process.env.BRAZO_TOKEN;
  if (!token) throw new Error("Falta la variable BRAZO_TOKEN en Render (petra-social-api-prod).");
  const url = process.env.BRAZO_FIRE_URL || URL_POR_DEFECTO;

  const ahora = Date.now();
  if (ahora - ultimoDisparo < ESPERA_MIN_MS) {
    const s = Math.ceil((ESPERA_MIN_MS - (ahora - ultimoDisparo)) / 1000);
    throw new Error(`Hubo un disparo hace menos de 30 s. Espera ${s} s; el Brazo ya va a leer todas las órdenes pendientes.`);
  }
  ultimoDisparo = ahora;

  const texto =
    "Disparo inmediato desde el Constructor (cuenta Max): ejecuta ya las órdenes en estado Pendiente de «🛠️ Órdenes para Ultra», según tu ficha." +
    (motivo ? ` Motivo: ${motivo}` : "");

  const r = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "anthropic-version": "2026-10-21",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text: texto.slice(0, 2000) }),
  });
  const cuerpo = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status !== 429) ultimoDisparo = 0;
    const msg = cuerpo?.error?.message || r.statusText;
    const extra = r.status === 429 ? ` Reintenta después de ${r.headers.get("retry-after") ?? "?"} s.` : "";
    throw new Error(`La API respondió ${r.status}: ${msg}.${extra}`);
  }
  return {
    disparado: true,
    sesion_ultra: cuerpo.claude_code_session_url ?? null,
    nota: "El Brazo arranca en 1–2 min. Mira el resultado en «🛠️ Órdenes para Ultra» (Estado y Resultado).",
  };
}
