#!/bin/bash
c=$1; ss=$2; d=$3; o=$4; g=${5:-}
tr=$(ffprobe -v error -select_streams v:0 -show_entries stream=color_transfer -of default=nw=1:nk=1 $c | head -1)
T=""
if [ "$tr" = "smpte2084" ]; then T="zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,"; fi
if [ "$tr" = "arib-std-b67" ]; then T="zscale=tin=arib-std-b67:t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=mobius:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,"; fi
G=""
[ "$g" = "frio" ] && G=",colorbalance=rs=-0.08:bs=0.12:rm=-0.05:bm=0.08,eq=saturation=0.78:brightness=-0.02"
[ "$g" = "calido" ] && G=",colorbalance=rs=0.06:bs=-0.06:rm=0.04:bm=-0.04,eq=saturation=1.08"
ffmpeg -v error -y -ss $ss -t $d -i $c -vf "${T}scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,${Z}setpts=PTS*${V:-1},fps=30,setsar=1${G}${E},setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv" -an -c:v libx264 -preset fast -crf 16 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 $o
