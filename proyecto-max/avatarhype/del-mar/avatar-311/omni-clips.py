# Clips del tipo 2 con Omni (gemini-omni-1.1-flash-ext) en ApiMart: misma imagen base y mismo bloque VOICE/ACCENT/AUDIO que clip1-voz-omni.mp4.
import os,requests,time,threading
K=os.environ['APIMART_API_KEY'];H={"Authorization":"Bearer "+K}
D=os.path.dirname(os.path.abspath(__file__))+'/'
r=requests.post("https://api.apimart.ai/v1/uploads/images?retention_days=3",headers=H,files={"file":open(D+'base-elegida-del-mar-torre.png',"rb")});r.raise_for_status();img=r.json()["url"]
COMUN_ESC="""SCENE: the same woman from the image, holding the phone in a front-camera selfie in front of the blue-glass office tower and the black sign. Keep her face, hair, sweater and the place exactly as in the image."""
COMUN_VOZ="""VOICE: female, warm and confident, natural and conversational.
ACCENT: Spanish with a neutral Colombian (Bogotá) accent, informal and conversational.
AUDIO: only her voice and light outdoor street ambience, no music."""
CAM="CAMERA: handheld selfie, slight natural arm movement, realistic arm movements and subtle micro-movements. Single continuous take."
CLIPS={
 "clip4-omni":(6,"MICRO-ACTION: natural small nods while talking, relaxed smile.",
   "¿Quieres saber en qué parte de Chía queda? Déjame un comentario con el número de la oficina."),
 "off2-omni":(8,"MICRO-ACTION: natural small nods while talking, relaxed smile.",
   "Treinta y un metros en el piso tres, con baño propio y este ventanal de piso a techo."),
 "off3-omni":(6,"MICRO-ACTION: natural small nods while talking, relaxed smile.",
   "Abajo tienes recepción, sala de juntas para tus reuniones y parqueadero cubierto."),
}
MODEL=os.environ.get("OMNI_MODEL","gemini-omni-1.1-flash-ext")
def run(name,dur,acc,txt):
  P=f"{CAM}\n{COMUN_ESC}\n{acc}\nSCRIPT: she says, word for word: \"{txt}\"\n{COMUN_VOZ}"
  d={"model":MODEL,"prompt":P,"duration":dur,"resolution":"720p","aspect_ratio":"9:16","generation_type":"frame","image_urls":[img]}
  r=requests.post("https://api.apimart.ai/v1/videos/generations",headers={**H,"Content-Type":"application/json"},json=d);tid=r.json()["data"][0]["task_id"]
  for i in range(120):
    time.sleep(10);s=requests.get(f"https://api.apimart.ai/v1/tasks/{tid}?language=en",headers=H).json()
    st=s.get("data",{}).get("status")
    if st in("completed","failed","cancelled"):break
  print(name,st,s["data"].get("cost"),"" if st=="completed" else str(s)[:500],flush=True)
  if st=="completed":
    u=s["data"]["result"]["videos"][0]["url"];u=u[0] if isinstance(u,list) else u
    open(D+name+".mp4","wb").write(requests.get(u).content)
import sys
SEL=sys.argv[1:] or list(CLIPS)
ts=[threading.Thread(target=run,args=(k,*CLIPS[k])) for k in SEL]
[t.start() for t in ts];[t.join() for t in ts]
