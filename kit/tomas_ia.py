#!/usr/bin/env python3
"""Tomas de Del Mar con IA (agente «Grabadora IA», Soy Petra). Método AvatarHype.

Pasos (uno por subcomando; el agente escribe los prompts con la biblioteca del curso):
  cuadro  --video V --t SEG --out ref.jpg            cuadro real de un clip/video (referencia de bebé y casa)
  imagen  --refs a.jpg b.jpg ... --prompt P --out escena.png      GPT Image 2 (ApiMart), 9:16, 2K
  clip    --imagen escena.png --prompt P --dur 4|6|8|10 --out clip.mp4 [--modelo omni|grok]

P puede ser texto o @archivo.txt. Cada paso imprime COSTO=<valor> para la Bitácora.
Necesita APIMART_API_KEY. Curso: habla -> omni (voz de Omni, acento colombiano); no habla -> grok («NO TALKING.»).
"""
import argparse, os, subprocess, sys, time
import requests

API = "https://api.apimart.ai/v1"
MODELOS = {"omni": "gemini-omni-1.1-flash-ext", "grok": os.environ.get("GROK_MODEL", "grok-imagine-1.5-video-ext")}


def _h():
    return {"Authorization": "Bearer " + os.environ["APIMART_API_KEY"]}


def _txt(p):
    return open(p[1:], encoding="utf-8").read() if p.startswith("@") else p


def _subir(path):
    with open(path, "rb") as f:
        r = requests.post(f"{API}/uploads/images?retention_days=3", headers=_h(), files={"file": f}, timeout=120)
    r.raise_for_status()
    return r.json()["url"]


def _esperar(tid, tipo):
    for _ in range(180):
        time.sleep(10)
        s = requests.get(f"{API}/tasks/{tid}?language=en", headers=_h(), timeout=60).json()
        d = s.get("data", {})
        if d.get("status") in ("completed", "failed", "cancelled"):
            break
    print("ESTADO=" + str(d.get("status")), "COSTO=" + str(d.get("cost")), flush=True)
    if d.get("status") != "completed":
        sys.exit("ERROR: " + str(s)[:600])
    u = d["result"][tipo][0]["url"]
    return u[0] if isinstance(u, list) else u


def _bajar(url, out):
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    open(out, "wb").write(requests.get(url, timeout=300).content)
    print("ARCHIVO=" + out)


def cuadro(a):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(a.t), "-i", a.video, "-frames:v", "1", "-q:v", "2", a.out], check=True)
    print("ARCHIVO=" + a.out, "COSTO=0")


def imagen(a):
    refs = [_subir(p) for p in a.refs]
    d = {"model": "gpt-image-2", "prompt": _txt(a.prompt), "size": "9:16", "resolution": "2k", "n": 1, "image_urls": refs}
    r = requests.post(f"{API}/images/generations", headers={**_h(), "Content-Type": "application/json"}, json=d, timeout=120)
    r.raise_for_status()
    _bajar(_esperar(r.json()["data"][0]["task_id"], "images"), a.out)


def clip(a):
    img = _subir(a.imagen)
    d = {"model": MODELOS[a.modelo], "prompt": _txt(a.prompt), "duration": a.dur, "resolution": "720p",
         "aspect_ratio": "9:16", "image_urls": [img]}
    if a.modelo == "omni":
        d["generation_type"] = "frame"
    r = requests.post(f"{API}/videos/generations", headers={**_h(), "Content-Type": "application/json"}, json=d, timeout=120)
    if r.status_code >= 400:
        sys.exit("ERROR: " + r.text[:600])
    _bajar(_esperar(r.json()["data"][0]["task_id"], "videos"), a.out)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest="cmd", required=True)
    c = s.add_parser("cuadro"); c.add_argument("--video", required=True); c.add_argument("--t", type=float, required=True); c.add_argument("--out", required=True)
    c = s.add_parser("imagen"); c.add_argument("--refs", nargs="+", required=True); c.add_argument("--prompt", required=True); c.add_argument("--out", required=True)
    c = s.add_parser("clip"); c.add_argument("--imagen", required=True); c.add_argument("--prompt", required=True)
    c.add_argument("--dur", type=int, default=6, choices=[4, 6, 8, 10]); c.add_argument("--modelo", default="omni", choices=list(MODELOS)); c.add_argument("--out", required=True)
    a = p.parse_args()
    {"cuadro": cuadro, "imagen": imagen, "clip": clip}[a.cmd](a)
