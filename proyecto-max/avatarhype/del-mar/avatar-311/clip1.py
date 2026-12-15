# Clip 1 de prueba (curso 4.1.1 / receta paso 4). Omni Flash (gemini-omni-1.1-flash-ext) en ApiMart, 6 s, 9:16, primer cuadro = imagen base.
import os,requests,time
K=os.environ['APIMART_API_KEY'];H={"Authorization":"Bearer "+K}
D=os.path.dirname(os.path.abspath(__file__))+'/'
r=requests.post("https://api.apimart.ai/v1/uploads/images?retention_days=3",headers=H,files={"file":open(D+'base-elegida-del-mar-torre.png',"rb")});r.raise_for_status();img=r.json()["url"]
P="""CAMERA: handheld selfie, slight natural arm movement, realistic arm movements and subtle micro-movements. Single continuous take.
SCENE: the same woman from the image, holding the phone in a front-camera selfie in front of the blue-glass office tower and the black sign. Keep her face, hair, sweater and the place exactly as in the image.
MICRO-ACTION: when she says "esta oficina" she points up and to the right with her free hand, toward the tower behind her, then brings the hand back.
SCRIPT: she says, word for word: "Doscientos millones por esta oficina propia en Chía. Mira lo que te llevas."
VOICE: female, warm and confident, natural and conversational.
ACCENT: Spanish with a neutral Colombian (Bogotá) accent, informal and conversational.
AUDIO: only her voice and light outdoor street ambience, no music."""
d={"model":"gemini-omni-1.1-flash-ext","prompt":P,"duration":6,"resolution":"720p","aspect_ratio":"9:16","generation_type":"frame","image_urls":[img]}
r=requests.post("https://api.apimart.ai/v1/videos/generations",headers={**H,"Content-Type":"application/json"},json=d);print(r.text[:300]);tid=r.json()["data"][0]["task_id"]
for i in range(120):
  time.sleep(10);s=requests.get(f"https://api.apimart.ai/v1/tasks/{tid}?language=en",headers=H).json()
  st=s.get("data",{}).get("status")
  if st in("completed","failed","cancelled"):break
print(st,s["data"].get("cost"),str(s)[:400] if st!="completed" else "")
if st=="completed":
  u=s["data"]["result"]["videos"][0]["url"];u=u[0] if isinstance(u,list) else u
  print("URL",u);open(D+"clip1-voz-omni.mp4","wb").write(requests.get(u).content)
