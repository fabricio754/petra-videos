# Avatar Del Mar frente a la torre 311 (curso: 3.1, 3.2, 4.1.1 y receta paso 3). GPT Image 2 en ApiMart, 9:16, 2K.
import os,requests,time,sys
K=os.environ['APIMART_API_KEY'];H={"Authorization":"Bearer "+K}
F='/mnt/project-files/avatarhype/del-mar/fotos/';O='/mnt/project-files/inm-muestras/2026-12-11/oficina-311/'
OUT=os.path.dirname(os.path.abspath(__file__))+'/'
def up(p):
  r=requests.post("https://api.apimart.ai/v1/uploads/images?retention_days=3",headers=H,files={"file":open(p,"rb")});r.raise_for_status();return r.json()["url"]
# REF 1-3: identidad (selfie sonriendo, selfie hablando, tres cuartos). REF 4-5: lugar real.
refs=[up(sys.argv[1]),up(sys.argv[2]),up(sys.argv[3]),up(O+'02-torre.jpg'),up(O+'01-letrero.jpg')]
BASE="""Candid iPhone selfie photo, vertical 9:16.
Character: the woman is EXACTLY the same real person as in reference images 1, 2 and 3. Preserve her face, facial proportions, natural asymmetry, skin tone, skin texture, eyebrows, long wavy dark-brown hair with lighter ends, and overall appearance exactly. Do NOT beautify, do NOT slim the face, no skin smoothing, no makeup added. Keep her real imperfections: visible pores, slight under-eye shadows, small skin marks, a few flyaway hairs. Same cream V-neck knit sweater as in the references.
Context: use reference images 4 and 5 for the EXACT real place: the same tall blue-glass office tower with grey stone columns, the same garden with yellow-green shrubs and small trees, and the same black stone sign that reads "Offices Center Chia Elite". Do not redesign, simplify or alter the building, garden or sign in any way; do not invent a different building.
Camera: she holds the phone with one arm extended at eye level (front camera selfie), natural 26mm iPhone lens look, standing on the sidewalk in front of the garden. The blue-glass tower rises behind her, filling the upper right of the frame.
Cinematic light: overcast Bogota-area daylight, soft even light on her face, cloudy white sky, subtle iPhone HDR, slight grain, no cinematic grading.
"""
ACC={
 "v1":"Action: smiling naturally at the camera, mouth slightly open as if about to speak, free hand relaxed.",
 "v2":"Action: mid-sentence, talking to the camera, with her free hand pointing up and back over her right shoulder toward the tower in the upper right.",
 "v3":"Action: relaxed half-smile, head tilted slightly, the black sign visible beside her and partly out of focus, the tower behind.",
}
END="\nConsistency anchors: real UGC creator vibe, relatable, not a model. No text overlays, no watermark, no distortion."
tasks={}
for k,a in ACC.items():
  d={"model":"gpt-image-2","prompt":BASE+a+END,"size":"9:16","resolution":"2k","n":1,"image_urls":refs}
  r=requests.post("https://api.apimart.ai/v1/images/generations",headers={**H,"Content-Type":"application/json"},json=d);print(k,r.text[:200]);tasks[k]=r.json()["data"][0]["task_id"]
for k,tid in tasks.items():
  for i in range(90):
    time.sleep(8);s=requests.get(f"https://api.apimart.ai/v1/tasks/{tid}?language=en",headers=H).json()
    st=s.get("data",{}).get("status")
    if st in("completed","failed","cancelled"):break
  print(k,st,s["data"].get("cost"))
  if st=="completed":
    u=s["data"]["result"]["images"][0]["url"];u=u[0] if isinstance(u,list) else u
    open(OUT+f"del-mar-torre-{k}.png","wb").write(requests.get(u).content)
