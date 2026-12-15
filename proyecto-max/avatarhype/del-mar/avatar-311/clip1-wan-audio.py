# Clip 1 con la voz directa de Del Mar: wan2.6-i2v-flash (ApiMart) con primer cuadro = imagen base y audio propio (TTS ElevenLabs toma A). Luego suma ruido de calle suave.
import os,requests,time,subprocess,sys
K=os.environ['APIMART_API_KEY'];H={"Authorization":"Bearer "+K}
D=os.path.dirname(os.path.abspath(__file__))+'/'
AUDIO=sys.argv[1]
r=requests.post("https://api.apimart.ai/v1/uploads/images?retention_days=3",headers=H,files={"file":open(D+'base-elegida-del-mar-torre.png',"rb")});r.raise_for_status();img=r.json()["url"]
P=("Handheld front-camera selfie video, slight natural arm movement, single continuous take. The same woman talks to the camera in Spanish, lips perfectly synced to the audio. "
   "When she says 'esta oficina' she points up and to the right with her free hand toward the blue-glass tower behind her, then brings the hand back. "
   "Keep her face, hair, sweater, the tower, garden and black sign exactly as in the image. Natural iPhone look, overcast daylight.")
d={"model":"wan2.6-i2v-flash","image_urls":[img],"prompt":P,"negative_prompt":"music, subtitles, text, distorted face, extra fingers","resolution":"720p","duration":6,"audio":True,"audio_url":AUDIO,"prompt_extend":False,"shot_type":"single"}
r=requests.post("https://api.apimart.ai/v1/videos/generations",headers={**H,"Content-Type":"application/json"},json=d);print(r.text[:300]);tid=r.json()["data"][0]["task_id"]
for i in range(120):
  time.sleep(10);s=requests.get(f"https://api.apimart.ai/v1/tasks/{tid}?language=en",headers=H).json()
  st=s.get("data",{}).get("status")
  if st in("completed","failed","cancelled"):break
print(st,s["data"].get("cost"),str(s)[:400] if st!="completed" else "")
u=s["data"]["result"]["videos"][0]["url"];u=u[0] if isinstance(u,list) else u
open('/tmp/c1/wan.mp4','wb').write(requests.get(u).content)
subprocess.run(["ffmpeg","-v","error","-y","-i","/tmp/c1/wan.mp4","-i",D+"ruido-calle.mp3","-filter_complex","[1:a]volume=0.35[r];[0:a][r]amix=inputs=2:duration=first:normalize=0[a]","-map","0:v","-map","[a]","-c:v","copy","-c:a","aac","-b:a","192k",D+"clip1-voz-del-mar-directa.mp4"],check=True)
