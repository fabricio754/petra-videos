// ver_video: baja un video público (TikTok, Instagram Reel, Facebook Reel o YouTube Short), saca cuadros con ffmpeg
// y los devuelve como imágenes para que el agente los mire él mismo.
// Nada se guarda: todo vive en una carpeta temporal que se borra al terminar.
import { mkdtemp, rm, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import ffmpegPath from "ffmpeg-static";
import ffprobe from "ffprobe-static";
import crypto from "node:crypto";

const run = promisify(execFile);
const APIFY = "https://api.apify.com/v2";
// Tope total de los cuadros en base64 (~300 KB de imagen) para que la respuesta llegue entera.
const PRESUPUESTO_CUADROS = 400_000;

function apifyToken() {
  const t = process.env.APIFY_TOKEN;
  if (!t) throw new Error("Falta APIFY_TOKEN en Render (lo pega Fabricio).");
  return t;
}

async function apifyRunSync(actor, input, segundos = 90) {
  const r = await fetch(`${APIFY}/acts/${actor}/run-sync-get-dataset-items?timeout=${segundos}&maxTotalChargeUsd=0.5`, {
    method: "POST",
    signal: AbortSignal.timeout((segundos + 15) * 1000),
    headers: { "content-type": "application/json", authorization: `Bearer ${apifyToken()}` },
    body: JSON.stringify(input),
  });
  if (!r.ok) throw new Error(`Apify ${actor}: ${r.status} ${(await r.text()).slice(0, 300)}`);
  const items = await r.json();
  if (!items?.length) throw new Error("Apify no devolvió el video (¿privado o borrado?).");
  return items[0];
}

async function download(url, file) {
  const headers = url.startsWith(APIFY) ? { authorization: `Bearer ${apifyToken()}` } : {};
  // Sin tope de tiempo, una descarga lenta dejaba la herramienta colgada.
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(60_000) });
  if (!r.ok) throw new Error(`No pude bajar el video: ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > 150 * 1024 * 1024) throw new Error("Video demasiado grande (>150 MB).");
  await writeFile(file, buf);
}

// Nombre de la canción tal como lo da la red; «audio original» si la cuenta usó su propio sonido.
function musica(nombre, autor, original) {
  if (original === true || /original sound|sonido original|audio original/i.test(nombre ?? "")) return `audio original${autor ? " de " + autor : ""}`;
  if (!nombre) return null;
  return autor ? `${nombre} — ${autor}` : nombre;
}

function vttLineas(texto) {
  const out = [];
  let t = null;
  for (const l of texto.split(/\r?\n/)) {
    const m = l.match(/^(\d{2}:)?(\d{2}):(\d{2})[.,]\d{3}\s+-->/);
    if (m) { t = `${m[2]}:${m[3]}`; continue; }
    if (t && l.trim() && !/^WEBVTT|^\d+$/.test(l.trim())) {
      if (!out.length || !out[out.length - 1].endsWith(l.trim())) out.push(`[${t}] ${l.trim()}`);
      t = null;
    }
  }
  return out.join("\n") || null;
}

async function vttToText(url) {
  try {
    const headers = url.startsWith(APIFY) ? { authorization: `Bearer ${apifyToken()}` } : {};
    const r = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
    if (!r.ok) return null;
    return vttLineas(await r.text());
  } catch {
    return null;
  }
}

async function resolve(url) {
  if (/tiktok\.com/.test(url)) {
    const it = await apifyRunSync("clockworks~tiktok-scraper", {
      postURLs: [url], shouldDownloadVideos: true, shouldDownloadSubtitles: true, shouldDownloadCovers: false,
    });
    const video = it.mediaUrls?.[0] ?? it.videoMeta?.downloadAddr;
    if (!video) throw new Error("TikTok no entregó el archivo de video.");
    const subs = it.videoMeta?.subtitleLinks ?? [];
    // TikTok nombra los idiomas como «spa-ES» o «eng-US»; con /^es/ no encontraba el español y tomaba
    // la primera pista, a veces una traducción automática al inglés.
    const sub = subs.find((s) => /^(es|spa)/i.test(s.language ?? "")) ?? subs.find((s) => !/^(en|eng)/i.test(s.language ?? "")) ?? subs[0];
    return {
      red: "TikTok", video, texto: it.text, cuenta: it.authorMeta?.name, seguidores: it.authorMeta?.fans,
      musica: musica(it.musicMeta?.musicName, it.musicMeta?.musicAuthor, it.musicMeta?.musicOriginal),
      vistas: it.playCount, comentarios: it.commentCount, duracion: it.videoMeta?.duration,
      transcripcion: sub ? await vttToText(sub.downloadLink ?? sub.tiktokLink) : null,
    };
  }
  if (/instagram\.com/.test(url)) {
    // La transcripción tarda 40–50 s. Antes se esperaba antes de bajar el video y la herramienta
    // pasaba el tiempo límite (quedaba «colgada»). Ahora corre en paralelo y se espera hasta 40 s desde el inicio.
    const tr = apifyRunSync("tubetext~instagram-reels-transcript", { urls: [url], includeTimestampedText: true }, 60)
      .then((t) => t?.timestampedText || t?.transcript || (t?.audioType ? `sin voz (${t.audioType}${t.musicTitle ? ": " + t.musicTitle : ""})` : null))
      .catch(() => null);
    const it = await apifyRunSync("apify~instagram-scraper", { directUrls: [url], resultsType: "posts", resultsLimit: 1 }, 60);
    if (!it.videoUrl) throw new Error("Esa publicación de Instagram no tiene video.");
    // Seguidores de la cuenta (~6 s, ~0,002 USD): corre mientras se baja el video.
    const seg = it.ownerUsername
      ? apifyRunSync("apify~instagram-scraper", {
          directUrls: [`https://www.instagram.com/${it.ownerUsername}/`], resultsType: "details", resultsLimit: 1,
        }, 45)
          .then((p) => p?.followersCount ?? null)
          .catch(() => null)
      : Promise.resolve(null);
    return {
      red: "Instagram", video: it.videoUrl, texto: it.caption, cuenta: it.ownerUsername, seguidoresPendiente: seg,
      musica: musica(it.musicInfo?.song_name, it.musicInfo?.artist_name, it.musicInfo?.uses_original_audio),
      vistas: it.videoPlayCount ?? it.videoViewCount, comentarios: it.commentsCount, duracion: it.videoDuration,
      fecha: it.timestamp, transcripcionPendiente: tr, limiteTranscripcion: Date.now() + 40_000,
    };
  }
  if (/facebook\.com|fb\.watch/.test(url)) {
    // Un solo actor trae el archivo, la transcripción y los números (~10 s, ~0,02 USD).
    const it = await apifyRunSync("sian.agency~facebook-ai-transcript-extractor", { facebookUrl: url }, 60);
    const video = it.download_url_sd ?? it.download_url_hd;
    if (!video) throw new Error("Facebook no entregó el archivo de video (¿privado o borrado?).");
    // Seguidores de la página (~6 s, ~0,008 USD): corre mientras se baja el video.
    const seg = it.ownerId
      ? apifyRunSync("apify~facebook-pages-scraper", { startUrls: [{ url: `https://www.facebook.com/${it.ownerId}` }] }, 45)
          .then((p) => p?.followers ?? null)
          .catch(() => null)
      : Promise.resolve(null);
    return {
      // Las vistas y comentarios de este actor salen mal (p. ej. 280 vistas donde Facebook muestra 55K):
      // no se devuelven; el agente usa las cifras de la búsqueda.
      red: "Facebook", video, texto: it.caption, cuenta: it.username, seguidoresPendiente: seg,
      vistas: "usar las cifras de la búsqueda", comentarios: "usar las cifras de la búsqueda",
      duracion: it.duration, fecha: it.timestamp,
      transcripcion: (it.vttSubtitles && vttLineas(it.vttSubtitles)) || it.transcript || null,
    };
  }
  if (/youtube\.com|youtu\.be/.test(url)) {
    // YouTube a veces frena la descarga: hasta 3 intentos (solo se cobra la que funciona).
    let it = null;
    // Pedir subtítulos en dos idiomas a la vez hace fallar la descarga: solo «es»; el último intento va sin subtítulos.
    for (const [quality, subtitles] of [["360", true], ["480", true], ["360", false]]) {
      it = await apifyRunSync("dami_studio~youtube-video-downloader", {
        urls: [url], quality, subtitles, subLangs: "es", maxMegabytes: 80,
      }).catch(() => null);
      if (it?.mediaUrl) break;
    }
    if (!it?.mediaUrl) throw new Error(`YouTube no entregó el video tras 3 intentos (${it?.errorCode ?? "sin detalle"}).`);
    const sub = it.subtitles?.find((x) => /\.es\./.test(x.key ?? "")) ?? it.subtitles?.[0];
    return {
      red: "YouTube", video: it.mediaUrl, texto: it.title, cuenta: it.channel, vistas: it.viewCount,
      duracion: it.durationSeconds, transcripcion: sub ? await vttToText(sub.url) : null,
    };
  }
  throw new Error("ver_video funciona con enlaces de TikTok, Instagram, Facebook y YouTube.");
}

// Momentos a capturar: denso en el gancho (0–3 s) y luego parejo hasta el final.
function moments(dur, max) {
  const hook = [0, 0.5, 1, 1.5, 2, 3].filter((t) => t < dur);
  const rest = Math.max(0, max - hook.length);
  const from = 4;
  const ts = [...hook];
  if (dur > from && rest > 0) {
    const step = Math.max(1, (dur - from) / rest);
    for (let t = from; t < dur - 0.3 && ts.length < max; t += step) ts.push(Math.round(t * 10) / 10);
  }
  return ts;
}

// Clip de audio temporal para el reconocedor de canciones: enlace secreto que vive 3 min y no se lista en ningún lado.
const clips = new Map();
export function leerClip(id) {
  const c = clips.get(id);
  return c && c.expira > Date.now() ? c.buf : null;
}

// Reconoce la canción (Shazam vía Apify, ~0,002 USD; si no reconoce nada no cobra).
async function reconocerCancion(file, dur, dir) {
  const base = process.env.RENDER_EXTERNAL_URL;
  if (!base) return null;
  const out = path.join(dir, "clip.m4a");
  const desde = Math.max(0, Math.min(dur / 2 - 6, dur - 12));
  try {
    await run(ffmpegPath, ["-loglevel", "error", "-ss", String(desde), "-i", file, "-t", "12", "-vn", "-c:a", "aac", "-b:a", "96k", "-y", out]);
  } catch {
    return "el video no tiene audio";
  }
  const id = crypto.randomBytes(18).toString("hex");
  clips.set(id, { buf: await readFile(out), expira: Date.now() + 3 * 60_000 });
  try {
    const it = await apifyRunSync("omkar-cloud~shazam-song-recognition", { audioUrls: [`${base}/clip/${id}.m4a`], durationSeconds: 12 }, 30);
    return it?.title ? `${it.title}${it.artist_name ? " — " + it.artist_name : ""}` : null;
  } catch {
    return "Shazam no la reconoció (pasa con audio propio, o cuando la voz tapa la música)";
  } finally {
    clips.delete(id);
    for (const [k, v] of clips) if (v.expira < Date.now()) clips.delete(k);
  }
}

// Mide el arranque del audio: si hay silencio al inicio y qué tan fuerte suena el gancho frente al resto.
async function medirAudio(file) {
  const vol = async (args) => {
    const { stderr } = await run(ffmpegPath, ["-hide_banner", ...args, "-i", file, "-vn", "-af", "volumedetect", "-f", "null", "-"]);
    const m = stderr.match(/mean_volume:\s*(-?[\d.]+) dB/);
    return m ? parseFloat(m[1]) : null;
  };
  try {
    const gancho = await vol(["-t", "3"]);
    const todo = await vol([]);
    if (todo != null && todo < -70) return "video mudo: no tiene sonido";
    const { stderr } = await run(ffmpegPath, ["-hide_banner", "-t", "5", "-i", file, "-vn", "-af", "silencedetect=n=-40dB:d=0.3", "-f", "null", "-"]);
    const ini = stderr.match(/silence_start:\s*(-?[\d.]+)/);
    const fin = stderr.match(/silence_end:\s*([\d.]+)/);
    const arranque = ini && parseFloat(ini[1]) <= 0.05
      ? `silencio al inicio: el sonido empieza en el segundo ${fin ? (Math.round(parseFloat(fin[1]) * 10) / 10) : "5 o después"}`
      : "el sonido arranca desde el segundo 0";
    if (gancho == null || todo == null) return arranque;
    const dif = Math.round((gancho - todo) * 10) / 10;
    const comp = Math.abs(dif) < 2 ? "igual de fuerte que el resto" : dif > 0 ? `${dif} dB más fuerte que el resto` : `${-dif} dB más suave que el resto`;
    return `${arranque}; volumen 0–3 s ${comp} (media ${gancho} dB)`;
  } catch {
    return "el video no tiene audio";
  }
}

// «Oído» del Cazador y el Desarmador: ElevenLabs (Scribe) escucha el audio y marca voz + sonidos
// ((música), (risas), (golpe)…) con tiempos, y ffmpeg mide el volumen segundo a segundo.
// El audio se manda solo a ElevenLabs y no se guarda. Costo ~0,4 USD por hora de audio (un video de 30 s ≈ 0,003 USD).
const ELEVEN_STT = "https://api.elevenlabs.io/v1/speech-to-text";

async function volumenPorSegundo(file, dur) {
  // ebur128 da el volumen percibido (LUFS) cada 0,1 s; nos quedamos con uno por segundo (hasta 60 s).
  const { stderr } = await run(ffmpegPath, ["-hide_banner", "-loglevel", "verbose", "-t", "60", "-i", file, "-vn", "-af", "ebur128=framelog=verbose", "-f", "null", "-"]);
  const porSeg = new Map();
  for (const m of stderr.matchAll(/t:\s*([\d.]+)\s+TARGET:[^M]*M:\s*(-?[\d.]+)/g)) {
    const seg = Math.floor(parseFloat(m[1]) - 0.05);
    const v = parseFloat(m[2]);
    if (seg >= 0 && seg < Math.ceil(dur) && (!porSeg.has(seg) || v > porSeg.get(seg))) porSeg.set(seg, v);
  }
  if (!porSeg.size) return null;
  const vals = [...porSeg.entries()].sort((a, b) => a[0] - b[0]);
  const sonando = vals.map(([, v]) => v).filter((v) => v > -50).sort((a, b) => a - b);
  const mediana = sonando.length ? sonando[Math.floor(sonando.length / 2)] : -70;
  const picos = vals.filter(([, v]) => v > mediana + 4).map(([s]) => `${s}s`);
  const silencios = vals.filter(([, v]) => v < -50).map(([s]) => `${s}s`);
  return {
    curva_lufs: vals.map(([s, v]) => `${s}s ${v < -70 ? "silencio" : Math.round(v)}`).join(" · "),
    picos: picos.length ? picos.join(", ") : "sin picos claros",
    silencios: silencios.length ? silencios.join(", ") : "ninguno",
  };
}

async function escucharAudio(file, dur, dir) {
  const out = path.join(dir, "audio.mp3");
  try {
    await run(ffmpegPath, ["-loglevel", "error", "-i", file, "-t", "180", "-vn", "-ac", "1", "-ar", "22050", "-c:a", "libmp3lame", "-b:a", "64k", "-y", out]);
  } catch {
    return { estado: "el video no tiene audio" };
  }
  const res = { volumen_por_segundo: await volumenPorSegundo(file, dur).catch(() => null) ?? "no se pudo medir" };
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return { ...res, sonidos: "Falta ELEVENLABS_API_KEY en Render (la pone Fabricio): por ahora solo hay volumen." };
  try {
    const form = new FormData();
    form.append("model_id", "scribe_v2");
    form.append("tag_audio_events", "true");
    form.append("timestamps_granularity", "word");
    form.append("diarize", "true");
    form.append("file", new Blob([await readFile(out)], { type: "audio/mpeg" }), "audio.mp3");
    const r = await fetch(ELEVEN_STT, { method: "POST", headers: { "xi-api-key": key }, body: form, signal: AbortSignal.timeout(60_000) });
    if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
    const j = await r.json();
    const palabras = (j.words ?? []).filter((w) => w.type === "word");
    const eventos = (j.words ?? []).filter((w) => w.type === "audio_event");
    const f = (t) => Math.round((t ?? 0) * 10) / 10;
    // Voz en frases cortas con tiempo de inicio (corta en pausas > 0,6 s o cambio de quien habla).
    const frases = [];
    for (const w of palabras) {
      const ult = frases.at(-1);
      if (ult && w.start - ult.fin <= 0.6 && w.speaker_id === ult.quien) { ult.texto += " " + w.text; ult.fin = w.end; }
      else frases.push({ ini: w.start, fin: w.end, quien: w.speaker_id, texto: w.text });
    }
    const hablantes = new Set(palabras.map((w) => w.speaker_id).filter(Boolean)).size;
    const tVoz = palabras.reduce((a, w) => a + Math.max(0, (w.end ?? 0) - (w.start ?? 0)), 0);
    const primera = palabras[0];
    return {
      ...res,
      sonidos: eventos.length ? eventos.map((e) => `${f(e.start)}–${f(e.end)} s ${e.text}`).join(" · ") : "ElevenLabs no marcó sonidos aparte de la voz",
      voz: frases.length ? frases.map((x) => `${f(x.ini)} s${hablantes > 1 ? ` [${x.quien}]` : ""}: ${x.texto}`).join("\n") : "sin voz",
      primera_palabra_s: primera ? f(primera.start) : null,
      palabras_por_segundo: tVoz > 1 ? Math.round((palabras.length / tVoz) * 10) / 10 : null,
      personas_que_hablan: hablantes || (palabras.length ? 1 : 0),
      idioma: j.language_code ?? null,
    };
  } catch (e) {
    return { ...res, sonidos: `ElevenLabs falló (${e.message}); usa transcripcion y audio_inicio` };
  }
}

// Los cuadros se mandan por partes a tamaño completo: la respuesta tiene un tope y antes se perdía el final.
// Cada parte se guarda en memoria 15 min para que pedir la siguiente no vuelva a bajar el video.
const cache = new Map();
const CACHE_MS = 15 * 60_000;

function respuestaParte(entry, parte) {
  const n = entry.partes.length;
  const p = Math.min(Math.max(parte, 1), n);
  const content = [];
  if (p === 1) content.push({ type: "text", text: JSON.stringify(entry.info, null, 1) });
  content.push({
    type: "text",
    text: n === 1
      ? "Todos los cuadros vienen en esta respuesta."
      : `Parte ${p} de ${n}.` + (p < n ? ` Faltan cuadros: vuelve a llamar ver_video con la misma url y parte=${p + 1} antes de concluir.` : " Ya tienes todos los cuadros."),
  });
  for (const f of entry.partes[p - 1]) {
    content.push({ type: "text", text: `Cuadro en ${f.t} s:` });
    content.push({ type: "image", data: f.data, mimeType: "image/jpeg" });
  }
  return { content };
}

export async function verVideo({ url, max_cuadros = 20, parte = 1 }) {
  for (const [k, v] of cache) if (v.expira < Date.now()) cache.delete(k);
  const clave = `${url}|${max_cuadros}`;
  if (cache.has(clave)) return respuestaParte(cache.get(clave), parte);
  const meta = await resolve(url);
  const dir = await mkdtemp(path.join(tmpdir(), "vv-"));
  try {
    const file = path.join(dir, "v.mp4");
    await download(meta.video, file);
    const { stdout } = await run(ffprobe.path, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
    const dur = parseFloat(stdout) || meta.duracion || 15;
    const ts = moments(dur, Math.min(Math.max(max_cuadros, 6), 30));
    const cancionPendiente = reconocerCancion(file, dur, dir).catch(() => null);
    const audioInicio = await medirAudio(file);
    const oidoPendiente = escucharAudio(file, dur, dir).catch((e) => ({ estado: `no se pudo escuchar: ${e.message}` }));
    const frames = [];
    for (const [i, t] of ts.entries()) {
      const out = path.join(dir, `f${i}.jpg`);
      await run(ffmpegPath, ["-loglevel", "error", "-ss", String(t), "-i", file, "-frames:v", "1", "-vf", "scale=360:-2", "-q:v", "6", "-update", "1", "-y", out]);
      frames.push({ t, data: (await readFile(out)).toString("base64") });
    }
    const partes = [[]];
    let peso = 0;
    for (const f of frames) {
      if (peso + f.data.length > PRESUPUESTO_CUADROS && partes.at(-1).length) { partes.push([]); peso = 0; }
      partes.at(-1).push(f);
      peso += f.data.length;
    }
    if (meta.seguidoresPendiente) {
      meta.seguidores = await Promise.race([meta.seguidoresPendiente, new Promise((r) => setTimeout(() => r(null), 30_000))]);
    }
    if (meta.transcripcionPendiente) {
      meta.transcripcion = await Promise.race([
        meta.transcripcionPendiente,
        new Promise((r) => setTimeout(() => r(null), Math.max(0, meta.limiteTranscripcion - Date.now()))),
      ]);
    }
    const info = {
      red: meta.red, cuenta: meta.cuenta, seguidores: meta.seguidores, vistas: meta.vistas, comentarios: meta.comentarios,
      musica_segun_la_red: meta.musica ?? "la red no informa la canción",
      cancion_reconocida: (await cancionPendiente) ?? "no se pudo revisar",
      audio_inicio: audioInicio,
      audio_escuchado: await oidoPendiente,
      duracion_s: Math.round(dur * 10) / 10, fecha_publicacion: meta.fecha, texto_publicacion: meta.texto,
      transcripcion: meta.transcripcion ?? "sin transcripción (el video no tiene voz o no se pudo transcribir); lee el texto en pantalla de los cuadros",
      cuadros: ts.map((t) => `${t}s`).join(", "),
      partes_de_cuadros: partes.length,
      nota: "Mira cada cuadro tú mismo. Los primeros (0–3 s) son el gancho. audio_escuchado es el oído: sonidos con tiempos (música, risas, efectos), la voz por frases y el volumen segundo a segundo; úsalo para el gancho auditivo." + (partes.length > 1 ? ` Los cuadros vienen en ${partes.length} partes: pide todas antes de describir el video.` : ""),
    };
    const entry = { info, partes, expira: Date.now() + CACHE_MS };
    cache.set(clave, entry);
    return respuestaParte(entry, parte);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
