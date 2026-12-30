"""Receta «Respuesta a un comentario» (Soy Petra · Estilista, 26 dic 2026).

Copia el formato del viral de @millo.py (TikTok, 177 mil vistas, 65,9x, intención 48 de 50; receta
del Desarmador del 25 dic en «📐 Recetas de formato»):
  - UNA sola toma selfie en mano, sin cortes, zoom ni transiciones; arranca directo.
  - Globo blanco de comentario arriba a la izquierda (19–35 % del alto), con un comentario REAL
    copiado tal cual, sin nombre, usuario ni foto. Debajo, la palabra de llamado («Mamis 💛»),
    blanca con borde negro (justo debajo del globo). Los dos fijos desde el cuadro 0 hasta el final.
  - Cara hacia la derecha y ojos debajo de «Mamis» (se logra con encuadre / ancla_x / ancla_y).
  - Voz de la toma. Lo único que se agrega: subtítulos abajo, tarjeta «Comenta QUIERO y te explico»
    y WhatsApp 318 141 9767 los últimos 2 s (postcard.py, regla de marca).

Uso:  python3 kit/recetas/respuesta_a_comentario.py trabajo.json
Claves del trabajo (ver respuesta_a_comentario.json):
  clip, inicio, dur        la toma (dur vacío = hasta el final del clip)
  clips                    solo para la reserva del Banco: [{clip, inicio, dur}, ...] en vez de `clip`;
                           cada una puede llevar su propio encuadre, ancla_x y ancla_y
  comentario               texto del globo, tal cual lo escribieron (parte las líneas solo)
  encabezado               línea gris del globo («Responde a un comentario»)
  llamado                  «Mamis 💛»; admite emojis
  rotulo                   opcional, pequeño arriba a la derecha («Día 26»)
  encuadre                 acercamiento fijo (1,0 = sin acercar). No es zoom animado.
  ancla_x, ancla_y         qué parte del cuadro se conserva al acercar: 0 = izquierda / arriba,
                           0,5 = centro, 1 = derecha / abajo. Ancla 0,0 lleva la cara a la derecha y abajo.
  y_texto                  alto (0–1) donde empieza el globo (0,188). Si la cara está lejos o al centro (reserva
                           del Banco) y los textos la tapan, súbelo (0,09) o cambia el encuadre.
  palabras                 JSON [{text, start, end}] con los tiempos del CLIP (o de `voz`); se resta
                           `inicio` solo cuando la voz es la de la toma. Sin él no hay subtítulos.
  y_subs                   alto (0–1) del centro del subtítulo (0,78)
  cierre                   texto de la tarjeta final («Comenta QUIERO y te explico»)
  voz                      mp3 de voz IA (reserva); si falta, se usa la voz real de la toma
  musica, vol_musica       opcional (el original no lleva); 0,06 por defecto
  sfx                      true por defecto: pop en el globo (s 0) y ding en el cierre
  salida                   mp4 final (-14 LUFS)
"""
import json, os, re, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont, ImageFilter

KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 1080, 1920
job = json.load(open(sys.argv[1]))
tmp = tempfile.mkdtemp(prefix="receta_")

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit("Falló: " + " ".join(cmd[:6]) + "\n" + r.stderr[-1500:])
    return r.stdout

def probe(path, *args):
    return run(["ffprobe", "-v", "error", *args, "-of", "default=nw=1:nk=1", path]).strip().split("\n")[0].strip(",")

tomas = [dict(c) for c in job.get("clips") or [{"clip": job["clip"], "inicio": job.get("inicio", 0), "dur": job.get("dur")}]]
for c in tomas:
    c["inicio"] = float(c.get("inicio") or 0)
    c["dur"] = float(c.get("dur") or float(probe(c["clip"], "-show_entries", "format=duration")) - c["inicio"])
total = sum(c["dur"] for c in tomas)
T_CIERRE = total - 2.7   # igual que el WhatsApp de postcard.py: quieto los últimos 2 s

# 1. Textos fijos (PIL: Poppins + emojis a color)
EMOJI_FONT = next((p for p in ["/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf",
                               "/usr/share/fonts/noto/NotoColorEmoji.ttf"] if os.path.exists(p)), None)
EMOJI_RE = re.compile("[\U0001F300-\U0001FAFF\u2600-\u27BF\u2764\uFE0F\u200D]+")
def font(name, size): return ImageFont.truetype(f"{KIT}/fonts/Poppins-{name}.ttf", size)
D0 = ImageDraw.Draw(Image.new("RGBA", (1, 1)))

def emoji_img(e, h):
    if not EMOJI_FONT: return None
    im = Image.new("RGBA", (160 * max(1, len(e)), 160), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((10, 10), e, font=ImageFont.truetype(EMOJI_FONT, 109), embedded_color=True)
    bb = im.getbbox()
    if not bb: return None
    im = im.crop(bb)
    return im.resize((int(im.width * h / im.height), h), Image.LANCZOS)

def linea(texto, fnt, fill, borde=0, borde_color=(0, 0, 0, 255)):
    """Una línea de texto con emojis, en su propio lienzo."""
    partes, pos = [], 0
    for m in EMOJI_RE.finditer(texto):
        if m.start() > pos: partes.append(("t", texto[pos:m.start()]))
        partes.append(("e", m.group().replace("\uFE0F", ""))); pos = m.end()
    if pos < len(texto): partes.append(("t", texto[pos:]))
    asc, desc = fnt.getmetrics(); lh = asc + desc + borde * 2
    piezas = []
    for k, v in partes:
        if k == "t": piezas.append((v, int(D0.textlength(v, font=fnt)) + borde * 2))
        else:
            im = emoji_img(v, int(fnt.size * 1.02))
            if im is not None: piezas.append((im, im.width + 8))
    can = Image.new("RGBA", (max(1, sum(w for _, w in piezas)), lh), (0, 0, 0, 0)); d = ImageDraw.Draw(can); x = 0
    for v, w in piezas:
        if isinstance(v, str):
            d.text((x + borde, borde), v, font=fnt, fill=fill, stroke_width=borde, stroke_fill=borde_color)
        else: can.alpha_composite(v, (x + 4, (lh - v.height) // 2))
        x += w
    return can

def sombra(img, r, dy, a):
    pad = r * 3
    can = Image.new("RGBA", (img.width + pad * 2, img.height + pad * 2), (0, 0, 0, 0))
    sh = Image.new("RGBA", img.size, (0, 0, 0, 255)); sh.putalpha(img.getchannel("A").point(lambda p: int(p * a)))
    can.alpha_composite(sh, (pad, pad + dy)); can = can.filter(ImageFilter.GaussianBlur(r))
    can.alpha_composite(img, (pad, pad)); return can, pad

def globo(encabezado, comentario):
    """Caja blanca redondeada con colita abajo a la izquierda; ancho ≈ la mitad de la pantalla."""
    fe, fc = font("Medium", 32), font("Bold", 48)
    x_txt, max_w = 112, 410
    lineas, cur = [], ""
    for p in comentario.split():
        pr = (cur + " " + p).strip()
        if cur and D0.textlength(EMOJI_RE.sub("mm", pr), font=fc) > max_w: lineas.append(cur); cur = p
        else: cur = pr
    lineas.append(cur)
    ims = [linea(l, fc, (15, 15, 18, 255)) for l in lineas]
    ie = linea(encabezado, fe, (130, 130, 138, 255))
    w = x_txt + max(max_w, ie.width, *[i.width for i in ims]) + 34
    h = 28 + 44 + 58 * len(ims) + 26
    can = Image.new("RGBA", (w, h + 34), (0, 0, 0, 0)); d = ImageDraw.Draw(can)
    d.rounded_rectangle((0, 0, w - 1, h - 1), radius=26, fill=(255, 255, 255, 255))
    d.polygon([(0, h - 40), (0, h + 30), (52, h - 2)], fill=(255, 255, 255, 255))
    d.ellipse((24, 30, 90, 96), fill=(255, 92, 147, 255))          # corazón Petra: nunca la foto de quien comentó
    co = Image.open(KIT + "/icons/heart.png").convert("RGBA").resize((42, 42)); bl = Image.new("RGBA", co.size, (255, 255, 255, 255))
    bl.putalpha(co.getchannel("A")); can.alpha_composite(bl, (36, 42))
    can.alpha_composite(ie, (x_txt, 24))
    for n, i in enumerate(ims): can.alpha_composite(i, (x_txt, 66 + 58 * n))
    return can

fijo = Image.new("RGBA", (W, H), (0, 0, 0, 0))
g = globo(job.get("encabezado", "Responde a un comentario"), job["comentario"])
X0, Y0 = 88, int(H * float(job.get('y_texto', 0.188)))
gs, pad = sombra(g, 10, 6, 0.28)
fijo.alpha_composite(gs, (X0 - pad, Y0 - pad))
if job.get("llamado", "Mamis 💛"):
    im = linea(job.get("llamado", "Mamis 💛"), font("Bold", int(job.get("tam_llamado", 104))), (255, 255, 255, 255), 9)
    # debajo del globo; el centro del original cae en ≈ 45 % del ancho
    x = max(X0, min(int(W * 0.455) - im.width // 2, W - 60 - im.width))
    fijo.alpha_composite(im, (x, Y0 + g.height - 34))   # pegado al globo: así no baja a los ojos
if job.get("rotulo"):
    im = linea(job["rotulo"], font("Bold", 50), (255, 255, 255, 255), 6)
    fijo.alpha_composite(im, (W - 70 - im.width, Y0 + 6))
fijo.save(f"{tmp}/fijo.png")

cierre = Image.new("RGBA", (W, H), (0, 0, 0, 0))
im = linea(job.get("cierre", "Comenta QUIERO y te explico"), font("ExtraBold", 54), (255, 255, 255, 255))
pw, ph = im.width + 76, 112
p = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
ImageDraw.Draw(p).rounded_rectangle((0, 0, pw - 1, ph - 1), radius=ph // 2, fill=(255, 92, 147, 255))
p.alpha_composite(im, (38, (ph - im.height) // 2 + 2))
p, pad = sombra(p, 12, 8, 0.35)
cierre.alpha_composite(p, ((W - p.width) // 2, int(H * 0.66) + 175 - 20 - ph - pad))   # justo encima del WhatsApp
cierre.save(f"{tmp}/cierre.png")

# 2. Subtítulos: máx. 3 palabras, blancos con borde negro, hasta que entra el cierre
def ts(x): return f"{int(x // 3600)}:{int(x % 3600 // 60):02d}:{x % 60:05.2f}"
ev = []
if job.get("palabras"):
    off = 0 if (job.get("voz") or job.get("clips")) else tomas[0]["inicio"]
    ws = [dict(w, start=w["start"] - off, end=w["end"] - off) for w in json.load(open(job["palabras"]))
          if w.get("type", "word") == "word" and w["text"].strip()]
    ws = [w for w in ws if 0 <= w["start"] < T_CIERRE]
    cur = []
    for i, w in enumerate(ws):
        cur.append(w); nxt = ws[i + 1] if i + 1 < len(ws) else None
        txt = " ".join(x["text"].strip() for x in cur)
        if len(cur) >= 3 or txt[-1] in ".,?:!" or len(txt) > 15 or not nxt or nxt["start"] - w["end"] > 0.4:
            fin = min(max(w["end"], min(nxt["start"] if nxt else 1e9, w["end"] + 0.35)), T_CIERRE)
            ev.append(f"Dialogue: 0,{ts(cur[0]['start'])},{ts(fin)},Sub,,0,0,0,,{{\\pos({W // 2},{int(H * job.get('y_subs', 0.78))})}}{txt}")
            cur = []
open(f"{tmp}/s.ass", "w").write("""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Poppins,118,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,-1,0,0,0,100,100,0,0,1,8,3,5,60,60,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""" + "\n".join(ev) + "\n")

# 3. Video: HDR → SDR, encuadre fijo, color de la plantilla v3, textos
# Los clips HDR ya salen vivos de TONE: con el realce normal quedaban naranjas y quemados (Editor, 29 dic).
COLOR = "eq=contrast=1.05:saturation=1.18:brightness=0.02:gamma_r=1.03:gamma_b=0.97"
COLOR_HDR = "eq=contrast=1.02:saturation=0.90"
TONE = "zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,"
inp, fc = [], ""
for n, c in enumerate(tomas):
    enc, ax, ay = (float(c.get(k, job.get(k, v))) for k, v in (("encuadre", 1.0), ("ancla_x", 0.5), ("ancla_y", 0.5)))
    ew, eh = int(W * max(1.0, enc)) // 2 * 2, int(H * max(1.0, enc)) // 2 * 2
    tr = probe(c["clip"], "-select_streams", "v:0", "-show_entries", "stream=color_transfer")
    pre = TONE if tr == "smpte2084" else (TONE.replace("zscale=t=linear", "zscale=tin=arib-std-b67:t=linear", 1) if tr == "arib-std-b67" else "")
    inp += ["-ss", str(c["inicio"]), "-t", str(c["dur"]), "-i", c["clip"]]
    # primero se achica (los clips 4K en HDR son lentos de convertir) y luego se corrige el color
    fc += (f"[{n}:v]scale={ew}:{eh}:force_original_aspect_ratio=increase,crop={W}:{H}:(iw-{W})*{ax}:(ih-{H})*{ay},{pre}fps=30,setsar=1,"
           f"{COLOR_HDR if pre else COLOR},format=yuv420p[v{n}];")
N = len(tomas)
fc += "".join(f"[v{n}]" for n in range(N)) + f"concat=n={N}:v=1:a=0[m];"
fc += (f"[{N + 1}:v]format=rgba,fade=t=in:st={T_CIERRE:.3f}:d=0.2:alpha=1[ci];"
       f"[m][{N}:v]overlay=0:0:format=auto[a1];[a1][ci]overlay=0:0:format=auto:enable='gte(t,{T_CIERRE:.3f})':shortest=1[a2];"
       f"[a2]subtitles={tmp}/s.ass:fontsdir={KIT}/fonts,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv[o]")
base = f"{tmp}/base.mp4"
run(["ffmpeg", "-v", "error", "-y", *inp, "-i", f"{tmp}/fijo.png", "-loop", "1", "-framerate", "30", "-t", f"{total:.3f}", "-i", f"{tmp}/cierre.png",
     "-filter_complex", fc, "-map", "[o]", "-an", "-t", f"{total:.3f}", "-c:v", "libx264", "-preset", "fast", "-crf", "16",
     "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv", base])

# 4. WhatsApp 318 141 9767 los últimos 2 s (misma píldora de Postcard)
fx = f"{tmp}/fx.mp4"
json.dump({"input": base, "output": fx, "big": [], "icons": [], "cards": [], "end": None, "total": total}, open(f"{tmp}/pc.json", "w"))
run([sys.executable, KIT + "/postcard.py", f"{tmp}/pc.json"])

# 5. Audio: voz real de la toma (o voz IA), música opcional, pop y ding; -14 LUFS
inputs, fc, mix, n = ["-i", fx], "", [], 1
if job.get("voz"):
    inputs += ["-i", job["voz"]]; fc += f"[{n}:a]aresample=44100[voz];"; mix.append("[voz]"); n += 1
else:
    for c in tomas:
        inputs += ["-ss", str(c["inicio"]), "-t", str(c["dur"]), "-i", c["clip"]]
    # atrim+apad: el sonido de cada toma dura exactamente lo mismo que su video
    fc += "".join(f"[{n + k}:a:0]aresample=44100,aformat=channel_layouts=stereo,apad,atrim=0:{c['dur']:.3f}[t{k}];" for k, c in enumerate(tomas))
    fc += "".join(f"[t{k}]" for k in range(N)) + f"concat=n={N}:v=0:a=1,afade=t=out:st={total - 0.25:.3f}:d=0.25[voz];"; mix.append("[voz]"); n += N
if job.get("musica"):
    inputs += ["-stream_loop", "-1", "-i", job["musica"]]
    fc += f"[{n}:a]aresample=44100,volume={job.get('vol_musica', 0.06)},afade=t=in:d=0.4,afade=t=out:st={total - 1.2:.3f}:d=1.2[mus];"; mix.append("[mus]"); n += 1
if job.get("sfx", True):
    for f_, t_ in (("pop-1", 0.0), ("ding-1", T_CIERRE + 0.1)):
        inputs += ["-i", f"{KIT}/sfx/{f_}.mp3"]
        fc += f"[{n}:a]aresample=44100,volume=0.35,adelay={int(t_ * 1000)}:all=1[s{n}];"; mix.append(f"[s{n}]"); n += 1
fc += f"{''.join(mix)}amix=inputs={len(mix)}:duration=longest:normalize=0,apad,atrim=0:{total:.3f},loudnorm=I=-14:TP=-1.5:LRA=7[a]"
out = job["salida"]
run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", fc, "-map", "0:v", "-map", "[a]", "-t", f"{total:.2f}",
     "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "44100", "-b:a", "192k",
     "-movflags", "+faststart", out])
def lufs(p):
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", subprocess.run(["ffmpeg", "-hide_banner", "-i", p, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr)
    return float(m[-1]) if m else -14.0
v = lufs(out)
if abs(-14.0 - v) > 0.4:
    run(["ffmpeg", "-v", "error", "-y", "-i", out, "-c:v", "copy", "-af", f"volume={-14.0 - v:.2f}dB,alimiter=limit=0.84:level=false",
         "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out + ".tmp.mp4"])
    os.replace(out + ".tmp.mp4", out)
print("Listo:", out, f"{total:.1f}s", f"{lufs(out):.1f} LUFS")
