"""Correccion automatica sin IA generativa: endereza verticales (perspectiva) y aclara interiores oscuros.
uso: corregir.py entrada salida"""
import sys,numpy as np,cv2
from scipy.optimize import minimize
img=cv2.imread(sys.argv[1]); H,W=img.shape[:2]
g=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY)
lsd=cv2.createLineSegmentDetector(0)
L=lsd.detect(g)[0].reshape(-1,4)
dx,dy=L[:,2]-L[:,0],L[:,3]-L[:,1]; ln=np.hypot(dx,dy)
ang=np.degrees(np.arctan2(np.abs(dx),np.abs(dy)))   # 0 = vertical
sel=(ln>H*0.06)&(ang<15); V=L[sel]; w=ln[sel]
print("lineas verticales:",len(V))
c=np.array([W/2,H/2])
def Hm(p):
    th,q,r=p
    T=np.array([[1,0,-c[0]],[0,1,-c[1]],[0,0,1]]); Ti=np.linalg.inv(T)
    R=np.array([[np.cos(th),-np.sin(th),0],[np.sin(th),np.cos(th),0],[0,0,1]])
    P=np.array([[1,0,0],[0,1,0],[r/W,q/H,1]])
    return Ti@P@R@T
def costo(p):
    M=Hm(p)
    a=cv2.perspectiveTransform(V[:,:2].reshape(-1,1,2).astype(np.float64),M).reshape(-1,2)
    b=cv2.perspectiveTransform(V[:,2:].reshape(-1,1,2).astype(np.float64),M).reshape(-1,2)
    d=b-a; e=d[:,0]/(np.abs(d[:,1])+1e-6)
    return float((w*np.minimum(e**2,0.05)).sum()/w.sum())+0.02*(p[1]**2+p[2]**2)
if len(V)>=4:
    res=minimize(costo,[0,0,0],method="Nelder-Mead",options=dict(xatol=1e-5,fatol=1e-9,maxiter=2000))
    p=res.x; print("giro %.2f grados, vertical %.3f, lateral %.3f"%(np.degrees(p[0]),p[1],p[2]),"costo",costo([0,0,0]),"->",res.fun)
else: p=np.zeros(3)
M=Hm(p)
# recorte: el rectangulo mas grande (mismo formato) que queda dentro de la foto corregida
cor=cv2.perspectiveTransform(np.float64([[[0,0]],[[W-1,0]],[[W-1,H-1]],[[0,H-1]]]),M).reshape(-1,2)
out=cv2.warpPerspective(img,M,(W,H),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0))
msk=cv2.warpPerspective(np.full((H,W),255,np.uint8),M,(W,H),flags=cv2.INTER_NEAREST)
s=1.0
while s>0.6:
    w2,h2=W*s,H*s; x0,y0=(W-w2)/2,(H-h2)/2
    if msk[int(y0):int(y0+h2),int(x0):int(x0+w2)].min()==255: break
    s-=0.005
x0,y0=int((W-W*s)/2),int((H-H*s)/2)
out=cv2.resize(out[y0:y0+int(H*s),x0:x0+int(W*s)],(W,H),interpolation=cv2.INTER_LANCZOS4)
print("recorte",round(s,3))
# luz: aclarar sombras sin quemar luces + balance de blancos suave
f=out.astype(np.float32)/255
# balance de blancos suave (mundo gris, a medias)
m=f.reshape(-1,3).mean(0); f=f*((m.mean()/m)*0.5+0.5)
lum=(0.114*f[...,0]+0.587*f[...,1]+0.299*f[...,2])
med=float(np.median(lum))
# levantar sombras (mas si la foto esta oscura), sin tocar las luces
k=np.clip((0.55-med)*2.2,0.15,0.6)
lb=cv2.GaussianBlur(lum,(0,0),8)
lift=k*np.clip(1-lb/0.5,0,1)**2
f=f+(f*lift[...,None])
# contraste suave en S y un poco de viveza
f=np.clip(f,0,1); f=f+0.06*np.sin((f-0.5)*np.pi)*0.5
g=f.mean(-1,keepdims=True); f=g+(f-g)*1.08
out=np.clip(f*255,0,255).astype(np.uint8)
print("mediana luz",round(med,2),"refuerzo sombras",round(k,2))
cv2.imwrite(sys.argv[2],out,[cv2.IMWRITE_JPEG_QUALITY,95])
# comparacion
def et(im,t):
    im=im.copy(); cv2.rectangle(im,(0,0),(int(W*0.32),int(H*0.08)),(0,0,0),-1)
    cv2.putText(im,t,(int(W*0.015),int(H*0.06)),cv2.FONT_HERSHEY_SIMPLEX,H/600,(255,255,255),max(1,int(H/300))); return im
cmp=np.hstack([et(img,"Original"),np.zeros((H,8,3),np.uint8),et(out,"Corregida")]) if W<=H else np.vstack([et(img,"Original"),np.zeros((8,W,3),np.uint8),et(out,"Corregida")])
cv2.imwrite(sys.argv[2].replace(".jpg","-comparacion.jpg"),cmp,[cv2.IMWRITE_JPEG_QUALITY,92])
