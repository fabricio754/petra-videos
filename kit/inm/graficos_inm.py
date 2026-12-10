"""Gráficos de la plantilla INM (Petra Plataforma Inmobiliaria).

Cada función devuelve una imagen RGBA de 1080x1920 que editar_inm.py pone encima del video.
Marca INM: fondo verde muy oscuro casi negro, letras blancas gruesas y redondeadas (Nunito),
verde menta para resaltar palabras y cajas, coral naranja para el botón de WhatsApp y las cifras,
esquinas redondeadas, logo PETRA con «Plataforma Inmobiliaria» debajo.
Nunca usa la paleta rosada de Soy Petra.
"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

AQUI = os.path.dirname(os.path.abspath(__file__))
W, H = 1080, 1920

# Paleta INM (sacada de inm/marca: logo-petra.png, ref-vender-inmueble.png, ref-incentivos-agentes.jpg)
VERDE_OSCURO = (11, 29, 24)      # #0B1D18 fondo casi negro
MENTA = (126, 226, 184)          # #7EE2B8 resaltar palabras y cajas
CORAL = (255, 117, 76)           # #FF754C botón WhatsApp y cifras
BLANCO = (255, 255, 255)
GRIS_CLARO = (205, 222, 215)

WHATSAPP_INM = "300 121 5868"    # único número INM (muralla: nunca el de Soy Petra)


def fuente(peso, tam):
    nombre = {"black": "Nunito-Black.ttf", "extrabold": "Nunito-ExtraBold.ttf", "bold": "Nunito-Bold.ttf"}[peso]
    return ImageFont.truetype(os.path.join(AQUI, "fonts", nombre), tam)


def lienzo():
    return Image.new("RGBA", (W, H), (0, 0, 0, 0))


def sombra(img, radio=18, opacidad=150, dy=10):
    """Sombra suave debajo de todo lo que no es transparente (para que se lea sobre cualquier toma)."""
    a = img.split()[3].point(lambda v: min(255, v) * opacidad // 255)
    s = Image.new("RGBA", img.size, (0, 0, 0, 0))
    s.putalpha(a)
    s = s.filter(ImageFilter.GaussianBlur(radio))
    base = lienzo()
    base.alpha_composite(s, (0, dy))
    base.alpha_composite(img)
    return base


def logo(ancho=430, y=92, con_subtitulo=True):
    """Logo PETRA arriba al centro con «PLATAFORMA INMOBILIARIA» debajo, en letras espaciadas."""
    img = lienzo()
    lg = Image.open(os.path.join(AQUI, "marca", "logo-petra.png")).convert("RGBA")
    alto = round(lg.height * ancho / lg.width)
    lg = lg.resize((ancho, alto), Image.LANCZOS)
    img.alpha_composite(lg, ((W - ancho) // 2, y))
    if con_subtitulo:
        d = ImageDraw.Draw(img)
        f = fuente("extrabold", round(ancho * 0.062))
        txt = "PLATAFORMA INMOBILIARIA"
        esp = round(ancho * 0.018)
        anchos = [d.textlength(c, font=f) for c in txt]
        total = sum(anchos) + esp * (len(txt) - 1)
        x = (W - total) / 2
        for c, a in zip(txt, anchos):
            d.text((x, y + alto + round(ancho * 0.045)), c, font=f, fill=BLANCO)
            x += a + esp
    return sombra(img, radio=14, opacidad=170, dy=4)


def _envolver(d, texto, f, ancho_max):
    palabras, lineas, cur = texto.split(), [], ""
    for p in palabras:
        prueba = (cur + " " + p).strip()
        if d.textlength(prueba, font=f) <= ancho_max or not cur:
            cur = prueba
        else:
            lineas.append(cur); cur = p
    if cur:
        lineas.append(cur)
    return lineas


def gancho(texto, resaltar=(), y_centro=0.47, tam=118):
    """Texto grande del gancho, centrado. Las palabras de `resaltar` van en caja menta con letra oscura
    (como «vender» en la referencia). Saltos de línea con \\n."""
    img = lienzo()
    d = ImageDraw.Draw(img)
    f = fuente("black", tam)
    res = {r.lower() for r in resaltar}
    lineas = [l.split() for l in texto.split("\n")]
    alto_l = round(tam * 1.22)
    y0 = round(H * y_centro - alto_l * len(lineas) / 2)
    capa_cajas = lienzo()
    dc = ImageDraw.Draw(capa_cajas)
    textos = []
    for i, pal in enumerate(lineas):
        espacio = d.textlength(" ", font=f)
        anchos = [d.textlength(p, font=f) for p in pal]
        total = sum(anchos) + espacio * (len(pal) - 1)
        x = (W - total) / 2
        y = y0 + i * alto_l
        for p, a in zip(pal, anchos):
            limpio = p.strip("¿?¡!.,").lower()
            if limpio in res or p.lower() in res:
                pad = round(tam * 0.16)
                dc.rounded_rectangle((x - pad, y + tam * 0.10, x + a + pad, y + tam * 1.18), radius=round(tam * 0.45), fill=MENTA + (255,))
                textos.append((x, y, p, VERDE_OSCURO))
            else:
                textos.append((x, y, p, BLANCO))
            x += a + espacio
    img.alpha_composite(sombra(capa_cajas, radio=16, opacidad=120, dy=8))
    d = ImageDraw.Draw(img)
    for x, y, p, color in textos:
        if color == BLANCO:
            d.text((x, y), p, font=f, fill=color, stroke_width=round(tam * 0.06), stroke_fill=VERDE_OSCURO)
        else:
            d.text((x, y), p, font=f, fill=color)
    return img


def ficha(rotulo, titulo, detalle="", cifra=False, y=330, icono=None):
    """Tarjeta tipo ficha arriba (receta «Tarjeta tipo ficha arriba que cambia por espacio»):
    caja verde muy oscuro con esquinas redondeadas y raya menta a la izquierda; 3 niveles:
    rótulo menta en mayúsculas / título grande blanco (coral si es cifra) / detalle chico."""
    img = lienzo()
    d = ImageDraw.Draw(img)
    f_r, f_t, f_d = fuente("black", 46), fuente("black", 104 if cifra else 92), fuente("bold", 50)
    margen, pad = 70, 46
    ancho_caja = W - 2 * margen
    ancho_txt = ancho_caja - 2 * pad - 14
    lin_t = _envolver(d, titulo, f_t, ancho_txt)
    lin_d = _envolver(d, detalle, f_d, ancho_txt) if detalle else []
    h_r, h_t, h_d = 58, round(f_t.size * 1.12), 62
    alto = pad + h_r + 6 + h_t * len(lin_t) + (10 + h_d * len(lin_d) if lin_d else 0) + pad - 6
    caja = lienzo()
    dc = ImageDraw.Draw(caja)
    dc.rounded_rectangle((margen, y, margen + ancho_caja, y + alto), radius=44, fill=VERDE_OSCURO + (236,))
    dc.rounded_rectangle((margen + 22, y + 30, margen + 34, y + alto - 30), radius=6, fill=MENTA + (255,))
    img.alpha_composite(sombra(caja, radio=22, opacidad=140, dy=12))
    d = ImageDraw.Draw(img)
    x = margen + pad + 14
    yy = y + pad - 8
    if icono:
        ic = Image.open(os.path.join(AQUI, "icons", icono + ".png")).convert("RGBA").resize((50, 50), Image.LANCZOS)
        img.alpha_composite(ic, (x, yy + 2))
        d.text((x + 60, yy), rotulo.upper(), font=f_r, fill=MENTA)
    else:
        d.text((x, yy), rotulo.upper(), font=f_r, fill=MENTA)
    yy += h_r + 6
    for l in lin_t:
        d.text((x, yy), l, font=f_t, fill=CORAL if cifra else BLANCO)
        yy += h_t
    if lin_d:
        yy += 10
        for l in lin_d:
            d.text((x, yy), l, font=f_d, fill=GRIS_CLARO)
            yy += h_d
    return img


def ficha_compacta(rotulo, titulo, detalle="", cifra=False, y=300, icono=None):
    """Variante «ficha_compacta» (Estilista INM, 10 dic 2026): la misma ficha pero chica.
    Letras más chicas, menos relleno y caja al ancho del texto (no de lado a lado), pegada a la
    izquierda. Tapa ~6–8 % de la pantalla en vez de ~16–20 %. Mismos colores y niveles."""
    img = lienzo()
    d = ImageDraw.Draw(img)
    f_r, f_t, f_d = fuente("black", 34), fuente("black", 72 if cifra else 64), fuente("bold", 38)
    margen, pad, raya = 56, 28, 12
    ancho_max = W - 2 * margen - 2 * pad - raya
    lin_t = _envolver(d, titulo, f_t, ancho_max)
    lin_d = _envolver(d, detalle, f_d, ancho_max) if detalle else []
    ic_w = 40 if icono else 0
    anchos = [d.textlength(rotulo.upper(), font=f_r) + (ic_w + 10 if icono else 0)]
    anchos += [d.textlength(l, font=f_t) for l in lin_t] + [d.textlength(l, font=f_d) for l in lin_d]
    ancho_caja = round(min(max(anchos), ancho_max) + 2 * pad + raya)
    h_r, h_t, h_d = 44, round(f_t.size * 1.12), 48
    alto = pad + h_r + h_t * len(lin_t) + (h_d * len(lin_d) if lin_d else 0) + pad - 8
    caja = lienzo()
    dc = ImageDraw.Draw(caja)
    dc.rounded_rectangle((margen, y, margen + ancho_caja, y + alto), radius=30, fill=VERDE_OSCURO + (230,))
    dc.rounded_rectangle((margen + 14, y + 20, margen + 22, y + alto - 20), radius=4, fill=MENTA + (255,))
    img.alpha_composite(sombra(caja, radio=16, opacidad=120, dy=8))
    d = ImageDraw.Draw(img)
    x = margen + pad + raya
    yy = y + pad - 8
    if icono:
        ic = Image.open(os.path.join(AQUI, "icons", icono + ".png")).convert("RGBA").resize((ic_w, ic_w), Image.LANCZOS)
        img.alpha_composite(ic, (x, yy + 1))
        d.text((x + ic_w + 10, yy), rotulo.upper(), font=f_r, fill=MENTA)
    else:
        d.text((x, yy), rotulo.upper(), font=f_r, fill=MENTA)
    yy += h_r
    for l in lin_t:
        d.text((x, yy), l, font=f_t, fill=CORAL if cifra else BLANCO)
        yy += h_t
    for l in lin_d:
        d.text((x, yy), l, font=f_d, fill=GRIS_CLARO)
        yy += h_d
    return img


def boton_whatsapp(texto, y, ancho=860, alto=170):
    """Botón coral redondeado con el ícono de WhatsApp (como «¿Te cuento más?» de la referencia)."""
    img = lienzo()
    d = ImageDraw.Draw(img)
    x0 = (W - ancho) // 2
    d.rounded_rectangle((x0, y, x0 + ancho, y + alto), radius=alto // 2, fill=CORAL + (255,), outline=(255, 190, 165, 255), width=5)
    ic = Image.open(os.path.join(AQUI, "icons", "whatsapp.png")).convert("RGBA").resize((round(alto * 0.62),) * 2, Image.LANCZOS)
    f = fuente("black", round(alto * 0.43))
    tw = d.textlength(texto, font=f)
    total = ic.width + 26 + tw
    xi = x0 + (ancho - total) / 2
    img.alpha_composite(ic, (round(xi), y + (alto - ic.height) // 2))
    d.text((xi + ic.width + 26, y + alto / 2), texto, font=f, fill=BLANCO, anchor="lm")
    return sombra(img, radio=24, opacidad=160, dy=14)


def cierre(titulo="¿Te interesa?", sub="Escríbenos y agenda tu visita", numero=WHATSAPP_INM, resaltar=None):
    """Tarjeta final: fondo verde muy oscuro (deja ver un poco la toma), logo, pregunta, línea menta
    y botón coral con el WhatsApp INM. Va siempre en los últimos segundos."""
    img = Image.new("RGBA", (W, H), VERDE_OSCURO + (226,))
    img.alpha_composite(logo(ancho=560, y=470))
    d = ImageDraw.Draw(img)
    f_t = fuente("black", 120)
    d.text((W / 2, 900), titulo, font=f_t, fill=BLANCO, anchor="mm")
    d.rounded_rectangle((W / 2 - 150, 990, W / 2 + 150, 1004), radius=7, fill=MENTA)
    f_s = fuente("bold", 62)
    for i, l in enumerate(_envolver(d, sub, f_s, 860)):
        d.text((W / 2, 1080 + i * 78), l, font=f_s, fill=GRIS_CLARO, anchor="mm")
    img.alpha_composite(boton_whatsapp(numero, 1230))
    return img


def _texto_viral(d, xy, txt, f, anchor="mm"):
    """Letra blanca sin caja con borde oscuro fino, como la escriben los virales (TikTok/CapCut)."""
    d.text(xy, txt, font=f, fill=BLANCO, anchor=anchor, stroke_width=max(3, round(f.size * 0.07)), stroke_fill=(0, 0, 0))


def texto_corto(texto, y=300, tam=70):
    """Variante «viral_tipico» (Estilista INM, 10 dic 2026): UN texto corto fijo arriba, blanco, sin caja,
    centrado, máx. 2 líneas (\\n). Así lo ponen 6 de 15 virales Top (texto fijo todo el video, ~7–14 %).
    Datos SIEMPRE de Petra Agentes."""
    img = lienzo()
    d = ImageDraw.Draw(img)
    f = fuente("black", tam)
    alto = round(tam * 1.2)
    for i, l in enumerate(texto.split("\n")):
        _texto_viral(d, (W / 2, y + i * alto + alto / 2), l, f)
    return sombra(img, radio=10, opacidad=150, dy=4)


def gancho_viral(texto, y_centro=0.47, tam=96):
    """Variante «viral_tipico»: el gancho sin caja menta, blanco con borde oscuro, al centro (como los
    virales que abren con una frase grande: maria.feria_, holy_homebrokers, abogadoinmobiliario)."""
    img = lienzo()
    d = ImageDraw.Draw(img)
    f = fuente("black", tam)
    lineas = texto.split("\n")
    alto = round(tam * 1.2)
    y0 = H * y_centro - alto * len(lineas) / 2
    for i, l in enumerate(lineas):
        _texto_viral(d, (W / 2, y0 + i * alto + alto / 2), l, f)
    return sombra(img, radio=12, opacidad=150, dy=5)


def ficha_sin_caja(rotulo, titulo, detalle="", cifra=False, y=170, icono=None):
    """Variante «limpia_sin_caja» (Estilista INM, 10 dic 2026, pedido de Fabricio 10:53 a. m.):
    los mismos textos que cambian por toma de «limpia», pero SIN tarjeta ni caja oscura: letra blanca
    con borde negro y sombra, centrada arriba, como la escriben los virales (13 de 15 sin caja).
    Rótulo chico / título grande / detalle chico; todos blancos. Si el título no cabe en una línea,
    se parte primero en « · » (p. ej. «Arriendo $1.300.000 · Ciudad Bolívar»)."""
    img = lienzo()
    d = ImageDraw.Draw(img)
    f_r, f_t, f_d = fuente("black", 40), fuente("black", 74 if cifra else 70), fuente("extrabold", 46)
    ancho_max = W - 2 * 70
    lin_t = []
    for parte in (titulo.split(" · ") if d.textlength(titulo, font=f_t) > ancho_max else [titulo]):
        lin_t += _envolver(d, parte, f_t, ancho_max)
    lin_d = _envolver(d, detalle, f_d, ancho_max) if detalle else []
    yy = y
    if rotulo:
        _texto_viral(d, (W / 2, yy), rotulo.upper(), f_r, anchor="mt")
        yy += 54
    for l in lin_t:
        _texto_viral(d, (W / 2, yy), l, f_t, anchor="mt")
        yy += round(f_t.size * 1.14)
    if lin_d:
        yy += 6
        for l in lin_d:
            _texto_viral(d, (W / 2, yy), l, f_d, anchor="mt")
            yy += 58
    return sombra(img, radio=10, opacidad=160, dy=4)
