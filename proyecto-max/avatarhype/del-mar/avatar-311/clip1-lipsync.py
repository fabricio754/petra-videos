# Clip 1 con la voz directa de Del Mar (TTS ElevenLabs, toma A): sincroniza los labios del clip Omni al audio nuevo (fal sync-lipsync v2) y suma ruido de calle suave.
import fal_client,requests,subprocess,os
D=os.path.dirname(os.path.abspath(__file__))+'/'
v=fal_client.upload_file(D+'clip1-voz-omni.mp4'); a=fal_client.upload_file('/tmp/c1/vozA6.wav')
r=fal_client.subscribe("fal-ai/sync-lipsync/v2",arguments={"video_url":v,"audio_url":a,"model":"lipsync-2","sync_mode":"cut_off"},with_logs=False)
print(r)
open('/tmp/c1/ls.mp4','wb').write(requests.get(r["video"]["url"]).content)
subprocess.run(["ffmpeg","-v","error","-y","-i","/tmp/c1/ls.mp4","-i","/tmp/c1/vozA6.wav","-i",D+"ruido-calle.mp3","-filter_complex","[2:a]volume=0.35[r];[1:a][r]amix=inputs=2:duration=first:normalize=0[a]","-map","0:v","-map","[a]","-c:v","copy","-c:a","aac","-b:a","192k","-shortest",D+"clip1-voz-del-mar-directa.mp4"],check=True)
