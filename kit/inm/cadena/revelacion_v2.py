"""Revelacion v2 (9:16, camara 3D) - INM.
uso: python3 revelacion_v2.py vacia.jpg amoblada.png salida.mp4 [--seg 6] [--debug carpeta]
Con 2 fotos del mismo encuadre (vacia real + amoblada con IA): la camara recorre el cuarto de izquierda a derecha
con paralaje 3D y cada mueble entra completo (con patas, reflejos y sombras) cuando entra a cuadro.
- Etiqueta obligatoria «Amoblado con IA, de referencia» en todo el video.
- Cielo y vista por el ventanal: siempre los reales de la foto vacia (nunca el de la IA).
Herramientas gratis en CPU: SAM (facebook/sam-vit-base) y Depth Anything V2 Small. Tarda ~4 min.
"""
import sys, os, argparse, subprocess, tempfile, shutil
import numpy as np, cv2
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("vacia"); ap.add_argument("amoblada"); ap.add_argument("salida")
ap.add_argument("--seg", type=float, default=5.0)
ap.add_argument("--fps", type=int, default=30)
ap.add_argument("--debug", default=None)
ap.add_argument("--max_obj", type=int, default=12)
args = ap.parse_args()

def ease(x):
    x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def ease_out(x):
    x = np.clip(x, 0, 1); return 1 - (1 - x) ** 3

# ---------- 1. cargar y alinear ----------
A = cv2.imread(args.vacia); H, W = A.shape[:2]
B0 = cv2.imread(args.amoblada); B0 = cv2.resize(B0, (W, H), interpolation=cv2.INTER_AREA)
ga = cv2.equalizeHist(cv2.cvtColor(A, cv2.COLOR_BGR2GRAY)).astype(np.float32) / 255
gb = cv2.equalizeHist(cv2.cvtColor(B0, cv2.COLOR_BGR2GRAY)).astype(np.float32) / 255
M = np.eye(3, dtype=np.float32)
try:
    _, M = cv2.findTransformECC(ga, gb, M, cv2.MOTION_HOMOGRAPHY,
        (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-6), None, 5)
except cv2.error:
    print("aviso: no se pudo alinear, se usa tal cual")
B = cv2.warpPerspective(B0, M, (W, H), flags=cv2.INTER_LINEAR + cv2.WARP_INVERSE_MAP,
                        borderMode=cv2.BORDER_REPLICATE)

# ---------- 2. donde cambio la foto (muebles nuevos) ----------
la = cv2.cvtColor(A, cv2.COLOR_BGR2LAB).astype(np.float32)
lb = cv2.cvtColor(B, cv2.COLOR_BGR2LAB).astype(np.float32)
lowA = cv2.GaussianBlur(la, (0, 0), 60); lowB = cv2.GaussianBlur(lb, (0, 0), 60)
d = np.sqrt((((la - (lb - lowB + lowA)) ** 2) * np.array([0.6, 1.4, 1.4])).sum(-1))
d = cv2.GaussianBlur(d, (0, 0), 2)
thr = max(np.percentile(d, 60), 12.0)
changed = d > thr

# ---------- 3. SAM: recortar cada mueble ----------
from transformers import pipeline
import torch
torch.set_num_threads(os.cpu_count())
print("SAM...")
sam = pipeline("mask-generation", model="facebook/sam-vit-base", device=-1)
cache = os.path.splitext(args.salida)[0] + "_sam.npz"
if os.path.exists(cache):
    masks = list(np.load(cache)["m"])
else:
    res = sam(Image.fromarray(cv2.cvtColor(B, cv2.COLOR_BGR2RGB)), points_per_batch=64,
              pred_iou_thresh=0.86, stability_score_thresh=0.9)
    masks = [np.array(m).astype(bool) for m in res["masks"]]
    np.savez_compressed(cache, m=np.array(masks))
print("mascaras SAM:", len(masks))

# rasgos para decidir si cada recorte es un mueble nuevo o parte del cuarto real
def grad(I):
    g = cv2.GaussianBlur(cv2.cvtColor(I, cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1.2)
    return np.hypot(cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1))
def tex(I):
    g = cv2.cvtColor(I, cv2.COLOR_BGR2GRAY).astype(np.float32)
    mu = cv2.blur(g, (9, 9)); return np.sqrt(np.maximum(cv2.blur(g * g, (9, 9)) - mu * mu, 0))
eA = cv2.dilate((grad(A) > 40).astype(np.uint8), np.ones((7, 7), np.uint8)).astype(bool)
eB = grad(B) > 40
tA, tB = tex(A), tex(B)
isnew = []
for m in masks:
    area = m.sum() / (H * W)
    if area < 0.0015 or area > 0.2: isnew.append(False); continue
    c = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)).astype(bool)
    ne = (c & eB & ~eA).sum() / max((c & eB).sum(), 1)
    dm = float(np.median(d[m])); dt = float(tB[m].mean() - tA[m].mean())
    ev = dt >= 3.2 or (dm >= 19 and dt >= 0)
    isnew.append(dm >= 30 or (ev and ne >= 0.4 and (area < 0.045 or dt >= 6 or dm >= 25)))
newm = [m for m, k in zip(masks, isnew) if k]
newm.sort(key=lambda m: -m.sum())
allnew = np.zeros((H, W), bool)
for m in newm: allnew |= m
# muebles = recortes "de arriba" (no contenidos en otro mas grande)
objs = []
for m in newm:
    a_ = m.sum()
    host = None
    for o in objs:
        if (o["m"] & m).sum() > 0.6 * a_: host = o; break
    if host is not None:
        host["m"] |= m
    else:
        objs.append(dict(m=m.copy()))
# piezas chicas se pegan al mueble vecino
big = [o for o in objs if o["m"].sum() >= 0.004 * H * W]
small = [o for o in objs if o["m"].sum() < 0.004 * H * W]
for o in small:
    best, bd = None, 1e9
    for g in big:
        dt_ = cv2.distanceTransform((~g["m"]).astype(np.uint8), cv2.DIST_L2, 3)
        v = dt_[o["m"]].min()
        if v < bd: bd, best = v, g
    if best is not None and bd < 25: best["m"] |= o["m"]
    elif o["m"].sum() >= 0.0015 * H * W: big.append(o)
objs = big
for o in objs: o["area"] = o["m"].sum()
objs.sort(key=lambda o: -o["area"])
objs = objs[:args.max_obj]
cover = np.zeros((H, W), bool)
for o in objs: cover |= o["m"]
# patas, bordes y sombras que SAM no tomo: se pegan al mueble mas cercano
strong = (allnew | (d > max(np.percentile(d, 80), 28))) & ~cover
strong = cv2.morphologyEx(strong.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)).astype(bool)
if objs:
    dist = np.full((H, W), np.inf, np.float32); lab = np.full((H, W), -1, np.int32)
    for i, o in enumerate(objs):
        dt_ = cv2.distanceTransform((~o["m"]).astype(np.uint8), cv2.DIST_L2, 5)
        bt = dt_ < dist; dist[bt] = dt_[bt]; lab[bt] = i
    # crecer por conectividad: componente de "strong" que toca (<=6 px) un mueble va con el
    n_, cc = cv2.connectedComponents(strong.astype(np.uint8))
    for k in range(1, n_):
        r_ = cc == k
        if r_.sum() < 60: strong[r_] = False; continue
        if dist[r_].min() <= 6:
            i = np.bincount(lab[r_ & (dist <= 6)]).argmax()
            near = r_ & (dist < 12)
            objs[i]["m"] |= near
    cover = np.zeros((H, W), bool)
    for o in objs: cover |= o["m"]
# lo nuevo que no quedo en ningun mueble (reflejos, luces) entra con la luz final
resto = (allnew | strong) & ~cover
n_, cc, st_, _ = cv2.connectedComponentsWithStats(resto.astype(np.uint8))
resto = np.isin(cc, [k for k in range(1, n_) if st_[k, 4] >= 800])
resto = cv2.GaussianBlur(cv2.dilate(resto.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 3)
print("muebles:", len(objs))

# ---------- 4. profundidad (Depth Anything V2 Small) ----------
print("profundidad...")
dep = pipeline("depth-estimation", model="depth-anything/Depth-Anything-V2-Small-hf", device=-1)
def disp(img):
    r = dep(Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB)))
    x = np.array(r["predicted_depth"]).astype(np.float32).squeeze()
    x = cv2.resize(x, (W, H), interpolation=cv2.INTER_CUBIC)
    return (x - x.min()) / (x.max() - x.min() + 1e-6)   # 1 = cerca
dA = disp(A); dB = disp(B)
for o in objs:
    o["z"] = float(np.median(dB[o["m"]]))
    ys, xs = np.nonzero(o["m"])
    o["cy"], o["cx"] = ys.mean(), xs.mean(); o["ybot"] = np.percentile(ys, 98)
# orden: de lo mas lejano a lo mas cercano (asi se tapan bien)
objs.sort(key=lambda o: o["z"])

# mascaras suaves
for o in objs:
    m = o["m"].astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    m = cv2.dilate(m, np.ones((3, 3), np.uint8))
    o["soft"] = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.6)

# luz final: la iluminacion calida de la amoblada sobre el cuarto real (sin cambiar su forma)
Alit_lab = la + (lowB - lowA) * np.array([0.8, 0.9, 0.9])
Alit = cv2.cvtColor(np.clip(Alit_lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR).astype(np.float32)
Af = A.astype(np.float32); Bf = B.astype(np.float32)

if args.debug:
    os.makedirs(args.debug, exist_ok=True)
    vis = Af.copy()
    rng = np.random.RandomState(3)
    for i, o in enumerate(objs):
        col = rng.randint(60, 255, 3).astype(np.float32)
        vis[o["m"]] = vis[o["m"]] * 0.35 + col * 0.65
    vis = vis.astype(np.uint8)
    for i, o in enumerate(objs):
        cv2.putText(vis, str(i + 1), (int(o["cx"]), int(o["cy"])), cv2.FONT_HERSHEY_SIMPLEX, 1.2, (0, 0, 0), 4)
        cv2.putText(vis, str(i + 1), (int(o["cx"]), int(o["cy"])), cv2.FONT_HERSHEY_SIMPLEX, 1.2, (255, 255, 255), 2)
    cv2.imwrite(os.path.join(args.debug, "muebles.jpg"), vis.astype(np.uint8))
    cv2.imwrite(os.path.join(args.debug, "profundidad.jpg"), (np.hstack([dA, dB]) * 255).astype(np.uint8))

# ---------- 5. animacion 9:16 con camara 3D (p3d) ----------
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import p3d
FPS = args.fps; T = args.seg; N = int(FPS * T)
n = max(len(objs), 1)
# la camara recorre el cuarto de izquierda a derecha; cada mueble aparece cuando entra a cuadro
xs_cam = (0.30*W, 0.66*W)
def cam(t):
    return dict(cx=p3d.lerp(xs_cam[0],xs_cam[1],t), cy=p3d.lerp(0.53*H,0.50*H,t), S=OHs/H*1.04,
                tx=p3d.lerp(-0.03,0.03,t), tz=p3d.lerp(0.0,0.10,t))
OHs=1920.0
dur = 0.55
for o in objs:
    u = np.clip((o["cx"]-xs_cam[0])/(xs_cam[1]-xs_cam[0]),0,1)
    o["start"] = 0.7 + u*(T-2.6) + 0.15*(1-o["z"])
# agrupar muebles que se tapan en horizontal (silla+base+reflejo+escritorio) para que entren juntos
for o in objs:
    xs_=np.nonzero(o["m"])[1]; o["x0"],o["x1"]=np.percentile(xs_,3),np.percentile(xs_,97)
par=list(range(len(objs)))
def raiz(a):
    while par[a]!=a: a=par[a]
    return a
for a in range(len(objs)):
    for b in range(a+1,len(objs)):
        A_,B_=objs[a],objs[b]
        ov=min(A_["x1"],B_["x1"])-max(A_["x0"],B_["x0"])
        if ov>0.35*min(A_["x1"]-A_["x0"],B_["x1"]-B_["x0"]): par[raiz(a)]=raiz(b)
grupos={}
for k_,o in enumerate(objs): grupos.setdefault(raiz(k_),[]).append(o)
for g_ in grupos.values():
    cxg=sum(o["cx"]*o["area"] for o in g_)/sum(o["area"] for o in g_)
    u=np.clip((cxg-xs_cam[0])/(xs_cam[1]-xs_cam[0]),0,1)
    st=0.7+u*(T-2.6)
    for r_,o in enumerate(sorted(g_,key=lambda o:o["z"])): o["start"]=st+0.07*r_
print("grupos:",len(grupos))
# lo nuevo suelto (reflejos, patas, sombras) entra con el mueble mas cercano, no con la luz
nr_, ccr = cv2.connectedComponents((resto>0.3).astype(np.uint8))
startmap = np.full((H,W), 0.7+(T-2.6), np.float32)
dmin = np.full((H,W), np.inf, np.float32); smap = np.zeros((H,W), np.float32)
for o in objs:
    dt_ = cv2.distanceTransform((~o["m"]).astype(np.uint8), cv2.DIST_L2, 5)
    b_ = dt_ < dmin; dmin[b_] = dt_[b_]; smap[b_] = o["start"]
for k_ in range(1,nr_):
    r_ = ccr==k_
    i_ = np.argmin(np.where(r_, dmin, np.inf))
    startmap[r_] = smap.flat[i_]
startmap = cv2.dilate(startmap, np.ones((9,9),np.uint8))
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
esc = p3d.Escena(A, dA)
# cielo y vista reales: lo que se ve por el ventanal sale siempre de la foto vacia
wm = ((dA < 0.2)).astype(np.uint8)
wm = cv2.erode(wm, np.ones((5,5),np.uint8))
wm = cv2.GaussianBlur(wm.astype(np.float32),(0,0),2.5)
resto = resto * (1 - wm)
# quitar halo: dentro de cada mueble solo entra lo que de verdad difiere del cuarto real iluminado
labB = cv2.cvtColor(B, cv2.COLOR_BGR2LAB).astype(np.float32)
labL = cv2.cvtColor(np.clip(Alit,0,255).astype(np.uint8), cv2.COLOR_BGR2LAB).astype(np.float32)
dif = np.sqrt((((labB-labL)**2)*np.array([0.5,1.5,1.5])).sum(-1))
dif = cv2.GaussianBlur(dif,(0,0),1.5)
real = np.clip((dif-10)/10,0,1)
real = cv2.morphologyEx(real,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
hi = np.clip((cv2.GaussianBlur(tB,(0,0),3)-3)/6,0,1)
real2 = np.clip((dif-16)/12,0,1)
real2 = cv2.GaussianBlur(cv2.morphologyEx(real2,cv2.MORPH_CLOSE,np.ones((11,11),np.uint8)),(0,0),4)
for o in objs:
    ancho = cv2.GaussianBlur(o["m"].astype(np.float32),(0,0),14)
    o["soft"] = o["soft"]*hi + o["soft"]*real2*(1-hi)
wmB = cv2.GaussianBlur(cv2.erode((dB < 0.2).astype(np.uint8), np.ones((5,5),np.uint8)).astype(np.float32),(0,0),2.5)
for o in objs: o["soft"] = o["soft"] * (1 - wmB)
# etiqueta obligatoria
from PIL import ImageDraw, ImageFont
def etiqueta(texto="Amoblado con IA, de referencia"):
    ov = Image.new("RGBA",(1080,1920),(0,0,0,0)); d = ImageDraw.Draw(ov)
    fnt = ImageFont.truetype(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "fonts", "Nunito-ExtraBold.ttf"), 40)
    tw = d.textlength(texto, font=fnt); x0 = (1080-tw)/2 - 26; y0 = 150
    d.rounded_rectangle([x0, y0, x0+tw+52, y0+66], radius=33, fill=(0,0,0,140))
    d.text((x0+26, y0+12), texto, font=fnt, fill=(255,255,255,240))
    a = np.array(ov).astype(np.float32)
    return a[...,:3][...,::-1].copy(), a[...,3:]/255.0
ET_RGB, ET_A = etiqueta()
def comp(t):
    g = ease((t - 0.08*T) / (0.5*T))     # luz calida
    img = Af * (1 - g) + Alit * g
    r = (resto * ease((t - startmap)/dur*1.5))[..., None]
    img = img * (1 - r) + Bf * r
    Dm = dA.copy()
    img = img * (1 - wm[...,None]) + Af * wm[...,None]
    for o in objs:
        p = (t - o["start"]) / dur
        if p <= 0: continue
        a = ease(p * 2.4); s_ = ease_out(p)
        sc = 0.93 + 0.07 * s_; dy = -22 * (1 - s_)
        Mw = np.float32([[sc, 0, (1 - sc) * o["cx"]], [0, sc, (1 - sc) * o["ybot"] + dy]])
        src = cv2.warpAffine(Bf, Mw, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        al = cv2.warpAffine(o["soft"], Mw, (W, H), flags=cv2.INTER_LINEAR) * a
        img = img * (1 - al[..., None]) + src * al[..., None]
        Dm = Dm * (1 - al) + dB * al
    return np.clip(img,0,255).astype(np.uint8), Dm
def Zde(Dm):
    d=cv2.GaussianBlur(cv2.dilate(Dm.astype(np.float32),np.ones((9,9),np.uint8)),(0,0),2.0)
    a=0.2; return (1.0/(a+(1-a)*d)).astype(np.float32)
k = esc.ajuste(cam)
print("zoom extra", round(k,3))
frames=[]
for f in range(N):
    t = f / FPS
    img, Dm = comp(t)
    c = cam(float(p3d.ease_io(t / T))); c["S"] *= k
    fr = esc.frame_din(img, Zde(Dm), **c)
    fr = np.clip(fr.astype(np.float32)*(1-ET_A) + ET_RGB*ET_A, 0, 255).astype(np.uint8)
    frames.append(fr)
    if args.debug and f in (0, N//4, N//2, 3*N//4, N-1):
        cv2.imwrite(os.path.join(args.debug, f"cuadro_{f:03d}.jpg"), cv2.resize(fr,(270,480)))
p3d.escribir(frames, args.salida)
print("listo:", args.salida)
