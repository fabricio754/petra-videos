// Despertador del «SP · Registrador» (tarea de la cuenta Ultra).
// Kapso manda una copia de cada mensaje del número de Petra a POST /kapso/registrador.
// Aquí solo se mira si el mensaje es de la conversación con Del Mar. Si sí, se espera a que
// termine el paquete (ESPERA_MS sin mensajes nuevos de ella) y se dispara la tarea UNA vez.
// No se guarda nada del mensaje: ni texto, ni media, ni teléfonos de propietarios.
// Claves solo en Render: KAPSO_REGISTRADOR_SECRET (firma de Kapso) y REGISTRADOR_TOKEN
// (disparo de la tarea). REGISTRADOR_FIRE_URL = URL /fire de la tarea en Ultra.
import crypto from "node:crypto";

// Números de Del Mar (solo cuentan sus conversaciones). Se pueden cambiar con REGISTRADOR_NUMEROS.
const NUMEROS = new Set(
  (process.env.REGISTRADOR_NUMEROS || "573181419767,573181716257")
    .split(",")
    .map((n) => n.replace(/\D/g, ""))
    .filter(Boolean),
);
const ESPERA_MS = Number(process.env.REGISTRADOR_ESPERA_MS || 180_000); // 3 min sin mensajes nuevos
const ESPERA_MAX_MS = 15 * 60_000; // si Del Mar no para, dispara igual a los 15 min del primero
const ESPERA_RESPUESTA_MS = Number(process.env.REGISTRADOR_ESPERA_RESPUESTA_MS || 20_000); // respuesta a un botón: ya está completa
const ENTRE_DISPAROS_MS = 60_000; // nunca dos corridas con menos de 1 min entre sí
const REINTENTO_MS = 5 * 60_000; // si la API falla, reintenta a los 5 min

let temporizador = null;
let primerMensaje = 0;
let pendientes = 0;
let ultimoDisparo = 0;
const estado = { ultimo_disparo: null, ultimo_error: null, mensajes_en_espera: 0 };

export function estadoRegistrador() {
  return { ...estado, mensajes_en_espera: pendientes, configurado: Boolean(process.env.REGISTRADOR_TOKEN && process.env.REGISTRADOR_FIRE_URL) };
}

export function firmaValida(rawBody, firma, secreto) {
  if (!secreto || !Buffer.isBuffer(rawBody) || typeof firma !== "string" || !/^[a-f0-9]{64}$/i.test(firma)) return false;
  const esperado = crypto.createHmac("sha256", secreto).update(rawBody).digest();
  return crypto.timingSafeEqual(esperado, Buffer.from(firma, "hex"));
}

const soloDigitos = (v) => String(v ?? "").replace(/\D/g, "");

// ¿El evento es de una conversación con Del Mar? Cuenta en las dos direcciones
// (Fabricio a veces reenvía desde el celular de Petra), pero no los cambios de estado.
export function esDeDelMar(evento) {
  const msg = evento?.message || {};
  const kapso = msg.kapso || {};
  if ((kapso.statuses || []).length) return false;
  const candidatos = [msg.from, msg.to, kapso.from, evento?.conversation?.phone_number];
  return candidatos.some((n) => NUMEROS.has(soloDigitos(n)));
}

// ¿Es Del Mar tocando un botón o una lista que le mandó el Registrador? Esa respuesta ya está
// completa: no hace falta esperar el paquete.
export function esRespuesta(evento) {
  const msg = evento?.message || {};
  const tipo = msg.interactive?.type || msg.kapso?.message_type_data?.type || "";
  return msg.type === "button" || ["button_reply", "list_reply"].includes(tipo);
}

export function eventosDe(cuerpo) {
  if (cuerpo?.batch === true && Array.isArray(cuerpo.data)) return cuerpo.data;
  return cuerpo ? [cuerpo] : [];
}

async function disparar() {
  temporizador = null;
  const espera = ENTRE_DISPAROS_MS - (Date.now() - ultimoDisparo);
  if (espera > 0) {
    temporizador = setTimeout(disparar, espera);
    return;
  }
  const n = pendientes;
  const desde = new Date(primerMensaje).toISOString();
  pendientes = 0;
  primerMensaje = 0;
  ultimoDisparo = Date.now();

  const token = process.env.REGISTRADOR_TOKEN;
  const url = process.env.REGISTRADOR_FIRE_URL;
  if (!token || !url) {
    estado.ultimo_error = "Faltan REGISTRADOR_TOKEN o REGISTRADOR_FIRE_URL en Render.";
    console.error(`[registrador] ${estado.ultimo_error}`);
    return;
  }
  const texto =
    `Llegó material de Del Mar al WhatsApp de Petra: ${n} mensaje(s) desde ${desde}. ` +
    "Procésalo según tu ficha «SP · Registrador», desde la marca de tu última corrida.";
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "anthropic-version": process.env.REGISTRADOR_API_VERSION || "2023-06-01",
        "anthropic-beta": process.env.REGISTRADOR_API_BETA || "experimental-cc-routine-2026-04-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text: texto }),
    });
    if (!r.ok) {
      const c = await r.json().catch(() => ({}));
      throw new Error(`La API respondió ${r.status}: ${c?.error?.message || r.statusText}`);
    }
    estado.ultimo_disparo = new Date().toISOString();
    estado.ultimo_error = null;
    console.log(`[registrador] disparado (${n} mensajes)`);
  } catch (e) {
    estado.ultimo_error = e.message;
    console.error(`[registrador] no se pudo disparar: ${e.message}`);
    // Reintento en 5 min, sin perder la cuenta.
    pendientes += n;
    primerMensaje = primerMensaje || Date.parse(desde);
    temporizador = setTimeout(disparar, REINTENTO_MS);
  }
}

export function anotarMensaje(ahora = Date.now(), respuesta = false) {
  pendientes += 1;
  if (!primerMensaje) primerMensaje = ahora;
  if (temporizador) clearTimeout(temporizador);
  const tope = primerMensaje + ESPERA_MAX_MS - ahora;
  const espera = respuesta ? ESPERA_RESPUESTA_MS : ESPERA_MS;
  temporizador = setTimeout(disparar, Math.max(0, Math.min(espera, tope)));
}

// Ruta Express. Responde 200 enseguida (Kapso exige respuesta en < 10 s).
export function rutaRegistrador(req, res) {
  const secreto = process.env.KAPSO_REGISTRADOR_SECRET;
  if (!firmaValida(req.rawBody, req.get("X-Webhook-Signature"), secreto)) return res.status(401).end();
  for (const ev of eventosDe(req.body)) if (esDeDelMar(ev)) anotarMensaje(Date.now(), esRespuesta(ev));
  return res.status(200).json({ ok: true });
}
