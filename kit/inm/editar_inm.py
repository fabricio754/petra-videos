"""Editor INM (Petra Plataforma Inmobiliaria): arma un video terminado a partir de un trabajo JSON.

Uso:  python3 kit/inm/editar_inm.py trabajo.json

Plantilla aparte de la de Soy Petra (kit/editar.py no se toca). Ver ejemplo_trabajo_inm.json.

El trabajo trae:
  segmentos   lista de {clip, inicio, dur}: tomas del inmueble/conjunto en orden (archivos ya descargados
              de Petra Agentes con listar_media_conjunto)
  voz         (opcional) mp3 de la narración (voz Sofía de ElevenLabs)
  palabras    (opcional) JSON de palabras con tiempos [{text, start, end}] para los subtítulos
  gancho      (opcional) {texto, resaltar:[palabras], t1}: texto grande al centro desde el cuadro 0
              («\\n» = salto de línea); las palabras de `resaltar` van en caja menta
  fichas      lista de {t0, t1, rotulo, titulo, detalle, cifra, icono}: tarjeta arriba que cambia por
              espacio (rótulo menta / título blanco o coral si cifra=true / detalle). Datos SIEMPRE de
              Petra Agentes (ficha_inmueble, ficha_conjunto)
  cierre      (opcional) {titulo, sub, dur}: tarjeta final con el botón coral del WhatsApp 300 121 5868.
              Va SIEMPRE en los últimos segundos (3,5 s por defecto) aunque el trabajo no la traiga
  subs_fin    (opcional) segundo desde el cual ya no hay subtítulos (por defecto, el inicio del cierre)
  musica      (opcional) mp3 con licencia; vol_musica (0.22 por defecto), baja sola cuando hay voz
  salida      ruta del video final
  variante    (opcional) cambios de prueba A/B del Estilista INM. Vacío = plantilla OFICIAL «precio_3s»
              (desde el 10 dic 2026). "base" = la plantilla vieja del 5 dic (logo + fichas oscuras).
              "ficha_compacta": la ficha de arriba sale chica, al ancho del texto (tapa ~7 % y no ~17 %)
              "limpia": ficha_compacta + sin logo arriba en el cuerpo (el logo sale solo en el cierre);
                        la ficha sube a donde estaba el logo
              "viral_tipico": hecha desde cero con la forma del viral típico (15 virales Top, 10 dic):
                        sin logo ni fichas en el cuerpo; UN texto corto fijo arriba (clave `texto_corto`,
                        o sale de la ficha con cifra + la zona de la primera ficha); gancho blanco sin caja;
                        subtítulos chicos al centro. El cierre con el WhatsApp no cambia
              "limpia_sin_caja": como «limpia» (textos que cambian por toma, logo solo en el cierre) pero
                        SIN caja: letra blanca con borde y sombra, centrada arriba; subtítulos ~80 px.
                        La primera ficha (t0 = 0) debe ser operación + precio + barrio
              "precio_3s": como «limpia_sin_caja» pero SIN los textos de arriba que cambian por toma: solo la
                        primera ficha (operación + precio + barrio) desde el cuadro 0 hasta el seg. 3 (clave
                        `precio_hasta`, 3.0 por defecto); después el cuerpo lleva solo subtítulos (80 px).
                        El gancho sigue igual, con la caja menta. Logo solo en el cierre
  texto_corto (opcional, solo viral_tipico) texto fijo arriba, máx. 2 líneas con \n. Datos de Petra Agentes

Pasos: montaje 1080x1920 a 30 fps con zoom suave por toma → logo, gancho, fichas y cierre (PNG de
graficos_inm.py) → subtítulos palabra por palabra (activa en menta) → mezcla voz + música a -14 LUFS.
"""
import json, os, subprocess, sys, tempfile

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import graficos_inm as g  # noqa: E402

job = json.load(open(sys.argv[1]))
tmp = tempfile.mkdtemp(prefix="petra_inm_")
VARIANTES = set((job.get("variante") or "").replace(" ", "").split("+")) - {""}
# Plantilla oficial desde el 10 dic 2026 7:09 p. m. (Fabricio eligió «precio_3s»): sin variante = precio_3s.
# La plantilla vieja (logo arriba + fichas oscuras) queda solo con "variante": "base".
if not VARIANTES:
    VARIANTES = {"precio_3s"}
VARIANTES.discard("base")
VIRAL = "viral_tipico" in VARIANTES  # Fabricio, 10 dic 8:04 a. m.: «inspirado en los virales»
if VIRAL:
    VARIANTES |= {"sin_logo"}
PRECIO_3S = "precio_3s" in VARIANTES  # Fabricio, 10 dic 11:04 a. m.: «solo dejar la operación y el precio en los primeros 3 segundos»
if PRECIO_3S:
    VARIANTES |= {"limpia_sin_caja"}
SIN_CAJA = "limpia_sin_caja" in VARIANTES  # Fabricio, 10 dic 10:53 a. m.: limpia pero sin caja, como los virales
if SIN_CAJA:
    VARIANTES |= {"sin_logo"}
if "limpia" in VARIANTES:  # «limpia» = ficha_compacta + sin logo en el cuerpo (Fabricio, 10 dic 7:45 a. m.)
    VARIANTES |= {"ficha_compacta", "sin_logo"}


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit("Falló: " + " ".join(cmd[:6]) + "\n" + r.stderr[-1500:])
    return r.stdout


def transfer(path):
    return run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_transfer",
                "-of", "default=nw=1:nk=1", path]).strip().split("\n")[0].strip(",")


TONE = "zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,"
CROP = ("scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,fps=30,setsar=1,"
        "unsharp=5:5:0.6,eq=contrast=1.04:saturation=1.10:brightness=0.015")


def zoom(i, d):
    """Zoom suave: la primera toma entra con un golpe corto; las demás alternan acercar y alejar."""
    if i == 0:
        z = "(1+0.10*max(0,1-t/0.35))"
    elif i % 2:
        z = f"(1+0.06*t/{d})"
    else:
        z = f"(1.06-0.06*t/{d})"
    return (f",scale=w='trunc(1080*{z}/2)*2':h='trunc(1920*{z}/2)*2':eval=frame:flags=bicubic,"
            "crop=1080:1920,format=yuv420p")


# 1. Montaje
segs = job["segmentos"]
parts = []
for i, s in enumerate(segs):
    tr = transfer(s["clip"])
    pre = TONE if tr == "smpte2084" else (TONE.replace("zscale=t=linear", "zscale=tin=arib-std-b67:t=linear", 1) if tr == "arib-std-b67" else "")
    out = f"{tmp}/s{i:02d}.mp4"
    run(["ffmpeg", "-v", "error", "-y", "-ss", str(s["inicio"]), "-t", str(s["dur"]), "-i", s["clip"],
         "-vf", pre + CROP + zoom(i, s["dur"]) + ",setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709",
         "-an", "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-pix_fmt", "yuv420p", out])
    parts.append(out)
with open(f"{tmp}/lista.txt", "w") as f:
    f.writelines(f"file '{p}'\n" for p in parts)
mont = f"{tmp}/montaje.mp4"
run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{tmp}/lista.txt", "-c", "copy", mont])
total = round(sum(s["dur"] for s in segs), 3)

# 2. Gráficos (PNG) con sus tiempos: [(png, t0, t1, entra_desde_arriba)]
cie = dict(job.get("cierre") or {})
cie_dur = cie.get("dur", 3.5)
cie_t0 = round(total - cie_dur, 3)  # el cierre con el WhatsApp va SIEMPRE al final
capas = []


def guardar(img, nombre):
    p = f"{tmp}/{nombre}.png"
    img.save(p)
    return p


if "sin_logo" not in VARIANTES:  # en «limpia» el logo sale solo en el cierre
    capas.append((guardar(g.logo(), "logo"), 0, cie_t0, False))
hook = job.get("gancho")
if hook:
    img_g = g.gancho_viral(hook["texto"]) if VIRAL else g.gancho(hook["texto"], hook.get("resaltar", []))
    capas.append((guardar(img_g, "gancho"), 0, hook["t1"], None))
if VIRAL:
    corto = job.get("texto_corto")
    if not corto:  # sale de los datos del trabajo (que vienen de Petra Agentes): operación + precio / zona
        fis = job.get("fichas", [])
        cif = next((f for f in fis if f.get("cifra")), None)
        lin1 = f"{cif['rotulo']} {cif['titulo']}" if cif else (fis[0]["titulo"] if fis else "")
        lin2 = fis[0].get("detalle", "") if fis else ""
        corto = "\n".join(x for x in (lin1, lin2) if x).upper()
    if corto:
        capas.append((guardar(g.texto_corto(corto), "texto_corto"), 0, cie_t0, False))
fichas = [] if VIRAL else job.get("fichas", [])
if PRECIO_3S:  # solo operación + precio + barrio, los primeros segundos; nada que cambie por toma
    fichas = [dict(fi, t1=min(fi["t1"], job.get("precio_hasta", 3.0))) for fi in fichas[:1] if fi["t0"] == 0]
for k, fi in enumerate(fichas):
    t1 = min(fi["t1"], cie_t0)
    if t1 - fi["t0"] < 0.3:
        continue
    hacer_ficha = (g.ficha_sin_caja if SIN_CAJA else g.ficha_compacta if "ficha_compacta" in VARIANTES
                   else g.ficha)  # prueba A/B del Estilista INM
    extra = {"y": 170} if "sin_logo" in VARIANTES else {}  # sin logo, la ficha sube (fuera de la barra de la app)
    img = hacer_ficha(fi.get("rotulo", ""), fi.get("titulo", ""), fi.get("detalle", ""), fi.get("cifra", False), icono=fi.get("icono"), **extra)
    capas.append((guardar(img, f"ficha{k}"), fi["t0"], t1, True))
capas.append((guardar(g.cierre(cie.get("titulo", "¿Te interesa?"), cie.get("sub", "Escríbenos y agenda tu visita")), "cierre"), cie_t0, total, False))

inputs = ["-i", mont]
fc, ult = [], "[0:v]"
for n, (png, a, b, desliza) in enumerate(capas, start=1):
    inputs += ["-loop", "1", "-framerate", "30", "-t", f"{total:.3f}", "-i", png]
    fade_in = 0 if a == 0 else 0.18  # logo y gancho completos desde el cuadro 0
    filtros = "format=rgba"
    if fade_in:
        filtros += f",fade=t=in:st={a}:d={fade_in}:alpha=1"
    if b < total - 0.05:
        filtros += f",fade=t=out:st={max(b - 0.15, a)}:d=0.15:alpha=1"
    fc.append(f"[{n}:v]{filtros}[g{n}]")
    y = f"if(lt(t-{a},0.22),-36*(1-(t-{a})/0.22),0)" if desliza else "0"
    fc.append(f"{ult}[g{n}]overlay=x=0:y='{y}':enable='between(t,{a},{b})':eval=frame[v{n}]")
    ult = f"[v{n}]"
fx = f"{tmp}/efectos.mp4"
run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(fc), "-map", ult, "-t", f"{total:.3f}",
     "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-pix_fmt", "yuv420p", fx])

# 3. Subtítulos: frases de máx. 3 palabras abajo, palabra activa en menta (libass)
def ts(x):
    return f"{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}"


words = json.load(open(job["palabras"])) if job.get("palabras") else []
words = [w for w in words if w["text"].strip()]
fin = min(job.get("subs_fin", cie_t0), cie_t0)
g1 = hook["t1"] if hook else 0
chunks, cur = [], []
for i, w in enumerate(words):
    cur.append(w)
    txt = " ".join(x["text"].strip() for x in cur)
    nxt = words[i + 1] if i + 1 < len(words) else None
    corte = nxt is None or nxt["start"] - w["end"] > 0.4
    if len(cur) >= 3 or w["text"].strip()[-1] in ".,?:!" or len(txt) > 18 or corte:
        chunks.append(cur); cur = []
MENTA_ASS = "&H00B8E27E&"  # BGR de #7EE2B8
ev = []
for k, cw in enumerate(chunks):
    a, b = cw[0]["start"], cw[-1]["end"]
    nxt = chunks[k + 1][0]["start"] if k + 1 < len(chunks) else b + 0.3
    b = min(max(b, min(nxt, b + 0.25)), fin)
    if a < g1 or a >= fin:
        continue
    for j, w in enumerate(cw):
        w0 = a if j == 0 else w["start"]
        w1 = cw[j + 1]["start"] if j + 1 < len(cw) else b
        w0, w1 = min(w0, fin), min(w1, fin)  # nada de subtítulos encima del cierre (10 dic: «300 121 5868» tapaba el botón)
        if w1 <= w0:
            continue
        partes = []
        for m, x in enumerate(cw):
            t = x["text"].strip()
            if m == j:
                partes.append("{\\c" + MENTA_ASS + "\\fscx100\\fscy100\\t(0,70,\\fscx110\\fscy110)\\t(70,150,\\fscx104\\fscy104)}" + t + "{\\c&H00FFFFFF&\\fscx100\\fscy100}")
            else:
                partes.append(t)
        entrada = "{\\fad(60,0)}" if j == 0 else ""
        ev.append(f"Dialogue: 0,{ts(w0)},{ts(w1)},Sub,,0,0,0,," + entrada + " ".join(partes))
# viral_tipico: subtítulos chicos (~68 px, como los virales) al centro (y ≈ 60 %), borde negro fino
# viral_tipico y limpia_sin_caja: ~80 px (Fabricio, 10 dic 10:53 a. m.: en viral_tipico quedaron chicos)
estilo_sub = ("Nunito Black,80,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,0,0,1,6,2,2,60,60,760,1"
              if VIRAL else
              "Nunito Black,80,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,0,0,1,7,3,2,60,60,500,1"
              if SIN_CAJA else "Nunito Black,104,&H00FFFFFF,&H00FFFFFF,&H00181D0B,&H96000000,0,0,0,0,100,100,0,0,1,9,4,2,60,60,500,1")
ass = f"{tmp}/subs.ass"
open(ass, "w").write("""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,""" + estilo_sub + """

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + "\n".join(ev) + "\n")

# 4. Mezcla final: voz + música con ducking, -14 LUFS
inputs = ["-i", fx]
fc = f"[0:v]subtitles={ass}:fontsdir={AQUI}/fonts[vv];"
vol = job.get("vol_musica", 0.22)
if job.get("voz"):
    inputs += ["-i", job["voz"]]
    if job.get("musica"):
        inputs += ["-stream_loop", "-1", "-i", job["musica"]]
        fc += (f"[1:a]aresample=44100,apad,asplit=2[v][sc];"
               f"[2:a]aresample=44100,volume={vol},afade=t=in:d=0.4,afade=t=out:st={max(total - 1.2, 0)}:d=1.2[m];"
               "[m][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[md];"
               "[v][md]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=7[a]")
    else:
        fc += "[1:a]aresample=44100,apad,loudnorm=I=-14:TP=-1.5:LRA=7[a]"
elif job.get("musica"):
    inputs += ["-stream_loop", "-1", "-i", job["musica"]]
    fc += f"[1:a]aresample=44100,afade=t=out:st={max(total - 1.2, 0)}:d=1.2,loudnorm=I=-14:TP=-1.5:LRA=7[a]"
else:
    fc += "anullsrc=r=44100:cl=stereo[a]"
run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", fc, "-map", "[vv]", "-map", "[a]", "-t", f"{total:.3f}",
     "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
     "-movflags", "+faststart", job["salida"]])
# Ajuste final: loudnorm de una pasada queda ~1 dB corto; medimos y corregimos a -14 LUFS.
import re
_m = subprocess.run(["ffmpeg", "-hide_banner", "-i", job["salida"], "-af", "ebur128", "-f", "null", "-"],
                    capture_output=True, text=True).stderr
_i = re.findall(r"I:\s+(-?[\d.]+) LUFS", _m)
print("Volumen medido:", _i[-1] if _i else "?", "LUFS")
if _i and abs(-14.0 - float(_i[-1])) > 0.4:
    _tmp = job["salida"] + ".tmp.mp4"
    run(["ffmpeg", "-v", "error", "-y", "-i", job["salida"], "-c:v", "copy", "-af",
         f"volume={-14.0 - float(_i[-1]):.2f}dB,alimiter=limit=0.89:level=false", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", _tmp])
    os.replace(_tmp, job["salida"])
print("Listo:", job["salida"], f"{total:.1f}s")
