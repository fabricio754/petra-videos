"""Animaciones 3D propias en 9:16 (sin IA de video, sin creditos).

  Una toma:      python3 animar.py toma --foto f.jpg --mov push-in --salida s.mp4 [--foco-x 0.5] [--zoom 1.0] [--seg 5]
  Walkthrough:   python3 animar.py walkthrough --fotos a.jpg b.jpg c.jpg --movs push-in crane-up push-in --salida s.mp4
  Foto a foto:   python3 animar.py foto-a-foto --fotos a.jpg b.jpg --salida s.mp4   (solo fotos de angulo parecido)

Movimientos: push-in, pull-back, pan, crane-up, boom-down, handheld, fly-through.
Orbit y tilt-up NO estan aqui: se hacen con Wan en fal, solo para inmuebles destacados y con OK de Fabricio. Pixly ya no se usa.
"""
import os, sys, argparse, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from p3d import Escena, profundidad, escribir, ease, ease_io, lerp, OW, OH, FPS

MOVS = ["push-in", "pull-back", "pan", "crane-up", "boom-down", "handheld", "fly-through"]


def ruido(t, seed, amp):   # temblor de camara en mano (suave, sin saltos)
    r = np.random.RandomState(seed); fr = r.uniform(0.3, 1.1, 4); ph = r.uniform(0, 6.3, 4)
    return amp * sum(np.sin(2 * np.pi * f * t * 5 + p) / (i + 1) for i, (f, p) in enumerate(zip(fr, ph)))


def camara(e, mov, fx=0.5, fy=0.5, zoom=1.0):
    """Devuelve cam(t) para t en 0..1. Posiciones en fraccion de la foto, asi sirve para cualquier tamano."""
    W, H = e.W, e.H; S = e.base_S() * zoom
    if mov == "push-in":
        return lambda t: dict(cx=W * lerp(fx - 0.02, fx + 0.01, t), cy=H * lerp(fy + 0.01, fy, t), S=S,
                              tx=lerp(-0.015, 0.01, t), tz=lerp(0, 0.22, t))
    if mov == "pull-back":
        return lambda t: dict(cx=W * fx, cy=H * lerp(fy - 0.03, fy, t), S=S, tz=lerp(0.30, 0.0, t))
    if mov == "pan":
        d = 0.10
        return lambda t: dict(cx=W * lerp(fx - d, fx + d, t), cy=H * fy, S=S * 1.05, tx=lerp(-0.04, 0.04, t), tz=lerp(0, 0.05, t))
    if mov == "crane-up":
        return lambda t: dict(cx=W * lerp(fx - 0.01, fx + 0.01, t), cy=H * lerp(fy + 0.07, fy - 0.07, t), S=S * 1.15,
                              ty=lerp(0.01, -0.012, t), tz=lerp(0, 0.04, t))
    if mov == "boom-down":
        return lambda t: dict(cx=W * lerp(fx + 0.01, fx - 0.01, t), cy=H * lerp(fy - 0.07, fy + 0.07, t), S=S * 1.15,
                              ty=lerp(-0.012, 0.01, t), tz=lerp(0.03, 0, t))
    if mov == "handheld":
        return lambda t: dict(cx=W * fx, cy=H * fy, S=S * 1.03, tz=lerp(0, 0.07, t))
    if mov == "acercar":   # foto a foto: avance + zoom para empatar con la foto siguiente (mas cercana)
        return lambda t: dict(cx=W * lerp(fx - 0.02, fx + 0.05, t), cy=H * lerp(fy + 0.01, fy + 0.03, t), S=S * lerp(1.0, 1.6, t),
                              tz=lerp(0, 0.2, t))
    if mov == "fly-through":
        return lambda t: dict(cx=W * lerp(fx - 0.01, fx + 0.02, t), cy=H * lerp(fy + 0.02, fy, t), S=S, tz=lerp(0, 0.45, t))
    raise SystemExit(f"movimiento desconocido: {mov}. Usa uno de {MOVS}")


def hh_extra(t, c):
    c = dict(c); px = 2.15 / c["S"]   # temblor de ~11 px en pantalla, sea cual sea el tamano de la foto
    c["cx"] += ruido(t, 1, 5 * px); c["cy"] += ruido(t, 2, 4 * px); c["tx"] = ruido(t, 3, 0.004); return c


def escena(path, interior=True):
    img = cv2.imread(path)
    if img is None: raise SystemExit(f"no pude leer {path}")
    # profundidad sobre una copia de <=1672 px (rapido); se agranda al tamano real
    s = min(1.0, 1672 / img.shape[1])
    small = cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_AREA) if s < 1 else img
    disp = cv2.resize(profundidad(small), (img.shape[1], img.shape[0]), interpolation=cv2.INTER_CUBIC)
    return Escena(img, disp, dof=1.2 if interior else 0.0)


def una_toma(e, mov, seg, fx, fy, zoom):
    cam = camara(e, mov, fx, fy, zoom)
    if mov == "handheld": return e.toma(seg, cam, ez=lambda x: x, extra=hh_extra)
    return e.toma(seg, cam, ez=ease if mov == "fly-through" else ease_io)


def clip_encadenado(e, seg, cam, tr, cola=True, cabeza=True):
    """toma con cabeza (ya viene en movimiento) y cola (sigue avanzando para entrar a la siguiente)"""
    n = int(seg * FPS); k = int(tr * FPS)
    a0 = -(k / n) if cabeza else 0.0; a1 = 1 + (k / n) if cola else 1.0
    ts = np.linspace(a0, a1, n + (k if cabeza else 0) + (k if cola else 0))
    def camx(t):
        if t < 0:
            c0, c1 = cam(0.0), cam(0.02); return {q: c0[q] + (c0[q] - c1[q]) * (-t / 0.02) * 0.5 for q in c0}
        if t > 1:
            c0, c1 = cam(1.0), cam(0.98)
            return {q: c0[q] + (c0[q] - c1[q]) * ((t - 1) / 0.02) * (1.6 if q == "tz" else 0.5) for q in c0}
        return cam(t)
    kz = e.ajuste(lambda t: camx(lerp(a0, a1, t)), n=30)
    out = []
    for t in ts:
        c = camx(float(t)); c["S"] *= kz; out.append(e.frame(**c))
    return out


def unir(clips, tr):
    k = int(tr * FPS); out = list(clips[0])
    for c in clips[1:]:
        A = out[-k:]; del out[-k:]
        for j in range(k):
            a = float(ease((j + 1) / (k + 1))); z = 1 + 0.12 * a
            Az = cv2.warpAffine(A[j], cv2.getRotationMatrix2D((OW / 2, OH / 2), 0, z), (OW, OH), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
            Bz = cv2.warpAffine(c[j], cv2.getRotationMatrix2D((OW / 2, OH / 2), 0, 1 / (1 + 0.06 * (1 - a))), (OW, OH), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
            out.append(cv2.addWeighted(Az, 1 - a, Bz, a, 0))
        out += c[k:]
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="modo", required=True)
    a = sp.add_parser("toma"); a.add_argument("--foto", required=True); a.add_argument("--mov", required=True, choices=MOVS)
    a.add_argument("--seg", type=float, default=None); a.add_argument("--foco-x", type=float, default=0.5)
    a.add_argument("--foco-y", type=float, default=0.5); a.add_argument("--zoom", type=float, default=1.0)
    a.add_argument("--exterior", action="store_true", help="sin desenfoque de fondo"); a.add_argument("--salida", required=True)
    b = sp.add_parser("walkthrough"); b.add_argument("--fotos", nargs="+", required=True); b.add_argument("--movs", nargs="+")
    b.add_argument("--focos-x", nargs="+", type=float); b.add_argument("--seg", type=float, default=3.3); b.add_argument("--salida", required=True)
    c = sp.add_parser("foto-a-foto"); c.add_argument("--fotos", nargs="+", required=True)
    c.add_argument("--focos-x", nargs="+", type=float); c.add_argument("--seg", type=float, default=3.3); c.add_argument("--salida", required=True)
    g = ap.parse_args()

    if g.modo == "toma":
        e = escena(g.foto, interior=not g.exterior)
        seg = g.seg or (3.0 if g.mov == "fly-through" else 5.0)
        escribir(una_toma(e, g.mov, seg, g.foco_x, g.foco_y, g.zoom), g.salida)
    else:
        n = len(g.fotos)
        movs = getattr(g, "movs", None) or (["push-in"] * n)
        fxs = g.focos_x or [0.5] * n
        tr = 0.5 if g.modo == "walkthrough" else 0.8
        if g.modo == "foto-a-foto": movs = ["acercar"] * (n - 1) + ["push-in"]   # un solo avance continuo
        clips = []
        for i, (f, mv, fx) in enumerate(zip(g.fotos, movs, fxs)):
            e = escena(f)
            cam = camara(e, mv, fx, 0.5, 1.0)
            clips.append(clip_encadenado(e, g.seg, cam, tr, cola=i < n - 1, cabeza=i > 0))
        escribir(unir(clips, tr), g.salida)
    print("listo:", g.salida)


if __name__ == "__main__":
    main()
