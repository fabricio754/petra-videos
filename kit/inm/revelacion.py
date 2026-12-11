#!/usr/bin/env python3
"""Plantilla «Revelación» INM: barrido diagonal de luz de la foto real (antes)
a la foto amoblada con IA (después), con acercamiento lento.

Uso:
  python3 kit/inm/revelacion.py --antes real.jpg --despues amoblada.jpg \
      --salida revelacion.mp4 [--segundos 5] [--sin-alinear]

- Alinea «después» sobre «antes» (homografía ECC) para que el cuarto no salte.
- 1,0 s quieto en la foto real, barrido de 1,0 a 3,6 s, resto en la amoblada.
- Sale en el tamaño de «antes», 30 fps, sin audio (la etiqueta
  «Amoblado con IA, de referencia» la pone el Editor encima, siempre).
"""
import argparse, os, shutil, subprocess, tempfile
import cv2
import numpy as np


def alinear(A, B):
    H, W = A.shape[:2]
    B = cv2.resize(B, (W, H), interpolation=cv2.INTER_AREA)
    ga = cv2.equalizeHist(cv2.cvtColor(A, cv2.COLOR_BGR2GRAY)).astype(np.float32) / 255
    gb = cv2.equalizeHist(cv2.cvtColor(B, cv2.COLOR_BGR2GRAY)).astype(np.float32) / 255
    M = np.eye(3, dtype=np.float32)
    try:
        cc, M = cv2.findTransformECC(ga, gb, M, cv2.MOTION_HOMOGRAPHY,
                                     (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-6), None, 5)
        print(f"[revelacion] alineado (ecc {cc:.3f})")
    except cv2.error as e:
        print(f"[revelacion] no se pudo alinear, sigo sin alinear: {e}")
        return B
    return cv2.warpPerspective(B, M, (W, H), flags=cv2.INTER_LINEAR + cv2.WARP_INVERSE_MAP,
                               borderMode=cv2.BORDER_REPLICATE)


def ease(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--antes", required=True)
    ap.add_argument("--despues", required=True)
    ap.add_argument("--salida", required=True)
    ap.add_argument("--segundos", type=float, default=5.0)
    ap.add_argument("--sin-alinear", action="store_true")
    a = ap.parse_args()

    A8 = cv2.imread(a.antes)
    B8 = cv2.imread(a.despues)
    if A8 is None or B8 is None:
        raise SystemExit("[revelacion] no pude leer una de las fotos")
    H, W = A8.shape[:2]
    W -= W % 2; H -= H % 2
    A8 = A8[:H, :W]
    B8 = cv2.resize(B8, (W, H), interpolation=cv2.INTER_AREA) if a.sin_alinear else alinear(A8, B8)
    A = A8.astype(np.float32); B = B8.astype(np.float32)

    FPS = 30; N = int(FPS * a.segundos)
    t0, t1 = 1.0, min(3.6, a.segundos - 0.8)
    xx, yy = np.meshgrid(np.arange(W), np.arange(H))
    diag = (xx + 0.35 * (H - yy)).astype(np.float32)
    dmin, dmax = float(diag.min()), float(diag.max())
    pluma = 140 * W / 1376; borde = 45 * W / 1376
    tmp = tempfile.mkdtemp(prefix="revelacion_")
    try:
        for f in range(N):
            t = f / FPS
            p = ease((t - t0) / (t1 - t0))
            pos = dmin - 200 + (dmax - dmin + 400) * p
            al = np.clip((pos - diag) / pluma + 0.5, 0, 1)[..., None]
            img = A * (1 - al) + B * al
            if 0 < p < 1:
                img = img + np.exp(-((diag - pos) / borde) ** 2)[..., None] * np.array([60, 90, 110], np.float32)
            zf = 1.0 + 0.07 * ease(t / a.segundos)
            M = cv2.getRotationMatrix2D((W / 2, H * 0.45), 0, zf)
            out = cv2.warpAffine(np.clip(img, 0, 255).astype(np.uint8), M, (W, H),
                                 flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
            cv2.imwrite(os.path.join(tmp, f"{f:04d}.jpg"), out, [cv2.IMWRITE_JPEG_QUALITY, 93])
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i",
                        os.path.join(tmp, "%04d.jpg"), "-c:v", "libx264", "-crf", "16",
                        "-pix_fmt", "yuv420p", a.salida], check=True)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print(f"[revelacion] listo: {a.salida}")


if __name__ == "__main__":
    main()
