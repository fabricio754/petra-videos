"""Real-ESRGAN x4 en CPU (gratis). Agranda sin inventar: los pesos se bajan al vuelo de Hugging Face (ai-forever/Real-ESRGAN), nunca van al repo.
uso: python3 esrgan.py entrada salida [--escala 2]   (corre x4 y, si --escala 2, reduce a 2x: queda mas nitido que agrandar directo)
Tarda ~10-15 min por foto de 1672x941 en 4 nucleos."""
import sys,os,argparse,torch,torch.nn as nn,torch.nn.functional as F,numpy as np,cv2
from huggingface_hub import hf_hub_download
torch.set_num_threads(os.cpu_count() or 4)
ap=argparse.ArgumentParser(); ap.add_argument("entrada"); ap.add_argument("salida"); ap.add_argument("--escala",type=int,default=2,choices=[2,4]); g=ap.parse_args()
class RDB(nn.Module):
    def __init__(s,nf=64,gc=32):
        super().__init__()
        s.conv1=nn.Conv2d(nf,gc,3,1,1); s.conv2=nn.Conv2d(nf+gc,gc,3,1,1); s.conv3=nn.Conv2d(nf+2*gc,gc,3,1,1)
        s.conv4=nn.Conv2d(nf+3*gc,gc,3,1,1); s.conv5=nn.Conv2d(nf+4*gc,nf,3,1,1); s.l=nn.LeakyReLU(0.2,True)
    def forward(s,x):
        x1=s.l(s.conv1(x)); x2=s.l(s.conv2(torch.cat((x,x1),1))); x3=s.l(s.conv3(torch.cat((x,x1,x2),1)))
        x4=s.l(s.conv4(torch.cat((x,x1,x2,x3),1))); x5=s.conv5(torch.cat((x,x1,x2,x3,x4),1)); return x5*0.2+x
class RRDB(nn.Module):
    def __init__(s,nf=64,gc=32):
        super().__init__(); s.rdb1=RDB(nf,gc); s.rdb2=RDB(nf,gc); s.rdb3=RDB(nf,gc)
    def forward(s,x): return s.rdb3(s.rdb2(s.rdb1(x)))*0.2+x
class RRDBNet(nn.Module):
    def __init__(s,nf=64,nb=23,gc=32):
        super().__init__()
        s.conv_first=nn.Conv2d(3,nf,3,1,1); s.body=nn.Sequential(*[RRDB(nf,gc) for _ in range(nb)])
        s.conv_body=nn.Conv2d(nf,nf,3,1,1); s.conv_up1=nn.Conv2d(nf,nf,3,1,1); s.conv_up2=nn.Conv2d(nf,nf,3,1,1)
        s.conv_hr=nn.Conv2d(nf,nf,3,1,1); s.conv_last=nn.Conv2d(nf,3,3,1,1); s.l=nn.LeakyReLU(0.2,True)
    def forward(s,x):
        f=s.conv_first(x); f=f+s.conv_body(s.body(f))
        f=s.l(s.conv_up1(F.interpolate(f,scale_factor=2,mode='nearest')))
        f=s.l(s.conv_up2(F.interpolate(f,scale_factor=2,mode='nearest')))
        return s.conv_last(s.l(s.conv_hr(f)))
p=hf_hub_download("ai-forever/Real-ESRGAN","RealESRGAN_x4.pth")
sd=torch.load(p,map_location="cpu",weights_only=True)
if "params_ema" in sd: sd=sd["params_ema"]
elif "params" in sd: sd=sd["params"]
m=RRDBNet(); print(m.load_state_dict(sd,strict=True)); m.eval()
img=cv2.imread(g.entrada)[:,:,::-1].astype(np.float32)/255; H,W=img.shape[:2]
T,P=192,16; out=np.zeros((H*4,W*4,3),np.float32)
with torch.no_grad():
    for y in range(0,H,T):
        for x in range(0,W,T):
            y0,x0=max(y-P,0),max(x-P,0); y1,x1=min(y+T+P,H),min(x+T+P,W)
            t=torch.from_numpy(img[y0:y1,x0:x1].transpose(2,0,1).copy())[None]
            o=m(t)[0].clamp(0,1).numpy().transpose(1,2,0)
            oy,ox=(y-y0)*4,(x-x0)*4; hh,ww=min(T,H-y)*4,min(T,W-x)*4
            out[y*4:y*4+hh,x*4:x*4+ww]=o[oy:oy+hh,ox:ox+ww]
        print("fila",y,"de",H,flush=True)
res=(out[:,:,::-1]*255+0.5).astype(np.uint8)
if g.escala==2: res=cv2.resize(res,(W*2,H*2),interpolation=cv2.INTER_AREA)
cv2.imwrite(g.salida,res)
print("listo:",g.salida,res.shape[1],"x",res.shape[0])
