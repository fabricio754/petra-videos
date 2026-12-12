"""RIFE 4.26 (gratis, CPU): crea cuadros intermedios (duplica los fps) para que el movimiento se vea mas suave.
SOLO para clips de Wan (IA de video). Las animaciones 3D propias ya salen suaves: no lo necesitan.
uso: python3 rife.py entrada.mp4 salida.mp4
Los pesos y el codigo del modelo se bajan al vuelo de Hugging Face (hzwer/RIFE, del autor); nunca van al repo."""
import os,sys,zipfile,subprocess,json,numpy as np,torch,torch.nn.functional as F
from huggingface_hub import hf_hub_download
torch.set_num_threads(os.cpu_count() or 4)
CACHE=os.path.expanduser("~/.cache/petra-rife")
def preparar():
    d=os.path.join(CACHE,"RIFEv4.26_0921")
    if not os.path.exists(os.path.join(d,"flownet.pkl")):
        z=hf_hub_download("hzwer/RIFE","RIFEv4.26_0921.zip")
        with zipfile.ZipFile(z) as f: f.extractall(CACHE)
    os.makedirs(os.path.join(d,"model"),exist_ok=True)
    open(os.path.join(d,"model","__init__.py"),"w").close()
    open(os.path.join(d,"model","warplayer.py"),"w").write(WARP)
    return d
WARP='''import torch,torch.nn.functional as F
_g={}
def warp(inp,flow):
    k=(str(flow.device),str(flow.size()))
    if k not in _g:
        h=torch.linspace(-1.0,1.0,flow.shape[3]).view(1,1,1,flow.shape[3]).expand(flow.shape[0],-1,flow.shape[2],-1)
        v=torch.linspace(-1.0,1.0,flow.shape[2]).view(1,1,flow.shape[2],1).expand(flow.shape[0],-1,-1,flow.shape[3])
        _g[k]=torch.cat([h,v],1)
    f=torch.cat([flow[:,0:1]/((inp.shape[3]-1.0)/2.0),flow[:,1:2]/((inp.shape[2]-1.0)/2.0)],1)
    return F.grid_sample(inp,(_g[k]+f).permute(0,2,3,1),mode="bilinear",padding_mode="border",align_corners=True)
'''
d=preparar(); sys.path.insert(0,d)
from IFNet_HDv3 import IFNet
net=IFNet(); sd=torch.load(os.path.join(d,"flownet.pkl"),map_location="cpu",weights_only=True)
net.load_state_dict({k.replace("module.",""):v for k,v in sd.items()},strict=False); net.eval()
info=json.loads(subprocess.run(["ffprobe","-v","error","-select_streams","v","-show_entries","stream=width,height,r_frame_rate","-of","json",sys.argv[1]],capture_output=True,text=True).stdout)["streams"][0]
W,H=info["width"],info["height"]; a_,b_=info["r_frame_rate"].split("/"); fps=float(a_)/float(b_)
raw=subprocess.run(["ffmpeg","-v","error","-i",sys.argv[1],"-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True).stdout
fr=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3); print("cuadros",len(fr),"a",fps,"fps ->",fps*2)
pw,ph=(64-W%64)%64,(64-H%64)%64
def T(a): return F.pad(torch.from_numpy(a.copy()).permute(2,0,1)[None].float()/255,(0,pw,0,ph),mode="replicate")
out=subprocess.Popen(["ffmpeg","-y","-v","error","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(fps*2),"-i","-",
    "-i",sys.argv[1],"-map","0:v","-map","1:a?","-c:a","copy",
    "-c:v","libx264","-crf","17","-preset","slow","-pix_fmt","yuv420p","-movflags","+faststart",sys.argv[2]],stdin=subprocess.PIPE)
with torch.no_grad():
    for i in range(len(fr)-1):
        _,_,m=net(torch.cat([T(fr[i]),T(fr[i+1])],1),0.5,[16,8,4,2,1])
        mid=(m[-1][0][:,:H,:W].clamp(0,1).permute(1,2,0).numpy()*255+0.5).astype(np.uint8)
        out.stdin.write(fr[i].tobytes()); out.stdin.write(mid.tobytes())
        if i%30==0: print(i,"/",len(fr),flush=True)
    out.stdin.write(fr[-1].tobytes()); out.stdin.write(fr[-1].tobytes())
out.stdin.close(); out.wait(); print("listo:",sys.argv[2])
