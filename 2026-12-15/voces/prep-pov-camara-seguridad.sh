set -e
cd /root/w/s10
TONE="zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p"
# clip inicio dur zoom cx cy  (zoom=1 wide; >1 tight, centered at fraction cx,cy)
i=0
while read c ss d z cx cy; do
  [ -z "$c" ] && continue
  W=$(python3 -c "print(int(1080/$z)//2*2)"); H=$(python3 -c "print(int(1440/$z)//2*2)")
  ffmpeg -nostdin -v error -y -ss $ss -t $d -i ../clips/$c.mov -vf "$TONE,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,crop=1080:1440:0:(ih-1440)/2,crop=$W:$H:(iw-$W)*$cx:(ih-$H)*$cy,scale=1080:1440,fps=30,hue=s=0,eq=contrast=1.12:brightness=-0.02,noise=alls=10:allf=t,pad=1080:1920:0:240:black,setsar=1" -an -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p seg$i.mp4
  echo "file 'seg$i.mp4'" >> list.tmp; i=$((i+1))
done <<'L'
C03 2.5 2.5 1 0.5 0.5
C03 12.5 2.5 1.45 0.45 0.55
C03 19.0 2.5 1 0.5 0.5
C03 30.0 2.5 1.45 0.45 0.6
C14 37.0 3.0 1 0.5 0.5
C14 15.5 2.0 1.25 0.5 0.5
L
mv list.tmp list.txt
ffmpeg -v error -y -f concat -safe 0 -i list.txt -c copy base.mp4
echo done
