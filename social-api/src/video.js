// ver_video: baja un video público (TikTok, Instagram Reel o YouTube Short), saca cuadros con ffmpeg
// y los devuelve como imágenes para que el agente los mire él mismo.
// Nada se guarda: todo vive en una carpeta temporal que se borra al terminar.
import { mkdtemp, rm, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import ffmpegPath from "ffmpeg-static";
import ffprobe from "ffprobe-static";

const run = promisify(execFile);
const APIFY = "https://api.apify.com/v2";

function apifyToken() {
  const t = process.env.APIFY_TOKEN;
  if (!t) throw new Error("Falta APIFY_TOKEN en Render (lo pega Fabricio).");
  return t;
}

async function apifyRunSync(actor, input) {
  const r = await fetch(`${APIFY}/acts/${actor}/run-sync-get-dataset-items?timeout=120&maxTotalChargeUsd=0.5`, {
    method: "POST",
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
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`No pude bajar el video: ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > 150 * 1024 * 1024) throw new Error("Video demasiado grande (>150 MB).");
  await writeFile(file, buf);
}

async function vttToText(url) {
  try {
    const headers = url.startsWith(APIFY) ? { authorization: `Bearer ${apifyToken()}` } : {};
    const r = await fetch(url, { headers });
    if (!r.ok) return null;
    const lines = (await r.text()).split(/\r?\n/);
    const out = [];
    let t = null;
    for (const l of lines) {
      const m = l.match(/^(\d{2}:)?(\d{2}):(\d{2})[.,]\d{3}\s+-->/);
      if (m) { t = `${m[2]}:${m[3]}`; continue; }
      if (t && l.trim() && !/^WEBVTT|^\d+$/.test(l.trim())) {
        if (!out.length || !out[out.length - 1].endsWith(l.trim())) out.push(`[${t}] ${l.trim()}`);
        t = null;
      }
    }
    return out.join("\n") || null;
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
    const sub = subs.find((s) => /^es/i.test(s.language ?? "")) ?? subs[0];
    return {
      red: "TikTok", video, texto: it.text, cuenta: it.authorMeta?.name, seguidores: it.authorMeta?.fans,
      vistas: it.playCount, comentarios: it.commentCount, duracion: it.videoMeta?.duration,
      transcripcion: sub ? await vttToText(sub.downloadLink ?? sub.tiktokLink) : null,
    };
  }
  if (/instagram\.com/.test(url)) {
    const [it, tr] = await Promise.all([
      apifyRunSync("apify~instagram-scraper", { directUrls: [url], resultsType: "posts", resultsLimit: 1 }),
      apifyRunSync("tubetext~instagram-reels-transcript", { urls: [url], includeTimestampedText: true }).catch(() => null),
    ]);
    if (!it.videoUrl) throw new Error("Esa publicación de Instagram no tiene video.");
    return {
      red: "Instagram", video: it.videoUrl, texto: it.caption, cuenta: it.ownerUsername,
      vistas: it.videoPlayCount ?? it.videoViewCount, comentarios: it.commentsCount, duracion: it.videoDuration,
      transcripcion: tr?.timestampedText || tr?.transcript || (tr?.audioType ? `sin voz (${tr.audioType}${tr.musicTitle ? ": " + tr.musicTitle : ""})` : null),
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
  throw new Error("ver_video funciona con enlaces de TikTok, Instagram y YouTube.");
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

export async function verVideo({ url, max_cuadros = 20 }) {
  const meta = await resolve(url);
  const dir = await mkdtemp(path.join(tmpdir(), "vv-"));
  try {
    const file = path.join(dir, "v.mp4");
    await download(meta.video, file);
    const { stdout } = await run(ffprobe.path, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
    const dur = parseFloat(stdout) || meta.duracion || 15;
    const ts = moments(dur, Math.min(Math.max(max_cuadros, 6), 30));
    const frames = [];
    for (const [i, t] of ts.entries()) {
      const out = path.join(dir, `f${i}.jpg`);
      await run(ffmpegPath, ["-loglevel", "error", "-ss", String(t), "-i", file, "-frames:v", "1", "-vf", "scale=360:-2", "-q:v", "6", "-update", "1", "-y", out]);
      frames.push({ t, data: (await readFile(out)).toString("base64") });
    }
    const info = {
      red: meta.red, cuenta: meta.cuenta, seguidores: meta.seguidores, vistas: meta.vistas, comentarios: meta.comentarios,
      duracion_s: Math.round(dur * 10) / 10, texto_publicacion: meta.texto,
      transcripcion: meta.transcripcion ?? "sin transcripción (el video no tiene voz o no se pudo transcribir); lee el texto en pantalla de los cuadros",
      cuadros: ts.map((t) => `${t}s`).join(", "),
      nota: "Mira cada cuadro tú mismo. Los primeros (0–3 s) son el gancho.",
    };
    const content = [{ type: "text", text: JSON.stringify(info, null, 1) }];
    for (const f of frames) {
      content.push({ type: "text", text: `Cuadro en ${f.t} s:` });
      content.push({ type: "image", data: f.data, mimeType: "image/jpeg" });
    }
    return { content };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
