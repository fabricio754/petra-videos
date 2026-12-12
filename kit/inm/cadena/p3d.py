"""Motor de paralaje 3D propio (sin IA de video): foto + mapa de profundidad -> movimiento de camara real.
La camara virtual es un recorte 9:16 que se mueve (cx, cy, S) mas una traslacion 3D (tx, ty, tz) que da el paralaje:
lo cercano se mueve mas que lo lejano."""
import os, subprocess, numpy as np, cv2

OW, OH, FPS = 1080, 1920, 30


def ease(x):
    x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)


def ease_io(x):
    x = np.clip(x, 0, 1); return np.where(x < .5, 4 * x ** 3, 1 - (-2 * x + 2) ** 3 / 2)


def lerp(a, b, t): return a + (b - a) * t


_DEP = None
def profundidad(img):
    """Depth Anything V2 Small (Hugging Face, CPU). Devuelve disparidad 0..1 (1 = cerca), promedio con el espejo."""
    global _DEP
    import torch
    from PIL import Image
    from transformers import pipeline
    torch.set_num_threads(os.cpu_count() or 4)
    if _DEP is None:
        _DEP = pipeline("depth-estimation", model="depth-anything/Depth-Anything-V2-Small-hf", device=-1)
    H, W = img.shape[:2]
    def una(im):
        r = _DEP(Image.fromarray(cv2.cvtColor(im, cv2.COLOR_BGR2RGB)))
        return np.array(r["predicted_depth"]).astype(np.float32).squeeze()
    x = (una(img) + una(img[:, ::-1].copy())[:, ::-1]) / 2
    x = cv2.resize(x, (W, H), interpolation=cv2.INTER_CUBIC)
    lo, hi = np.percentile(x, 0.5), np.percentile(x, 99.5)
    return np.clip((x - lo) / (hi - lo + 1e-6), 0, 1).astype(np.float32)


def z_de(disp, near_far=5.0, dil=9):
    d = cv2.dilate(disp.astype(np.float32), np.ones((dil, dil), np.uint8))   # bordes de lo cercano no se rompen
    d = cv2.GaussianBlur(d, (0, 0), 2.0)
    a = 1.0 / near_far
    return (1.0 / (a + (1 - a) * d)).astype(np.float32)


class Escena:
    def __init__(s, img, disp, near_far=5.0, dof=0.0):
        s.img = img; s.H, s.W = img.shape[:2]; s.f = float(s.W)
        dil = max(3, int(round(9 * s.W / 1672)) | 1)
        s.Z = z_de(disp, near_far, dil)
        s.src = img
        if dof > 0:   # desenfoque suave de lo lejano, tipo lente
            fz = np.percentile(disp, 70)
            w = np.clip((fz - disp) * 2.2, 0, 1)[..., None]
            bl = cv2.GaussianBlur(img, (0, 0), dof * s.W / 1672)
            s.src = (img * (1 - w) + bl * w).astype(np.uint8)

    def base_S(s):
        return max(OW / s.W, OH / s.H)

    def maps(s, cx, cy, S, tx=0, ty=0, tz=0, Zm=None, ow=OW, oh=OH):
        f = s.f; Zs = s.Z if Zm is None else Zm
        px, py = np.meshgrid(np.linspace(0, OW - 1, ow, dtype=np.float32), np.linspace(0, OH - 1, oh, dtype=np.float32))
        up = ((px - OW / 2) / S + cx - s.W / 2) / f; vp = ((py - OH / 2) / S + cy - s.H / 2) / f
        u, v = up.copy(), vp.copy()
        for _ in range(6):
            Z = cv2.remap(Zs, (u * f + s.W / 2).astype(np.float32), (v * f + s.H / 2).astype(np.float32),
                          cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            un = (up * (Z - tz) + tx) / Z; vn = (vp * (Z - tz) + ty) / Z
            u = 0.5 * u + 0.5 * un; v = 0.5 * v + 0.5 * vn
        return (u * f + s.W / 2).astype(np.float32), (v * f + s.H / 2).astype(np.float32)

    def ajuste(s, cam, n=25):
        """zoom extra constante para que ninguna toma muestre bordes"""
        k = 1.0
        for _ in range(40):
            ok = True
            for t in np.linspace(0, 1, n):
                c = dict(cam(t)); c["S"] *= k
                mx, my = s.maps(**c, ow=108, oh=192)
                if mx.min() < 0 or my.min() < 0 or mx.max() > s.W - 1 or my.max() > s.H - 1:
                    ok = False; break
            if ok: return k
            k *= 1.02
        return k

    def frame(s, **c):
        mx, my = s.maps(**c)
        return cv2.remap(s.src, mx, my, cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT)

    def frame_din(s, src, Zm, **c):
        mx, my = s.maps(Zm=Zm, **c)
        return cv2.remap(src, mx, my, cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT)

    def toma(s, seg, cam, ez=ease_io, extra=None, fps=FPS):
        n = int(seg * fps)
        k = s.ajuste(cam if extra is None else (lambda t: extra(t, cam(t))))
        out = []
        for i in range(n):
            c = dict(cam(float(ez(i / (n - 1)))))
            if extra is not None: c = extra(i / (n - 1), c)
            c["S"] *= k; out.append(s.frame(**c))
        return out


GRADE = "unsharp=5:5:0.55:5:5:0,eq=contrast=1.04:saturation=1.07:gamma=1.01,vignette=angle=PI/6"


def escribir(frames, out, fps=FPS, grade=True):
    vf = GRADE if grade else "null"
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{OW}x{OH}",
                          "-r", str(fps), "-i", "-", "-vf", vf, "-c:v", "libx264", "-crf", "16", "-preset", "slow",
                          "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    for f in frames: p.stdin.write(np.ascontiguousarray(f).tobytes())
    p.stdin.close(); p.wait()
