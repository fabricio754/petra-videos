"""Receta «Pregunta con bebé» (Soy Petra · Estilista, 19 dic 2026).

Copia el formato del viral de @yosoyjannii (TikTok, 155 mil vistas, 45,7x; receta del Desarmador
del 18 dic en «📐 Recetas de formato»):
  - UNA sola toma en mano, sin cortes, sin zoom ni transiciones; arranca ya en movimiento.
  - Texto fijo desde el cuadro 0 hasta el final: una pregunta abierta a otras mamás en coral con
    borde blanco fino, centrada justo debajo de la mitad (52–65 % del alto), y una línea pequeña
    blanca con sombra debajo («(Para las mamás en Colombia)»). Sin caja, sin animación.
  - Sin subtítulos. Audio: sonido real de la toma + música suave con licencia muy baja.
  - WhatsApp 318 141 9767 los últimos 2 s (postcard.py, regla de marca).

Uso:  python3 kit/recetas/pregunta_con_bebe.py trabajo.json
Claves del trabajo (ver pregunta_con_bebe.json):
  clip, inicio, dur        la toma (dur vacío = hasta el final del clip)
  congelar                 segundos de último cuadro congelado al final (0 = nada). Sirve para
                           llegar a la duración pedida y dejar el número sobre un cuadro quieto.
  pregunta                 texto; "\n" = salto de línea; admite emojis (🥹 👇 💖).
                           Una línea que empieza con "*" sale resaltada: letra blanca en caja del
                           color de la pregunta (2 ene 2027). Sin "*", sale igual que antes.
  sub                      línea pequeña debajo (opcional)
  y                        alto (0–1) donde empieza la pregunta; 0,50 por defecto (el bloque
                           queda entre ~50 y 66 %, encima de la píldora del WhatsApp)
  color                    color de la pregunta (por defecto coral #F5374B); tam = tamaño (60)
  encuadre                 acercamiento fijo (1,0 = sin acercar; 1,15 por defecto) para que la
                           persona llene el cuadro como en el original. No es zoom animado.
  musica, vol_musica       música con licencia (kit/musica) y su volumen (0,10 por defecto)
  vol_ambiente             volumen del sonido real de la toma (1,0 por defecto; 0 = sin él)
  cierre                   opcional (26 dic, EXP-TR-9): tarjeta «Comenta QUIERO y te explico» justo encima del
                           WhatsApp los últimos 2 s. Con ella, `y` pasa a 0,44 para que la frase no la toque.
  voz                      opcional (26 dic, EXP-TR-9): mp3 de voz IA que dice la frase; con ella el sonido
                           de la toma baja a 0,15. Sin `voz` ni `cierre`, el video sale igual que antes.
  sfx                      true por defecto (29 dic): ding cuando entra el `cierre`; false = sin él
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

def probe(path, entries, stream=True):
    args = ["ffprobe", "-v", "error"] + (["-select_streams", "v:0"] if stream else [])
    return run(args + ["-show_entries", entries, "-of", "default=nw=1:nk=1", path]).strip().split("\n")[0].strip(",")

clip, ini = job["clip"], float(job.get("inicio", 0))
dur = job.get("dur") or (float(probe(clip, "format=duration", False)) - ini)
dur = float(dur)
cong = float(job.get("congelar", 0))
total = dur + cong

# 1. Toma única: HDR → SDR, 1080x1920, 30 fps, color de la plantilla v3 (sin zoom: la cámara en mano ya se mueve)
tr = probe(clip, "stream=color_transfer")
# Los clips HDR ya salen vivos de TONE: con el realce normal quedaban naranjas y quemados (Editor, 29 dic).
COLOR = "eq=contrast=1.05:saturation=1.18:brightness=0.02:gamma_r=1.03:gamma_b=0.97"
COLOR_HDR = "eq=contrast=1.02:saturation=0.90"
TONE = "zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,"
pre = TONE if tr == "smpte2084" else (TONE.replace("zscale=t=linear", "zscale=tin=arib-std-b67:t=linear", 1) if tr == "arib-std-b67" else "")
enc = float(job.get("encuadre", 1.15))
ew, eh = int(1080 * enc) // 2 * 2, int(1920 * enc) // 2 * 2
vf = (pre + f"scale={ew}:{eh}:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,setsar=1," + (COLOR_HDR if pre else COLOR))
if cong > 0:
    vf += f",tpad=stop_mode=clone:stop_duration={cong}"

# 2. Texto fijo (PIL: Poppins + emojis a color, borde blanco fino)
EMOJI_FONT = next((p for p in ["/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf",
                               "/usr/share/fonts/noto/NotoColorEmoji.ttf"] if os.path.exists(p)), None)
EMOJI_RE = re.compile("[\U0001F300-\U0001FAFF\u2600-\u27BF\u2764\uFE0F\u200D]+")

def hexrgb(h): h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def emoji_img(e, h):
    if not EMOJI_FONT: return None
    f = ImageFont.truetype(EMOJI_FONT, 109)
    im = Image.new("RGBA", (160, 160), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((10, 10), e, font=f, embedded_color=True)
    bb = im.getbbox()
    if not bb: return None
    im = im.crop(bb)
    return im.resize((int(im.width * h / im.height), h), Image.LANCZOS)

def line_img(text, fnt, fill, stroke, stroke_fill, shadow=False):
    """Una línea de texto con emojis, centrada en su propio lienzo."""
    parts, pos = [], 0
    for m in EMOJI_RE.finditer(text):
        if m.start() > pos: parts.append(("t", text[pos:m.start()]))
        parts.append(("e", m.group().replace("\uFE0F", "")))
        pos = m.end()
    if pos < len(text): parts.append(("t", text[pos:]))
    asc, desc = fnt.getmetrics()
    lh = asc + desc + stroke * 2
    eh = int(fnt.size * 1.05)
    pieces, wsum = [], 0
    d0 = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    for k, v in parts:
        if k == "t":
            w = int(d0.textlength(v, font=fnt)) + stroke * 2
            pieces.append((k, v, w)); wsum += w
        else:
            im = emoji_img(v, eh)
            if im is not None:
                pieces.append((k, im, im.width + 8)); wsum += im.width + 8
    can = Image.new("RGBA", (wsum + 20, lh + 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(can); x = 10
    for k, v, w in pieces:
        if k == "t":
            d.text((x + stroke, 10 + stroke), v, font=fnt, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill)
        else:
            can.alpha_composite(v, (x + 4, 10 + (lh - v.height) // 2 + 2))
        x += w
    if shadow:
        sh = Image.new("RGBA", can.size, (0, 0, 0, 0)); sh.putalpha(can.getchannel("A").point(lambda p: int(p * 0.95)))
        sh = sh.filter(ImageFilter.GaussianBlur(3)); out = Image.new("RGBA", can.size, (0, 0, 0, 0))
        out.alpha_composite(sh, (0, 0)); out = out.transform(out.size, Image.AFFINE, (1, 0, -2, 0, 1, -3))
        out.alpha_composite(can); can = out
    return can

lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
color = hexrgb(job.get("color", "#F5374B")) + (255,)
tam = int(job.get("tam", 60))
fq = ImageFont.truetype(KIT + "/fonts/Poppins-SemiBold.ttf", tam)
y = int(H * float(job.get("y", 0.44 if job.get("cierre") else 0.50)))
for ln in job["pregunta"].split("\n"):
    ln = ln.strip()
    if ln.startswith("*"):
        im = line_img(ln[1:].strip(), fq, (255, 255, 255, 255), 0, None)
        caja = Image.new("RGBA", (im.width + 36, int(tam * 1.24)), (0, 0, 0, 0))
        ImageDraw.Draw(caja).rounded_rectangle((0, 0, caja.width - 1, caja.height - 1), radius=18, fill=color)
        caja.alpha_composite(im.crop((0, max(0, (im.height - caja.height) // 2), im.width, max(0, (im.height - caja.height) // 2) + caja.height)), (18, 0))
        lay.alpha_composite(caja, ((W - caja.width) // 2, y + 8 + (im.height - caja.height) // 2)); y += int(tam * 1.24) + 16
        continue
    im = line_img(ln, fq, color, 5, (255, 255, 255, 255))
    lay.alpha_composite(im, ((W - im.width) // 2, y)); y += int(tam * 1.24)
y += int(tam * 0.55)
if job.get("sub"):
    fs = ImageFont.truetype(KIT + "/fonts/Poppins-Medium.ttf", int(job.get("tam_sub", 44)))
    im = line_img(job["sub"], fs, (255, 255, 255, 255), 0, None, shadow=True)
    lay.alpha_composite(im, ((W - im.width) // 2, y))
lay.save(f"{tmp}/texto.png")
cie = Image.new("RGBA", (W, H), (0, 0, 0, 0))
if job.get("cierre"):
    im = line_img(job["cierre"], ImageFont.truetype(KIT + "/fonts/Poppins-ExtraBold.ttf", 54), (255, 255, 255, 255), 0, None)
    pw, ph = im.width + 60, 112
    x, y = (W - pw) // 2, int(H * 0.66) + 175 - 20 - ph
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((x, y + 8, x + pw, y + 8 + ph), radius=ph // 2, fill=(0, 0, 0, 90))
    cie = sh.filter(ImageFilter.GaussianBlur(12))
    ImageDraw.Draw(cie).rounded_rectangle((x, y, x + pw, y + ph), radius=ph // 2, fill=(255, 92, 147, 255))
    cie.alpha_composite(im, (x + 30, y + (ph - im.height) // 2 + 2))
cie.save(f"{tmp}/cierre.png")

base = f"{tmp}/base.mp4"
run(["ffmpeg", "-v", "error", "-y", "-ss", str(ini), "-t", str(dur), "-i", clip, "-i", f"{tmp}/texto.png", "-i", f"{tmp}/cierre.png",
     "-filter_complex", f"[0:v]{vf}[v];[v][1:v]overlay=0:0:format=auto[t];[t][2:v]overlay=0:0:format=auto:enable='gte(t,{total - 2.7:.3f})',format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv[o]",
     "-map", "[o]", "-an", "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-pix_fmt", "yuv420p",
     "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv", base])

# 3. WhatsApp 318 141 9767 los últimos 2 s (misma píldora de Postcard)
fx = f"{tmp}/fx.mp4"
json.dump({"input": base, "output": fx, "big": [], "icons": [], "cards": [], "end": None, "total": total},
          open(f"{tmp}/pc.json", "w"))
run([sys.executable, KIT + "/postcard.py", f"{tmp}/pc.json"])

# 4. Audio: sonido real de la toma + música suave, -14 LUFS
inputs, fc, mix = ["-i", fx], "", []
va = float(job.get("vol_ambiente", 0.15 if job.get("voz") else 1.0))
has_audio = probe(clip, "stream=codec_type", False) and run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", clip]).strip()
n = 1
if va > 0 and has_audio:
    inputs += ["-ss", str(ini), "-t", str(dur), "-i", clip]
    fc += f"[{n}:a]aresample=44100,volume={va},apad[amb];"; mix.append("[amb]"); n += 1
if job.get("voz"):
    inputs += ["-i", job["voz"]]; fc += f"[{n}:a]aresample=44100,apad[voz];"; mix.append("[voz]"); n += 1
if job.get("musica"):
    inputs += ["-stream_loop", "-1", "-i", job["musica"]]
    vm = job.get("vol_musica", 0.10)
    fc += f"[{n}:a]aresample=44100,volume={vm},afade=t=in:d=0.4,afade=t=out:st={max(total - 1.2, 0)}:d=1.2[mus];"; mix.append("[mus]"); n += 1
if job.get("cierre") and job.get("sfx", True):
    ms = int((total - 2.6) * 1000)  # 0,1 s después de que entra la tarjeta «Comenta QUIERO»
    inputs += ["-i", KIT + "/sfx/ding-1.mp3"]
    fc += f"[{n}:a]aresample=44100,volume=0.35,adelay={ms}:all=1,apad[ding];"; mix.append("[ding]"); n += 1
if not mix:
    fc += "anullsrc=r=44100:cl=stereo[a]"
else:
    fc += f"{''.join(mix)}amix=inputs={len(mix)}:duration=longest:normalize=0,atrim=0:{total:.3f},loudnorm=I=-14:TP=-1.5:LRA=7[a]"
out = job["salida"]
run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", fc, "-map", "0:v", "-map", "[a]", "-t", f"{total:.2f}",
     "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
     "-movflags", "+faststart", out])
m = subprocess.run(["ffmpeg", "-hide_banner", "-i", out, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
i_ = re.findall(r"I:\s+(-?[\d.]+) LUFS", m)
if i_ and abs(-14.0 - float(i_[-1])) > 0.4:
    t2 = out + ".tmp.mp4"
    run(["ffmpeg", "-v", "error", "-y", "-i", out, "-c:v", "copy", "-af", f"volume={-14.0 - float(i_[-1]):.2f}dB,alimiter=limit=0.84:level=false",
         "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", t2])
    os.replace(t2, out)
print("Listo:", out, f"{total:.1f}s")
